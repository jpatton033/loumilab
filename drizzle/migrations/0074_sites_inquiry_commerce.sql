
ALTER TABLE public.merchant_products
  ADD COLUMN action text CHECK (action IN ('cart','quote','inquire','service','contact','display')),
  ADD COLUMN action_label text CHECK (char_length(action_label) <= 40);
ALTER TABLE public.merchant_services
  ADD COLUMN action text CHECK (action IN ('cart','quote','inquire','service','contact','display')),
  ADD COLUMN action_label text CHECK (char_length(action_label) <= 40);

ALTER TABLE public.merchant_storefronts
  ADD COLUMN default_action text CHECK (default_action IN ('cart','quote','inquire','service','contact','display')),
  ADD COLUMN inquiry_form jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(inquiry_form) = 'object' AND char_length(inquiry_form::text) < 20000);

ALTER TABLE public.merchants
  ADD COLUMN inquiry_notify boolean NOT NULL DEFAULT true,
  ADD COLUMN inquiry_notify_email text
    CHECK (inquiry_notify_email IS NULL OR (char_length(inquiry_notify_email) <= 255 AND inquiry_notify_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  ADD COLUMN inquiry_retention_months integer CHECK (inquiry_retention_months IN (6, 12, 24));

ALTER TABLE public.merchant_jobs
  ADD COLUMN request_type text CHECK (request_type IN ('quote','inquire','service','contact')),
  ADD COLUMN product_id uuid REFERENCES public.merchant_products(id) ON DELETE SET NULL,
  ADD COLUMN quantity integer CHECK (quantity BETWEEN 1 AND 100000),
  ADD COLUMN preferred_date date,
  ADD COLUMN form_responses jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(form_responses) = 'array' AND char_length(form_responses::text) < 30000),
  ADD COLUMN request_status text NOT NULL DEFAULT 'new'
    CHECK (request_status IN ('new','in_progress','awaiting_customer','quote_sent','accepted','declined','completed','archived')),
  ADD COLUMN read_at timestamptz,
  ADD COLUMN public_token uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN merchant_unread_count integer NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX merchant_jobs_public_token_idx ON public.merchant_jobs (public_token);
CREATE INDEX merchant_jobs_inbox_idx ON public.merchant_jobs (merchant_id, created_at DESC);
CREATE INDEX merchant_jobs_product_idx ON public.merchant_jobs (product_id);

DROP POLICY "Anyone can submit a service request" ON public.merchant_jobs;
CREATE POLICY "Anyone can submit a service request" ON public.merchant_jobs
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'request'::job_status AND total_cents IS NULL AND internal_notes IS NULL
    AND request_status = 'new' AND read_at IS NULL AND merchant_unread_count = 0);

CREATE OR REPLACE FUNCTION public.get_public_store_context(_storefront_id uuid)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'accepting_orders', m.accepting_orders,
    'industry_slug', m.industry_slug,
    'inquiry_cta', s.inquiry_cta,
    'default_action', s.default_action,
    'inquiry_form', s.inquiry_form,
    'site_type', m.site_type
  )
  from public.merchant_storefronts s
  join public.merchants m on m.id = s.merchant_id
  where s.id = _storefront_id
    and (s.is_published or s.status in ('published', 'paused'))
$function$;

-- Anonymous form-open counter (no visitor identity).
CREATE TABLE public.merchant_inquiry_opens (
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT current_date,
  product_id uuid REFERENCES public.merchant_products(id) ON DELETE CASCADE,
  opens integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX merchant_inquiry_opens_key ON public.merchant_inquiry_opens
  (merchant_id, day, (COALESCE(product_id, '00000000-0000-0000-0000-000000000000'::uuid)));
CREATE INDEX merchant_inquiry_opens_product_idx ON public.merchant_inquiry_opens (product_id);
GRANT SELECT ON public.merchant_inquiry_opens TO authenticated;
GRANT ALL ON public.merchant_inquiry_opens TO service_role;
ALTER TABLE public.merchant_inquiry_opens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read form activity" ON public.merchant_inquiry_opens
  FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT m.id FROM public.merchants m WHERE m.owner_id = (SELECT auth.uid()))
    OR (SELECT public.is_staff((SELECT auth.uid()))));

CREATE OR REPLACE FUNCTION public.record_inquiry_form_open(_storefront_id uuid, _product_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _merchant uuid; _product uuid;
BEGIN
  SELECT s.merchant_id INTO _merchant FROM public.merchant_storefronts s
   WHERE s.id = _storefront_id AND s.is_published;
  IF _merchant IS NULL THEN RETURN; END IF;
  IF _product_id IS NOT NULL THEN
    SELECT p.id INTO _product FROM public.merchant_products p
     WHERE p.id = _product_id AND p.storefront_id = _storefront_id;
  END IF;
  IF public.check_and_increment_rate_limit('inquiry_open:' || _merchant::text, 2000, 3600) THEN RETURN; END IF;
  INSERT INTO public.merchant_inquiry_opens (merchant_id, day, product_id, opens)
  VALUES (_merchant, current_date, _product, 1)
  ON CONFLICT (merchant_id, day, (COALESCE(product_id, '00000000-0000-0000-0000-000000000000'::uuid)))
  DO UPDATE SET opens = public.merchant_inquiry_opens.opens + 1;
END $function$;
REVOKE EXECUTE ON FUNCTION public.record_inquiry_form_open(uuid, uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.record_inquiry_form_open(uuid, uuid) TO anon, authenticated, service_role;

-- A quote sent or answered moves the request along.
CREATE OR REPLACE FUNCTION public.sync_request_status_from_quote()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _next text;
BEGIN
  IF NEW.job_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  _next := CASE NEW.status::text WHEN 'sent' THEN 'quote_sent' WHEN 'approved' THEN 'accepted' WHEN 'declined' THEN 'declined' ELSE NULL END;
  IF _next IS NULL THEN RETURN NEW; END IF;
  UPDATE public.merchant_jobs SET request_status = _next
   WHERE id = NEW.job_id AND request_status NOT IN ('completed', 'archived')
     AND (_next <> 'quote_sent' OR request_status IN ('new', 'in_progress', 'awaiting_customer'));
  RETURN NEW;
END $function$;
CREATE TRIGGER merchant_quotes_sync_request_status
  AFTER INSERT OR UPDATE OF status ON public.merchant_quotes
  FOR EACH ROW EXECUTE FUNCTION public.sync_request_status_from_quote();

-- Messages on a request (Messaging module). Written only by the server.
CREATE TABLE public.inquiry_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.merchant_jobs(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('customer', 'merchant')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inquiry_messages_job_idx ON public.inquiry_messages (job_id, created_at);
CREATE INDEX inquiry_messages_merchant_idx ON public.inquiry_messages (merchant_id);
GRANT SELECT ON public.inquiry_messages TO authenticated;
GRANT ALL ON public.inquiry_messages TO service_role;
ALTER TABLE public.inquiry_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read request messages" ON public.inquiry_messages
  FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT m.id FROM public.merchants m WHERE m.owner_id = (SELECT auth.uid()))
    OR (SELECT public.is_staff((SELECT auth.uid()))));

-- What the visitor sees from their private link.
CREATE OR REPLACE FUNCTION public.get_inquiry_by_token(_token uuid)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'business_name', m.business_name,
    'title', j.title,
    'request_type', j.request_type,
    'request_status', j.request_status,
    'created_at', j.created_at,
    'customer_name', j.customer_name,
    'messaging_enabled', public.merchant_messaging_enabled(j.merchant_id),
    'messages', CASE WHEN public.merchant_messaging_enabled(j.merchant_id) THEN COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', x.id, 'sender', x.sender, 'body', x.body, 'created_at', x.created_at) ORDER BY x.created_at)
      FROM public.inquiry_messages x WHERE x.job_id = j.id), '[]'::jsonb) ELSE '[]'::jsonb END
  )
  FROM public.merchant_jobs j JOIN public.merchants m ON m.id = j.merchant_id
  WHERE j.public_token = _token
$function$;
REVOKE EXECUTE ON FUNCTION public.get_inquiry_by_token(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.get_inquiry_by_token(uuid) TO anon, authenticated, service_role;

-- Inquiry activity for the owner's analytics (runs with the caller's own access).
CREATE OR REPLACE FUNCTION public.inquiry_analytics(_merchant uuid, _days integer DEFAULT 30)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public'
AS $function$
  WITH j AS (
    SELECT * FROM public.merchant_jobs
    WHERE merchant_id = _merchant AND created_at >= now() - make_interval(days => LEAST(GREATEST(_days, 1), 365))
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM j),
    'unread', (SELECT count(*) FROM public.merchant_jobs WHERE merchant_id = _merchant AND read_at IS NULL AND request_status <> 'archived'),
    'by_status', COALESCE((SELECT jsonb_object_agg(request_status, n) FROM (SELECT request_status, count(*) n FROM j GROUP BY 1) s), '{}'::jsonb),
    'by_type', COALESCE((SELECT jsonb_object_agg(COALESCE(request_type, 'service'), n) FROM (SELECT request_type, count(*) n FROM j GROUP BY 1) s), '{}'::jsonb),
    'by_item', COALESCE((SELECT jsonb_agg(jsonb_build_object('title', title, 'count', n) ORDER BY n DESC) FROM (SELECT title, count(*) n FROM j GROUP BY 1 ORDER BY 2 DESC LIMIT 10) s), '[]'::jsonb),
    'opens', COALESCE((SELECT sum(opens) FROM public.merchant_inquiry_opens WHERE merchant_id = _merchant AND day >= current_date - LEAST(GREATEST(_days, 1), 365)), 0),
    'converted', (SELECT count(*) FROM j WHERE request_status IN ('accepted', 'completed')
       OR (customer_email IS NOT NULL AND EXISTS (SELECT 1 FROM public.orders o WHERE o.merchant_id = j.merchant_id AND o.paid_at IS NOT NULL AND o.created_at > j.created_at AND lower(o.customer_email) = j.customer_email)))
  )
$function$;
REVOKE EXECUTE ON FUNCTION public.inquiry_analytics(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.inquiry_analytics(uuid, integer) TO authenticated, service_role;

-- Retention: remove closed requests after the period the owner chose.
CREATE OR REPLACE FUNCTION public.sites_purge_old_inquiries()
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _n integer;
BEGIN
  DELETE FROM public.merchant_jobs j USING public.merchants m
   WHERE m.id = j.merchant_id AND m.inquiry_retention_months IS NOT NULL
     AND j.request_status IN ('completed', 'declined', 'archived')
     AND j.updated_at < now() - make_interval(months => m.inquiry_retention_months)
     AND NOT EXISTS (SELECT 1 FROM public.merchant_invoices i WHERE i.job_id = j.id);
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n;
END $function$;
REVOKE EXECUTE ON FUNCTION public.sites_purge_old_inquiries() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sites_purge_old_inquiries() TO service_role;

SELECT cron.schedule('sites-purge-inquiries', '47 5 * * *', $$SELECT public.sites_purge_old_inquiries()$$);
