-- 1. Customer merge stays inside one business
CREATE OR REPLACE FUNCTION public.crm_merge_customers(_keep uuid, _merge uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE k public.merchant_customers; d public.merchant_customers;
BEGIN
  IF _keep = _merge THEN RAISE EXCEPTION 'Pick two different customers'; END IF;
  SELECT * INTO k FROM public.merchant_customers WHERE id = _keep FOR UPDATE;
  SELECT * INTO d FROM public.merchant_customers WHERE id = _merge FOR UPDATE;
  IF k.id IS NULL OR d.id IS NULL OR k.merchant_id <> d.merchant_id
     OR NOT EXISTS (SELECT 1 FROM public.merchants WHERE id = k.merchant_id AND owner_id = auth.uid()) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF k.merged_into IS NOT NULL OR d.merged_into IS NOT NULL THEN RAISE EXCEPTION 'Already merged'; END IF;
  INSERT INTO public.merchant_customer_merges (merchant_id, kept_id, merged_id, merged_snapshot, actor_id)
  VALUES (k.merchant_id, k.id, d.id, to_jsonb(d), auth.uid());
  UPDATE public.merchant_customers SET merged_into = k.id, archived_at = now() WHERE id = d.id;
  UPDATE public.merchant_customers SET
    email = coalesce(k.email, d.email), phone = coalesce(k.phone, d.phone), address = coalesce(k.address, d.address),
    notes = CASE WHEN d.notes IS NULL THEN k.notes WHEN k.notes IS NULL THEN d.notes ELSE k.notes || E'\n\n' || d.notes END,
    tags = k.tags || d.tags
  WHERE id = k.id;
  UPDATE public.orders SET customer_id = k.id WHERE customer_id = d.id AND merchant_id = k.merchant_id;
  UPDATE public.merchant_jobs SET customer_id = k.id WHERE customer_id = d.id AND merchant_id = k.merchant_id;
  UPDATE public.merchant_customer_notes n SET customer_id = k.id WHERE n.customer_id = d.id AND n.merchant_id = k.merchant_id;
  PERFORM public.crm_refresh_stats(k.id);
END $function$;

CREATE OR REPLACE FUNCTION public.guard_job_customer()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.customer_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.merchant_customers c WHERE c.id = NEW.customer_id AND c.merchant_id = NEW.merchant_id) THEN
    RAISE EXCEPTION 'Customer belongs to another business';
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.guard_job_customer() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_job_customer ON public.merchant_jobs;
CREATE TRIGGER guard_job_customer BEFORE INSERT OR UPDATE OF customer_id, merchant_id ON public.merchant_jobs
  FOR EACH ROW EXECUTE FUNCTION public.guard_job_customer();

-- 2. Products stay on their own business's shop
CREATE OR REPLACE FUNCTION public.guard_product_storefront()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.storefront_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.merchant_storefronts s WHERE s.id = NEW.storefront_id AND s.merchant_id = NEW.merchant_id) THEN
    RAISE EXCEPTION 'Storefront belongs to another business';
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.guard_product_storefront() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_product_storefront ON public.merchant_products;
CREATE TRIGGER guard_product_storefront BEFORE INSERT OR UPDATE OF storefront_id, merchant_id ON public.merchant_products
  FOR EACH ROW EXECUTE FUNCTION public.guard_product_storefront();

-- 3. Orders only move forward
CREATE OR REPLACE FUNCTION public.guard_merchant_order_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _old integer; _new integer;
BEGIN
  IF auth.uid() IS NULL OR public.is_staff(auth.uid()) THEN RETURN NEW; END IF;
  IF NEW.customer_id IS DISTINCT FROM OLD.customer_id AND NEW.customer_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.merchant_customers c WHERE c.id = NEW.customer_id AND c.merchant_id = NEW.merchant_id) THEN
    RAISE EXCEPTION 'Customer belongs to another business';
  END IF;
  IF (to_jsonb(NEW) - 'status' - 'updated_at' - 'customer_id') IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'updated_at' - 'customer_id') THEN
    RAISE EXCEPTION 'Only the order status can be changed';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status IN ('pending','paid','failed','refunded') THEN
      RAISE EXCEPTION 'This status is set automatically by payments';
    END IF;
    IF OLD.status IN ('completed','cancelled','refunded','failed') THEN
      RAISE EXCEPTION 'This order is closed and cannot be changed';
    END IF;
    IF OLD.paid_at IS NULL AND NEW.status <> 'cancelled' THEN
      RAISE EXCEPTION 'Unpaid orders can only be cancelled';
    END IF;
    IF NEW.status <> 'cancelled' THEN
      _old := CASE OLD.status WHEN 'preparing' THEN 1 WHEN 'ready' THEN 2 WHEN 'out_for_delivery' THEN 3 ELSE 0 END;
      _new := CASE NEW.status WHEN 'preparing' THEN 1 WHEN 'ready' THEN 2 WHEN 'out_for_delivery' THEN 3 WHEN 'completed' THEN 4 ELSE 0 END;
      IF _new <= _old THEN
        RAISE EXCEPTION 'Orders can only move forward';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $function$;

-- 4. Sent email records come only from the sending service
CREATE OR REPLACE FUNCTION public.guard_admin_email_message()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' THEN RAISE EXCEPTION 'Only drafts can be saved directly'; END IF;
    NEW.sent_by := auth.uid();
    NEW.sent_by_email := nullif(auth.jwt() ->> 'email', '');
    NEW.sent_at := NULL;
    NEW.provider_message_id := NULL;
    NEW.error_text := NULL;
    NEW.direction := 'outbound';
    RETURN NEW;
  END IF;
  IF OLD.status <> 'draft' OR NEW.status <> 'draft' THEN
    RAISE EXCEPTION 'Only drafts can be edited';
  END IF;
  NEW.sent_by := OLD.sent_by;
  NEW.sent_by_email := OLD.sent_by_email;
  NEW.sent_at := NULL;
  NEW.provider_message_id := NULL;
  NEW.error_text := NULL;
  NEW.direction := OLD.direction;
  NEW.created_at := OLD.created_at;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.guard_admin_email_message() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_admin_email_message ON public.admin_email_messages;
CREATE TRIGGER guard_admin_email_message BEFORE INSERT OR UPDATE ON public.admin_email_messages
  FOR EACH ROW EXECUTE FUNCTION public.guard_admin_email_message();

-- Attachment records for sent messages are written by the sending service too
CREATE OR REPLACE FUNCTION public.guard_admin_email_attachment()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.admin_email_messages m WHERE m.id = NEW.message_id AND m.status = 'draft') THEN
    RAISE EXCEPTION 'Attachments can only be added to drafts';
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.guard_admin_email_attachment() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_admin_email_attachment ON public.admin_email_attachments;
CREATE TRIGGER guard_admin_email_attachment BEFORE INSERT OR UPDATE ON public.admin_email_attachments
  FOR EACH ROW EXECUTE FUNCTION public.guard_admin_email_attachment();

-- 5. Retired legal versions are staff-only
DROP POLICY IF EXISTS "Published versions are public, drafts staff-only" ON public.legal_document_versions;
CREATE POLICY "Published versions are public, others staff-only" ON public.legal_document_versions
  FOR SELECT USING (status = 'published' OR public.is_staff(auth.uid()));