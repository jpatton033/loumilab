-- 1. Estimates: approval/decline only through respond_to_quote (customer token).
CREATE OR REPLACE FUNCTION public.guard_merchant_quote_response()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status::text NOT IN ('draft', 'sent') OR NEW.approved_at IS NOT NULL OR NEW.declined_at IS NOT NULL THEN
      RAISE EXCEPTION 'Only the customer can approve or decline an estimate.' USING ERRCODE = '42501';
    END IF;
  ELSIF (NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text IN ('approved', 'declined'))
     OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
     OR NEW.declined_at IS DISTINCT FROM OLD.declined_at THEN
    RAISE EXCEPTION 'Only the customer can approve or decline an estimate.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS guard_merchant_quote_response ON public.merchant_quotes;
CREATE TRIGGER guard_merchant_quote_response BEFORE INSERT OR UPDATE ON public.merchant_quotes
FOR EACH ROW EXECUTE FUNCTION public.guard_merchant_quote_response();

-- 2. CRM: public callers never change an existing customer's contact details.
CREATE OR REPLACE FUNCTION public.crm_upsert_customer(_merchant uuid, _name text, _email text, _phone text, _address text, _source text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE e text := public.crm_norm_email(_email); p text := public.crm_norm_phone(_phone); cid uuid;
BEGIN
  IF e IS NULL AND p IS NULL THEN RETURN NULL; END IF;
  IF e IS NOT NULL THEN
    SELECT id INTO cid FROM public.merchant_customers WHERE merchant_id = _merchant AND email_norm = e AND archived_at IS NULL AND merged_into IS NULL LIMIT 1;
  ELSE
    SELECT id INTO cid FROM public.merchant_customers WHERE merchant_id = _merchant AND phone_norm = p AND archived_at IS NULL AND merged_into IS NULL ORDER BY created_at LIMIT 1;
  END IF;
  IF cid IS NULL THEN
    INSERT INTO public.merchant_customers (merchant_id, name, email, phone, address, source)
    VALUES (_merchant, coalesce(nullif(trim(_name),''), split_part(coalesce(_email,''),'@',1), 'Customer'), nullif(trim(_email),''), nullif(trim(_phone),''), nullif(trim(_address),''), _source)
    RETURNING id INTO cid;
  ELSIF EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND owner_id = auth.uid()) THEN
    -- Only the business owner may fill in missing details on an existing record.
    UPDATE public.merchant_customers SET
      phone = coalesce(phone, nullif(trim(_phone),'')),
      email = coalesce(email, nullif(trim(_email),'')),
      address = coalesce(address, nullif(trim(_address),''))
    WHERE id = cid;
  END IF;
  RETURN cid;
END $function$;

-- 3. Spaces: selected sharing requires current workspace membership.
CREATE OR REPLACE FUNCTION public.spaces_can_view_app(_app uuid, _uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS(SELECT 1 FROM public.spaces_apps a JOIN public.spaces_workspaces w ON w.id=a.workspace_id WHERE a.id=_app AND (public.spaces_can_manage_app(a.id,_uid) OR (a.created_by=_uid AND public.spaces_role_rank(a.workspace_id,_uid)>=1) OR (a.sharing_scope='inherit' AND a.visibility IN ('workspace','link') AND public.spaces_role_rank(a.workspace_id,_uid)>=1) OR (a.sharing_scope='selected' AND public.spaces_role_rank(a.workspace_id,_uid)>=1 AND EXISTS(SELECT 1 FROM public.spaces_app_access x WHERE x.app_id=a.id AND x.user_id=_uid)) OR (a.sharing_scope='organization' AND public.spaces_role_rank(COALESCE(w.parent_id,CASE WHEN w.kind='organization' THEN w.id END),_uid)>=1))) $function$;

CREATE OR REPLACE FUNCTION public.spaces_members_revoke_app_access()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.spaces_app_access x USING public.spaces_apps a
  WHERE x.app_id = a.id AND x.user_id = OLD.user_id
    AND (a.workspace_id = OLD.workspace_id OR a.workspace_id IN (SELECT id FROM public.spaces_workspaces WHERE parent_id = OLD.workspace_id))
    AND public.spaces_role_rank(a.workspace_id, OLD.user_id) < 1;
  RETURN OLD;
END $$;
REVOKE EXECUTE ON FUNCTION public.spaces_members_revoke_app_access() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS spaces_members_revoke_app_access ON public.spaces_members;
CREATE TRIGGER spaces_members_revoke_app_access AFTER DELETE ON public.spaces_members
FOR EACH ROW EXECUTE FUNCTION public.spaces_members_revoke_app_access();

-- 4. Marketing: subscriber addresses come only from the consented sign-up.
CREATE OR REPLACE FUNCTION public.guard_marketing_subscriber_identity()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND (NEW.email IS DISTINCT FROM OLD.email OR NEW.merchant_id IS DISTINCT FROM OLD.merchant_id OR NEW.consent_at IS DISTINCT FROM OLD.consent_at) THEN
    RAISE EXCEPTION 'Subscriber addresses can only be changed by the subscriber signing up again.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS guard_marketing_subscriber_identity ON public.marketing_subscribers;
CREATE TRIGGER guard_marketing_subscriber_identity BEFORE UPDATE ON public.marketing_subscribers
FOR EACH ROW EXECUTE FUNCTION public.guard_marketing_subscriber_identity();