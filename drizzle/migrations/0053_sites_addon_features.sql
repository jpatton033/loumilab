-- CRM fields
ALTER TABLE public.merchant_customers ADD COLUMN pipeline_stage text CHECK (pipeline_stage IN ('lead','contacted','proposal','won','lost')),
  ADD COLUMN follow_up_on date, ADD COLUMN deal_value_cents integer CHECK (deal_value_cents >= 0);
CREATE OR REPLACE FUNCTION public.crm_guard_pipeline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (NEW.pipeline_stage IS DISTINCT FROM OLD.pipeline_stage OR NEW.follow_up_on IS DISTINCT FROM OLD.follow_up_on OR NEW.deal_value_cents IS DISTINCT FROM OLD.deal_value_cents)
     AND auth.uid() IS NOT NULL AND NOT public.sites_module_entitled(NEW.merchant_id, 'crm') THEN
    RAISE EXCEPTION 'The CRM add-on is required for pipeline and follow-ups';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER crm_guard_pipeline BEFORE UPDATE ON public.merchant_customers FOR EACH ROW EXECUTE FUNCTION public.crm_guard_pipeline();
CREATE INDEX merchant_customers_follow_up_idx ON public.merchant_customers (merchant_id, follow_up_on) WHERE follow_up_on IS NOT NULL;

-- Marketing
CREATE TABLE public.marketing_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  name text CHECK (length(name) <= 120),
  source text NOT NULL DEFAULT 'signup_form',
  consent_at timestamptz NOT NULL DEFAULT now(),
  unsubscribed_at timestamptz,
  unsubscribe_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, email)
);
ALTER TABLE public.marketing_subscribers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read subscribers" ON public.marketing_subscribers FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Owners update subscribers" ON public.marketing_subscribers FOR UPDATE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners remove subscribers" ON public.marketing_subscribers FOR DELETE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE TABLE public.marketing_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (length(subject) BETWEEN 1 AND 150),
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 20000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sending','sent')),
  recipient_count integer NOT NULL DEFAULT 0,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX marketing_campaigns_merchant_idx ON public.marketing_campaigns (merchant_id, created_at DESC);
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read campaigns" ON public.marketing_campaigns FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Owners add campaigns" ON public.marketing_campaigns FOR INSERT TO authenticated
  WITH CHECK (status = 'draft' AND merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) AND public.sites_module_entitled(merchant_id, 'marketing'));
CREATE POLICY "Owners edit draft campaigns" ON public.marketing_campaigns FOR UPDATE TO authenticated
  USING (status = 'draft' AND merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())))
  WITH CHECK (status = 'draft');
CREATE POLICY "Owners delete draft campaigns" ON public.marketing_campaigns FOR DELETE TO authenticated
  USING (status = 'draft' AND merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.marketing_subscribe(_slug text, _email text, _name text, _consent boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m uuid; e text := lower(trim(_email));
BEGIN
  IF NOT coalesce(_consent, false) THEN RETURN jsonb_build_object('ok', false, 'error', 'Consent is required'); END IF;
  IF e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(e) > 254 THEN RETURN jsonb_build_object('ok', false, 'error', 'Enter a valid email'); END IF;
  SELECT merchant_id INTO m FROM public.merchant_storefronts WHERE slug = _slug AND status::text <> 'draft' LIMIT 1;
  IF m IS NULL OR NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = m AND module_key = 'marketing' AND enabled) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Signups are not open'); END IF;
  IF NOT public.check_and_increment_rate_limit('mkt:' || m::text || ':' || e, 3, 3600) THEN RETURN jsonb_build_object('ok', true); END IF;
  INSERT INTO public.marketing_subscribers (merchant_id, email, name, consent_at)
  VALUES (m, e, nullif(left(trim(coalesce(_name,'')),120),''), now())
  ON CONFLICT (merchant_id, email) DO UPDATE SET unsubscribed_at = NULL, consent_at = now();
  RETURN jsonb_build_object('ok', true);
END $$;
GRANT EXECUTE ON FUNCTION public.marketing_subscribe(text, text, text, boolean) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.marketing_unsubscribe(_token uuid) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH u AS (UPDATE public.marketing_subscribers SET unsubscribed_at = coalesce(unsubscribed_at, now()) WHERE unsubscribe_token = _token RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM u)
$$;
GRANT EXECUTE ON FUNCTION public.marketing_unsubscribe(uuid) TO anon, authenticated;

-- Documents
CREATE TABLE public.merchant_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
  folder text NOT NULL DEFAULT 'General' CHECK (length(folder) BETWEEN 1 AND 60),
  storage_path text NOT NULL UNIQUE,
  size_bytes bigint NOT NULL DEFAULT 0,
  content_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX merchant_documents_merchant_idx ON public.merchant_documents (merchant_id, created_at DESC);
ALTER TABLE public.merchant_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read documents" ON public.merchant_documents FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners add documents" ON public.merchant_documents FOR INSERT TO authenticated
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) AND public.sites_module_entitled(merchant_id, 'documents')
    AND split_part(storage_path, '/', 1) = merchant_id::text);
CREATE POLICY "Owners edit documents" ON public.merchant_documents FOR UPDATE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners delete documents" ON public.merchant_documents FOR DELETE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE POLICY "Owners read their document files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'merchant-documents' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners upload document files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'merchant-documents' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners delete document files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'merchant-documents' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.merchants WHERE owner_id = (select auth.uid())));

-- Workflow Automation
CREATE TABLE public.merchant_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  due_on date,
  customer_id uuid REFERENCES public.merchant_customers(id) ON DELETE SET NULL,
  done_at timestamptz,
  source text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX merchant_tasks_merchant_idx ON public.merchant_tasks (merchant_id, created_at DESC);
CREATE INDEX merchant_tasks_customer_idx ON public.merchant_tasks (customer_id);
ALTER TABLE public.merchant_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage tasks" ON public.merchant_tasks FOR ALL TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())))
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE TABLE public.automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  trigger_event text NOT NULL CHECK (trigger_event IN ('order_paid','booking_created','invoice_paid','customer_created')),
  action text NOT NULL CHECK (action IN ('tag_customer','create_task')),
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX automation_rules_merchant_idx ON public.automation_rules (merchant_id, trigger_event);
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read rules" ON public.automation_rules FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners add rules" ON public.automation_rules FOR INSERT TO authenticated
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) AND public.sites_module_entitled(merchant_id, 'automation'));
CREATE POLICY "Owners edit rules" ON public.automation_rules FOR UPDATE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners delete rules" ON public.automation_rules FOR DELETE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE TABLE public.automation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id uuid NOT NULL REFERENCES public.automation_rules(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  ref_id uuid,
  result text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX automation_runs_merchant_idx ON public.automation_runs (merchant_id, created_at DESC);
CREATE INDEX automation_runs_rule_idx ON public.automation_runs (rule_id);
ALTER TABLE public.automation_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read runs" ON public.automation_runs FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.automation_fire(_merchant uuid, _event text, _ref uuid, _customer uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; tag text; res text;
BEGIN
  IF _merchant IS NULL OR NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = _merchant AND module_key = 'automation' AND enabled) THEN RETURN; END IF;
  FOR r IN SELECT * FROM public.automation_rules WHERE merchant_id = _merchant AND trigger_event = _event AND active LOOP
    BEGIN
      IF r.action = 'tag_customer' THEN
        tag := left(trim(coalesce(r.config->>'tag','')), 40);
        IF _customer IS NULL OR tag = '' THEN res := 'skipped: no customer'; ELSE
          UPDATE public.merchant_customers SET tags = CASE WHEN tag = ANY(coalesce(tags,'{}')) THEN tags ELSE array_append(coalesce(tags,'{}'), tag) END WHERE id = _customer AND merchant_id = _merchant;
          res := 'tagged ' || tag;
        END IF;
      ELSE
        INSERT INTO public.merchant_tasks (merchant_id, title, due_on, customer_id, source)
        VALUES (_merchant, left(coalesce(nullif(trim(r.config->>'title'),''), r.name), 200),
          CASE WHEN (r.config->>'due_days') ~ '^\d{1,3}$' THEN current_date + (r.config->>'due_days')::int END, _customer, 'automation');
        res := 'task created';
      END IF;
    EXCEPTION WHEN others THEN res := 'failed';
    END;
    INSERT INTO public.automation_runs (rule_id, merchant_id, ref_id, result) VALUES (r.id, _merchant, _ref, res);
  END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.automation_fire(uuid, text, uuid, uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.automation_on_order() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.paid_at IS NOT NULL AND (TG_OP = 'INSERT' OR OLD.paid_at IS NULL) THEN PERFORM public.automation_fire(NEW.merchant_id, 'order_paid', NEW.id, NEW.customer_id); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER automation_on_order AFTER INSERT OR UPDATE OF paid_at, customer_id ON public.orders FOR EACH ROW EXECUTE FUNCTION public.automation_on_order();

CREATE OR REPLACE FUNCTION public.automation_on_invoice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c uuid;
BEGIN
  IF NEW.paid_at IS NOT NULL AND (TG_OP = 'INSERT' OR OLD.paid_at IS NULL) THEN
    SELECT customer_id INTO c FROM public.merchant_jobs WHERE id = NEW.job_id;
    PERFORM public.automation_fire(NEW.merchant_id, 'invoice_paid', NEW.id, c);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER automation_on_invoice AFTER INSERT OR UPDATE OF paid_at ON public.merchant_invoices FOR EACH ROW EXECUTE FUNCTION public.automation_on_invoice();

CREATE OR REPLACE FUNCTION public.automation_on_booking() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.automation_fire(NEW.merchant_id, 'booking_created', NEW.id, NEW.customer_id); RETURN NEW; END $$;
CREATE TRIGGER automation_on_booking AFTER INSERT ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.automation_on_booking();

CREATE OR REPLACE FUNCTION public.automation_on_customer() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.automation_fire(NEW.merchant_id, 'customer_created', NEW.id, NEW.id); RETURN NEW; END $$;
CREATE TRIGGER automation_on_customer AFTER INSERT ON public.merchant_customers FOR EACH ROW EXECUTE FUNCTION public.automation_on_customer();

-- Cybersecurity
CREATE TABLE public.security_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  domain text NOT NULL,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  results jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX security_scans_merchant_idx ON public.security_scans (merchant_id, created_at DESC);
ALTER TABLE public.security_scans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read scans" ON public.security_scans FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));

UPDATE public.sites_module_catalog SET status = 'available', updated_at = now() WHERE module_key IN ('marketing','automation','documents','security');