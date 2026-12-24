-- 1. Who may ask about a user: that user, staff, or the backend (no web caller).
CREATE OR REPLACE FUNCTION public.caller_may_check_user(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(auth.jwt() ->> 'role', '') NOT IN ('anon', 'authenticated')
      OR (_uid IS NOT NULL AND _uid = auth.uid())
      OR (auth.uid() IS NOT NULL AND public.is_staff(auth.uid()))
$$;
REVOKE ALL ON FUNCTION public.caller_may_check_user(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.has_admin_role(_user_id uuid, _role admin_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.caller_may_check_user(_user_id)
     AND EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.caller_may_check_user(_uid)
     AND (public.has_role(_uid, 'admin') OR public.has_admin_role(_uid, 'super_admin'));
$$;

CREATE OR REPLACE FUNCTION public.spaces_is_super(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.caller_may_check_user(_uid)
     AND (public.has_admin_role(_uid,'super_admin') OR public.has_role(_uid,'admin'))
$$;

CREATE OR REPLACE FUNCTION public.spaces_can_verify(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.caller_may_check_user(_uid)
     AND (public.spaces_is_super(_uid) OR EXISTS (SELECT 1 FROM public.spaces_verifier_grants WHERE user_id = _uid))
$$;

CREATE OR REPLACE FUNCTION public.support_level(_uid uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN _uid IS NULL OR NOT public.caller_may_check_user(_uid) THEN 0
    WHEN public.has_role(_uid,'admin') OR public.has_admin_role(_uid,'super_admin') THEN 3
    ELSE COALESCE((SELECT CASE level WHEN 'admin' THEN 3 WHEN 'specialist' THEN 2 ELSE 1 END FROM public.support_staff WHERE user_id = _uid), 0)
  END
$$;

CREATE OR REPLACE FUNCTION public.senti_is_researcher(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT _uid IS NOT NULL AND public.caller_may_check_user(_uid)
     AND (EXISTS (SELECT 1 FROM public.senti_researchers WHERE user_id = _uid) OR public.has_role(_uid, 'admin'))
$$;

-- 2. Spaces: unrestricted versions for internal use only; the public names answer only for the caller.
CREATE OR REPLACE FUNCTION public.spaces_role_rank_raw(_ws uuid, _uid uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT GREATEST(COALESCE((SELECT public.spaces_rank(role) FROM public.spaces_members WHERE workspace_id=_ws AND user_id=_uid),0),COALESCE((SELECT LEAST(public.spaces_rank(m.role),3) FROM public.spaces_workspaces w JOIN public.spaces_members m ON m.workspace_id=w.parent_id AND m.user_id=_uid WHERE w.id=_ws AND w.kind='team' AND public.spaces_rank(m.role)>=3),0))
$$;

CREATE OR REPLACE FUNCTION public.spaces_can_manage_app_raw(_app uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS(SELECT 1 FROM public.spaces_apps a JOIN public.spaces_workspaces w ON w.id=a.workspace_id WHERE a.id=_app AND (public.spaces_role_rank_raw(a.workspace_id,_uid)>=3 OR public.spaces_role_rank_raw(w.parent_id,_uid)>=3 OR (public.spaces_role_rank_raw(a.workspace_id,_uid)=2 AND (a.created_by=_uid OR a.visibility<>'private'))))
$$;

CREATE OR REPLACE FUNCTION public.spaces_can_view_app_raw(_app uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS(SELECT 1 FROM public.spaces_apps a JOIN public.spaces_workspaces w ON w.id=a.workspace_id WHERE a.id=_app AND (public.spaces_can_manage_app_raw(a.id,_uid) OR (a.created_by=_uid AND public.spaces_role_rank_raw(a.workspace_id,_uid)>=1) OR (a.sharing_scope='inherit' AND a.visibility IN ('workspace','link') AND public.spaces_role_rank_raw(a.workspace_id,_uid)>=1) OR (a.sharing_scope='selected' AND public.spaces_role_rank_raw(a.workspace_id,_uid)>=1 AND EXISTS(SELECT 1 FROM public.spaces_app_access x WHERE x.app_id=a.id AND x.user_id=_uid)) OR (a.sharing_scope='organization' AND public.spaces_role_rank_raw(COALESCE(w.parent_id,CASE WHEN w.kind='organization' THEN w.id END),_uid)>=1)))
$$;

REVOKE ALL ON FUNCTION public.spaces_role_rank_raw(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.spaces_can_manage_app_raw(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.spaces_can_view_app_raw(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.spaces_role_rank(_ws uuid, _uid uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN public.caller_may_check_user(_uid) THEN public.spaces_role_rank_raw(_ws, _uid) ELSE 0 END
$$;

CREATE OR REPLACE FUNCTION public.spaces_can_manage_app(_app uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.caller_may_check_user(_uid) AND public.spaces_can_manage_app_raw(_app, _uid)
$$;

CREATE OR REPLACE FUNCTION public.spaces_can_view_app(_app uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.caller_may_check_user(_uid) AND public.spaces_can_view_app_raw(_app, _uid)
$$;

CREATE OR REPLACE FUNCTION public.spaces_library_visible(_app uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS(SELECT 1 FROM public.spaces_library_listings l JOIN public.spaces_apps a ON a.id=l.app_id WHERE a.id=_app AND a.status='active' AND a.current_version_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.spaces_suspensions s WHERE s.app_id=a.id) AND ((l.tier='public' AND a.visibility='link' AND a.sharing_scope='inherit') OR (_uid IS NOT NULL AND public.caller_may_check_user(_uid) AND public.spaces_can_view_app_raw(a.id,_uid))))
$$;

-- Internal triggers look at other members, so they use the internal versions.
CREATE OR REPLACE FUNCTION public.spaces_notify_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN IF NEW.kind IN ('deployed','deploy_failed','approval_requested','approval_granted','approval_rejected','retired','restored','build_requested','suspended','unsuspended','sharing_changed') THEN INSERT INTO public.spaces_notifications(user_id,app_id,kind,message) SELECT m.user_id,NEW.app_id,NEW.kind,'Application update: '||replace(NEW.kind,'_',' ') FROM public.spaces_members m LEFT JOIN public.spaces_notification_preferences p ON p.user_id=m.user_id WHERE m.workspace_id=NEW.workspace_id AND coalesce(p.enabled,true) AND public.spaces_can_view_app_raw(NEW.app_id,m.user_id); END IF; RETURN NEW; END $$;

CREATE OR REPLACE FUNCTION public.spaces_members_revoke_app_access()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM public.spaces_app_access x USING public.spaces_apps a
  WHERE x.app_id = a.id AND x.user_id = OLD.user_id
    AND (a.workspace_id = OLD.workspace_id OR a.workspace_id IN (SELECT id FROM public.spaces_workspaces WHERE parent_id = OLD.workspace_id))
    AND public.spaces_role_rank_raw(a.workspace_id, OLD.user_id) < 1;
  RETURN OLD;
END $$;

-- An invitation only works while the person who sent it may still invite at that level.
CREATE OR REPLACE FUNCTION public.spaces_accept_invite(_token text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions' AS $$
DECLARE _inv public.spaces_invites; _email text; _need integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO _inv FROM public.spaces_invites WHERE token_hash = encode(extensions.digest(_token, 'sha256'), 'hex') FOR UPDATE;
  IF _inv.id IS NULL OR _inv.accepted_at IS NOT NULL OR _inv.expires_at < now() THEN RAISE EXCEPTION 'This invite is no longer valid'; END IF;
  SELECT lower(email) INTO _email FROM auth.users WHERE id = auth.uid();
  IF _email <> _inv.email THEN RAISE EXCEPTION 'This invite was sent to a different email address'; END IF;
  _need := 3;
  IF _inv.role = 'admin' THEN _need := 4; END IF;
  IF _inv.invited_by IS NULL OR public.spaces_role_rank_raw(_inv.workspace_id, _inv.invited_by) < _need THEN
    RAISE EXCEPTION 'This invite is no longer valid. Ask for a new one.';
  END IF;
  INSERT INTO public.spaces_members(workspace_id, user_id, role, email) VALUES (_inv.workspace_id, auth.uid(), _inv.role, _email)
  ON CONFLICT (workspace_id, user_id) DO NOTHING;
  UPDATE public.spaces_invites SET accepted_at = now() WHERE id = _inv.id;
  RETURN _inv.workspace_id;
END $$;

-- 3. Paid add-ons: internal version plus a public one limited to the owner, staff and the backend.
CREATE OR REPLACE FUNCTION public.sites_module_entitled_raw(_merchant uuid, _module text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT NOT public.sites_module_is_paid(_module)
    OR (_module IN ('advanced_commerce','advanced_analytics') AND EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND plan_slug IN ('pro','business','custom')))
    OR EXISTS (SELECT 1 FROM public.merchant_module_subscriptions s WHERE s.merchant_id = _merchant AND s.module_key = _module
       AND (s.status IN ('active','trialing','past_due') OR (s.status = 'grace' AND s.grace_until > now())))
$$;
REVOKE ALL ON FUNCTION public.sites_module_entitled_raw(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sites_module_entitled(_merchant uuid, _module text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT (coalesce(auth.jwt() ->> 'role', '') NOT IN ('anon', 'authenticated')
          OR EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND owner_id = auth.uid())
          OR (auth.uid() IS NOT NULL AND public.is_staff(auth.uid())))
     AND public.sites_module_entitled_raw(_merchant, _module)
$$;

CREATE OR REPLACE FUNCTION public.crm_guard_pipeline()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF (NEW.pipeline_stage IS DISTINCT FROM OLD.pipeline_stage OR NEW.follow_up_on IS DISTINCT FROM OLD.follow_up_on OR NEW.deal_value_cents IS DISTINCT FROM OLD.deal_value_cents)
     AND auth.uid() IS NOT NULL AND NOT public.sites_module_entitled_raw(NEW.merchant_id, 'crm') THEN
    RAISE EXCEPTION 'The CRM add-on is required for pipeline and follow-ups';
  END IF;
  RETURN NEW;
END $$;

-- 4. Bookings: service and customer links are fixed, and a closed booking stays closed.
CREATE OR REPLACE FUNCTION public.appointments_guard_update()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user NOT IN ('postgres','service_role','supabase_admin') THEN
    IF NEW.merchant_id <> OLD.merchant_id OR NEW.starts_at <> OLD.starts_at OR NEW.ends_at <> OLD.ends_at
       OR NEW.busy_until <> OLD.busy_until OR NEW.customer_name <> OLD.customer_name
       OR NEW.customer_email IS DISTINCT FROM OLD.customer_email OR NEW.customer_phone IS DISTINCT FROM OLD.customer_phone
       OR NEW.type_id IS DISTINCT FROM OLD.type_id OR NEW.customer_id IS DISTINCT FROM OLD.customer_id THEN
      RAISE EXCEPTION 'Only status and notes can be changed';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND OLD.status <> 'booked' THEN
      RAISE EXCEPTION 'This booking is closed and can''t be reopened';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- 5. Estimates: plan check on the server, and the linked request must belong to the same business.
CREATE OR REPLACE FUNCTION public.guard_merchant_quote_plan()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ent jsonb;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.merchant_id <> OLD.merchant_id THEN
    RAISE EXCEPTION 'An estimate can''t be moved to another business.' USING ERRCODE = '42501';
  END IF;
  IF NEW.job_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.job_id IS DISTINCT FROM OLD.job_id)
     AND NOT EXISTS (SELECT 1 FROM public.merchant_jobs j WHERE j.id = NEW.job_id AND j.merchant_id = NEW.merchant_id) THEN
    RAISE EXCEPTION 'That request belongs to another business.' USING ERRCODE = '42501';
  END IF;
  IF auth.uid() IS NULL OR public.is_staff(auth.uid()) THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text = 'sent') THEN
    SELECT p.entitlements INTO ent FROM public.merchants m
      LEFT JOIN public.orders_plans p ON p.slug = m.plan_slug AND p.is_active = true
      WHERE m.id = NEW.merchant_id;
    IF NOT COALESCE((ent ->> 'quotes.enabled')::boolean, false) THEN
      RAISE EXCEPTION 'Estimates are part of the Plus and Pro plans.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_merchant_quote_plan() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_merchant_quote_plan ON public.merchant_quotes;
CREATE TRIGGER guard_merchant_quote_plan BEFORE INSERT OR UPDATE ON public.merchant_quotes
  FOR EACH ROW EXECUTE FUNCTION public.guard_merchant_quote_plan();

CREATE OR REPLACE FUNCTION public.sync_request_status_from_quote()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _next text;
BEGIN
  IF NEW.job_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  _next := (CASE NEW.status::text WHEN 'sent' THEN 'quote_sent' WHEN 'approved' THEN 'accepted' WHEN 'declined' THEN 'declined' ELSE NULL END);
  IF _next IS NULL THEN RETURN NEW; END IF;
  UPDATE public.merchant_jobs SET request_status = _next
   WHERE id = NEW.job_id AND merchant_id = NEW.merchant_id AND request_status NOT IN ('completed', 'archived')
     AND (_next <> 'quote_sent' OR request_status IN ('new', 'in_progress', 'awaiting_customer'));
  RETURN NEW;
END $$;

-- 6. A draft campaign stays with a business its editor owns.
ALTER POLICY "Owners edit draft campaigns" ON public.marketing_campaigns
  WITH CHECK (status = 'draft' AND merchant_id IN (SELECT merchants.id FROM public.merchants WHERE merchants.owner_id = (SELECT auth.uid())));

-- 7. Submissions from the web always carry the real time.
CREATE OR REPLACE FUNCTION public.pin_created_at()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN NEW.created_at := now(); END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.pin_created_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS pin_created_at ON public.merchant_jobs;
CREATE TRIGGER pin_created_at BEFORE INSERT ON public.merchant_jobs FOR EACH ROW EXECUTE FUNCTION public.pin_created_at();
DROP TRIGGER IF EXISTS pin_created_at ON public.contact_submissions;
CREATE TRIGGER pin_created_at BEFORE INSERT ON public.contact_submissions FOR EACH ROW EXECUTE FUNCTION public.pin_created_at();
DROP TRIGGER IF EXISTS pin_created_at ON public.custom_project_leads;
CREATE TRIGGER pin_created_at BEFORE INSERT ON public.custom_project_leads FOR EACH ROW EXECUTE FUNCTION public.pin_created_at();

-- 8. Audit entries written by a signed-in person always carry that person's identity and the real time.
CREATE OR REPLACE FUNCTION public.audit_logs_pin_actor()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    NEW.actor_id := auth.uid();
    NEW.actor_email := auth.jwt() ->> 'email';
    NEW.actor_role := 'admin';
    NEW.created_at := now();
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.audit_logs_pin_actor() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS audit_logs_pin_actor ON public.audit_logs;
CREATE TRIGGER audit_logs_pin_actor BEFORE INSERT ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.audit_logs_pin_actor();

-- 9. Newsletter topics: only with the one-time code handed to a brand-new subscriber.
ALTER TABLE public.newsletter_subscribers
  ADD COLUMN IF NOT EXISTS prefs_token_hash text,
  ADD COLUMN IF NOT EXISTS prefs_token_expires_at timestamptz;

CREATE OR REPLACE FUNCTION public.newsletter_subscribe(_email text, _source text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  clean_email text;
  throttled boolean;
  v_existed boolean;
  v_was_unsubscribed boolean;
  v_token text;
BEGIN
  clean_email := lower(btrim(coalesce(_email, '')));

  IF clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(clean_email) > 255 THEN
    RAISE EXCEPTION 'Please enter a valid email address.' USING ERRCODE = '22023';
  END IF;

  throttled := public.check_and_increment_rate_limit('newsletter:global', 60, 3600);
  IF throttled THEN
    RAISE EXCEPTION 'Too many signups right now. Please try again later.' USING ERRCODE = '22023';
  END IF;

  SELECT true, (status <> 'subscribed')
    INTO v_existed, v_was_unsubscribed
    FROM public.newsletter_subscribers
   WHERE email = clean_email;

  INSERT INTO public.newsletter_subscribers (email, source)
  VALUES (clean_email, left(coalesce(_source, 'resources'), 64))
  ON CONFLICT (email) DO UPDATE
    SET status = 'subscribed',
        unsubscribed_at = NULL,
        updated_at = now()
    WHERE public.newsletter_subscribers.status <> 'subscribed';

  -- Only an address that was not on the list before gets a code to choose topics.
  IF NOT coalesce(v_existed, false) THEN
    v_token := encode(extensions.gen_random_bytes(24), 'hex');
    UPDATE public.newsletter_subscribers
       SET prefs_token_hash = encode(extensions.digest(v_token, 'sha256'), 'hex'),
           prefs_token_expires_at = now() + interval '1 hour'
     WHERE email = clean_email;
  END IF;

  RETURN jsonb_build_object(
    'created', true,
    'already', coalesce(v_existed, false) AND NOT coalesce(v_was_unsubscribed, false),
    'resubscribed', coalesce(v_existed, false) AND coalesce(v_was_unsubscribed, false),
    'prefs_token', v_token
  );
END $$;

CREATE OR REPLACE FUNCTION public.newsletter_set_interests(_email text, _interests text[], _token text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  clean_email text := lower(btrim(coalesce(_email, '')));
  allowed text[] := ARRAY['Business & Growth','Technology & AI','Web & Digital','Security & Privacy','Orders & Commerce'];
  clean text[];
BEGIN
  IF coalesce(_token, '') !~ '^[a-f0-9]{48}$' THEN RETURN false; END IF;

  SELECT array_agg(DISTINCT i) INTO clean
  FROM unnest(coalesce(_interests, ARRAY[]::text[])) AS i
  WHERE i = ANY(allowed);

  UPDATE public.newsletter_subscribers
  SET interests = coalesce(clean, ARRAY[]::text[]), updated_at = now()
  WHERE email = clean_email
    AND prefs_token_hash = encode(extensions.digest(_token, 'sha256'), 'hex')
    AND prefs_token_expires_at > now();

  RETURN found;
END $$;
REVOKE ALL ON FUNCTION public.newsletter_set_interests(text, text[], text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.newsletter_set_interests(text, text[], text) TO anon, authenticated, service_role;

-- The old form, which trusted the email address alone, no longer changes anything.
CREATE OR REPLACE FUNCTION public.newsletter_set_interests(_email text, _interests text[])
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  RETURN false;
END $$;