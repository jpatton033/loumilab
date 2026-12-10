CREATE TABLE public.merchant_module_subscriptions (
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  module_key text NOT NULL,
  status text NOT NULL DEFAULT 'incomplete' CHECK (status IN ('incomplete','active','trialing','past_due','canceled','grace')),
  stripe_subscription_id text UNIQUE,
  stripe_customer_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  grace_until timestamptz,
  livemode boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (merchant_id, module_key)
);
ALTER TABLE public.merchant_module_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read add-on subscriptions" ON public.merchant_module_subscriptions FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));

INSERT INTO public.sites_module_catalog (module_key, status) VALUES ('advanced_commerce','available'), ('advanced_analytics','available') ON CONFLICT DO NOTHING;

-- Mirrors MODULE_PRICES in supabase/functions/_shared/sitesPlans.ts.
CREATE OR REPLACE FUNCTION public.sites_module_is_paid(_module text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT _module IN ('advanced_commerce','crm','appointments','invoicing','marketing','automation','advanced_analytics','documents','security')
$$;

CREATE OR REPLACE FUNCTION public.sites_module_entitled(_merchant uuid, _module text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NOT public.sites_module_is_paid(_module)
    OR (_module IN ('advanced_commerce','advanced_analytics') AND EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND plan_slug IN ('pro','business','custom')))
    OR EXISTS (SELECT 1 FROM public.merchant_module_subscriptions s WHERE s.merchant_id = _merchant AND s.module_key = _module
       AND (s.status IN ('active','trialing','past_due') OR (s.status = 'grace' AND s.grace_until > now())))
$$;
REVOKE EXECUTE ON FUNCTION public.sites_module_entitled(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sites_module_entitled(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.sites_set_module(_merchant uuid, _module text, _enabled boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE st text; locked boolean;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND owner_id = auth.uid()) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  SELECT status INTO st FROM public.sites_module_catalog WHERE module_key = _module;
  IF st IS NULL THEN RAISE EXCEPTION 'Unknown module'; END IF;
  IF _enabled AND st <> 'available' THEN RAISE EXCEPTION 'This module is coming soon'; END IF;
  SELECT admin_locked INTO locked FROM public.merchant_modules WHERE merchant_id = _merchant AND module_key = _module;
  IF _enabled AND coalesce(locked,false) THEN RAISE EXCEPTION 'Loumilab paused this module for your account. Contact support.'; END IF;
  IF _enabled AND NOT public.sites_module_entitled(_merchant, _module) THEN RAISE EXCEPTION 'PAYMENT_REQUIRED'; END IF;
  IF _enabled AND _module IN ('food','advanced_commerce') AND NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = _merchant AND module_key = 'commerce' AND enabled) THEN
    RAISE EXCEPTION 'Turn on Commerce first'; END IF;
  IF NOT _enabled AND _module = 'commerce' AND EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = _merchant AND module_key IN ('food','advanced_commerce') AND enabled) THEN
    RAISE EXCEPTION 'Turn off Food & Ordering and Advanced Commerce first'; END IF;
  IF _enabled AND _module = 'advanced_analytics' AND NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = _merchant AND module_key = 'analytics' AND enabled) THEN
    RAISE EXCEPTION 'Turn on Analytics first'; END IF;
  INSERT INTO public.merchant_modules (merchant_id, module_key, enabled, updated_by, updated_at)
  VALUES (_merchant, _module, _enabled, auth.uid(), now())
  ON CONFLICT (merchant_id, module_key) DO UPDATE SET enabled = EXCLUDED.enabled, updated_by = EXCLUDED.updated_by, updated_at = now();
  INSERT INTO public.sites_module_events (merchant_id, module_key, action, actor_id) VALUES (_merchant, _module, CASE WHEN _enabled THEN 'enabled' ELSE 'disabled' END, auth.uid());
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_set_module(uuid, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sites_set_module(uuid, text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.sites_default_modules() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.merchant_modules (merchant_id, module_key, enabled) VALUES
    (NEW.id, 'commerce', coalesce(NEW.site_type,'food') IN ('food','store')),
    (NEW.id, 'food', coalesce(NEW.site_type,'food') = 'food'),
    (NEW.id, 'analytics', true)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

-- Switches off paid add-ons whose payment or notice period has ended. Data is never deleted.
CREATE OR REPLACE FUNCTION public.sites_expire_addons() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n integer := 0;
BEGIN
  FOR r IN SELECT mm.merchant_id, mm.module_key FROM public.merchant_modules mm
    WHERE mm.enabled AND public.sites_module_is_paid(mm.module_key) AND NOT public.sites_module_entitled(mm.merchant_id, mm.module_key)
  LOOP
    UPDATE public.merchant_modules SET enabled = false, updated_at = now() WHERE merchant_id = r.merchant_id AND module_key = r.module_key;
    INSERT INTO public.sites_module_events (merchant_id, module_key, action, reason) VALUES (r.merchant_id, r.module_key, 'admin_disabled', 'Add-on not paid');
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_expire_addons() FROM public, anon, authenticated;

-- Current users of paid add-ons get a 14-day notice period.
INSERT INTO public.merchant_module_subscriptions (merchant_id, module_key, status, grace_until)
SELECT merchant_id, module_key, 'grace', now() + interval '14 days' FROM public.merchant_modules
WHERE enabled AND public.sites_module_is_paid(module_key)
ON CONFLICT DO NOTHING;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('sites-expire-addons', '20 6 * * *', 'select public.sites_expire_addons()');
  END IF;
END $$;