CREATE TABLE public.sites_module_catalog (
  module_key text PRIMARY KEY,
  status text NOT NULL DEFAULT 'coming_soon' CHECK (status IN ('available','coming_soon')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sites_module_catalog TO anon, authenticated;
GRANT ALL ON public.sites_module_catalog TO service_role;
ALTER TABLE public.sites_module_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read module availability" ON public.sites_module_catalog FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.sites_module_catalog (module_key, status) VALUES
 ('commerce','available'),('food','available'),('invoicing','available'),('analytics','available'),
 ('crm','coming_soon'),('appointments','coming_soon'),('marketing','coming_soon'),('automation','coming_soon'),('documents','coming_soon'),('security','coming_soon');

CREATE TABLE public.merchant_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  module_key text NOT NULL REFERENCES public.sites_module_catalog(module_key),
  enabled boolean NOT NULL DEFAULT false,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  admin_locked boolean NOT NULL DEFAULT false,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, module_key)
);
GRANT SELECT ON public.merchant_modules TO authenticated;
GRANT ALL ON public.merchant_modules TO service_role;
ALTER TABLE public.merchant_modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read modules" ON public.merchant_modules FOR SELECT TO authenticated
 USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));

CREATE TABLE public.sites_module_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE CASCADE,
  module_key text NOT NULL,
  action text NOT NULL,
  actor_id uuid,
  by_staff boolean NOT NULL DEFAULT false,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sites_module_events_merchant_idx ON public.sites_module_events (merchant_id, created_at DESC);
GRANT SELECT ON public.sites_module_events TO authenticated;
GRANT ALL ON public.sites_module_events TO service_role;
ALTER TABLE public.sites_module_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read module events" ON public.sites_module_events FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE OR REPLACE FUNCTION public.sites_module_events_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'Module history cannot be changed'; END $$;
CREATE TRIGGER sites_module_events_no_change BEFORE UPDATE OR DELETE ON public.sites_module_events FOR EACH ROW EXECUTE FUNCTION public.sites_module_events_immutable();

-- Backfill: existing businesses keep every tool they use today.
INSERT INTO public.merchant_modules (merchant_id, module_key, enabled)
SELECT m.id, k.key,
  CASE k.key
    WHEN 'commerce' THEN coalesce(m.site_type,'food') IN ('food','store') OR EXISTS (SELECT 1 FROM public.merchant_products p WHERE p.merchant_id = m.id) OR EXISTS (SELECT 1 FROM public.orders o WHERE o.merchant_id = m.id)
    WHEN 'food' THEN coalesce(m.site_type,'food') = 'food'
    ELSE true END
FROM public.merchants m CROSS JOIN (VALUES ('commerce'),('food'),('invoicing'),('analytics')) k(key)
ON CONFLICT DO NOTHING;

-- Dependencies and rules, enforced server-side.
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
  IF _enabled AND _module = 'food' AND NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = _merchant AND module_key = 'commerce' AND enabled) THEN
    RAISE EXCEPTION 'Turn on Commerce first — Food & Ordering uses its payments and orders'; END IF;
  IF NOT _enabled AND _module = 'commerce' AND EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = _merchant AND module_key = 'food' AND enabled) THEN
    RAISE EXCEPTION 'Turn off Food & Ordering first — it depends on Commerce'; END IF;
  INSERT INTO public.merchant_modules (merchant_id, module_key, enabled, updated_by, updated_at)
  VALUES (_merchant, _module, _enabled, auth.uid(), now())
  ON CONFLICT (merchant_id, module_key) DO UPDATE SET enabled = EXCLUDED.enabled, updated_by = EXCLUDED.updated_by, updated_at = now();
  INSERT INTO public.sites_module_events (merchant_id, module_key, action, actor_id) VALUES (_merchant, _module, CASE WHEN _enabled THEN 'enabled' ELSE 'disabled' END, auth.uid());
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_set_module(uuid, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sites_set_module(uuid, text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.sites_admin_set_module(_merchant uuid, _module text, _enabled boolean, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF coalesce(trim(_reason),'') = '' THEN RAISE EXCEPTION 'A reason is required'; END IF;
  INSERT INTO public.merchant_modules (merchant_id, module_key, enabled, admin_locked, updated_by, updated_at)
  VALUES (_merchant, _module, _enabled, NOT _enabled, auth.uid(), now())
  ON CONFLICT (merchant_id, module_key) DO UPDATE SET enabled = EXCLUDED.enabled, admin_locked = EXCLUDED.admin_locked, updated_by = EXCLUDED.updated_by, updated_at = now();
  IF NOT _enabled AND _module = 'commerce' THEN
    UPDATE public.merchant_modules SET enabled = false, admin_locked = true, updated_at = now() WHERE merchant_id = _merchant AND module_key = 'food';
  END IF;
  INSERT INTO public.sites_module_events (merchant_id, module_key, action, actor_id, by_staff, reason)
  VALUES (_merchant, _module, CASE WHEN _enabled THEN 'admin_enabled' ELSE 'admin_disabled' END, auth.uid(), true, left(_reason, 500));
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_admin_set_module(uuid, text, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sites_admin_set_module(uuid, text, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.sites_admin_set_catalog(_module text, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  UPDATE public.sites_module_catalog SET status = _status, updated_at = now() WHERE module_key = _module;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown module'; END IF;
  INSERT INTO public.sites_module_events (module_key, action, actor_id, by_staff) VALUES (_module, 'catalog_' || _status, auth.uid(), true);
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_admin_set_catalog(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sites_admin_set_catalog(text, text) TO authenticated;

-- Merchant-visible history without staff identity.
CREATE OR REPLACE FUNCTION public.sites_my_module_history(_merchant uuid)
RETURNS TABLE (module_key text, action text, by_staff boolean, reason text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.module_key, e.action, e.by_staff, e.reason, e.created_at FROM public.sites_module_events e
  WHERE e.merchant_id = _merchant AND EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND owner_id = auth.uid())
  ORDER BY e.created_at DESC LIMIT 50
$$;
REVOKE EXECUTE ON FUNCTION public.sites_my_module_history(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sites_my_module_history(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.sites_admin_module_usage()
RETURNS TABLE (module_key text, status text, enabled_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.module_key, c.status, count(m.id) FILTER (WHERE m.enabled) FROM public.sites_module_catalog c
  LEFT JOIN public.merchant_modules m ON m.module_key = c.module_key
  WHERE public.is_staff(auth.uid()) GROUP BY c.module_key, c.status
$$;
REVOKE EXECUTE ON FUNCTION public.sites_admin_module_usage() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sites_admin_module_usage() TO authenticated;

-- New businesses: starting modules from website type.
CREATE OR REPLACE FUNCTION public.sites_default_modules() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.merchant_modules (merchant_id, module_key, enabled) VALUES
    (NEW.id, 'commerce', coalesce(NEW.site_type,'food') IN ('food','store')),
    (NEW.id, 'food', coalesce(NEW.site_type,'food') = 'food'),
    (NEW.id, 'invoicing', true), (NEW.id, 'analytics', true)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER merchants_default_modules AFTER INSERT ON public.merchants FOR EACH ROW EXECUTE FUNCTION public.sites_default_modules();

-- Products section is required only when a selling module is on.
CREATE OR REPLACE FUNCTION public.publish_storefront_design(_storefront uuid)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE d public.storefront_designs; v integer; sells boolean;
BEGIN
  IF NOT public.owns_storefront(_storefront) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  SELECT * INTO d FROM public.storefront_designs WHERE storefront_id = _storefront FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No design saved yet'; END IF;
  SELECT EXISTS (SELECT 1 FROM public.merchant_storefronts s JOIN public.merchant_modules mm ON mm.merchant_id = s.merchant_id
    WHERE s.id = _storefront AND mm.module_key IN ('commerce','food') AND mm.enabled) INTO sells;
  PERFORM public.validate_storefront_design(d.draft, sells);
  v := d.published_version + 1;
  PERFORM set_config('app.design_publish', 'on', true);
  UPDATE public.storefront_designs SET published = d.draft, published_version = v, published_at = now() WHERE storefront_id = _storefront;
  PERFORM set_config('app.design_publish', 'off', true);
  INSERT INTO public.storefront_design_versions (storefront_id, version, design, published_by) VALUES (_storefront, v, d.draft, auth.uid());
  RETURN v;
END $function$;

CREATE OR REPLACE FUNCTION public.validate_storefront_design(_d jsonb, _sells boolean)
 RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public'
AS $function$
DECLARE s jsonb; allowed text[] := ARRAY['header','hero','about','products','services','featured','gallery','promo','testimonials','faq','contact','hours','footer','announcement','portfolio','steps','countdown'];
BEGIN
  IF jsonb_typeof(_d) <> 'object' OR jsonb_typeof(_d->'sections') <> 'array' OR jsonb_typeof(_d->'theme') <> 'object' THEN
    RAISE EXCEPTION 'Design is not valid'; END IF;
  IF jsonb_array_length(_d->'sections') > 40 THEN RAISE EXCEPTION 'Too many sections'; END IF;
  IF octet_length(_d::text) > 200000 THEN RAISE EXCEPTION 'Design is too large'; END IF;
  IF _d::text ~* '(<\s*script|javascript:|data:text/html|[\s"''/<]on[a-z]+\s*=)' THEN RAISE EXCEPTION 'Design contains disallowed content'; END IF;
  IF coalesce(_d->'theme'->>'buttonStyle','solid') NOT IN ('solid','outline','pill') THEN RAISE EXCEPTION 'Unknown button style'; END IF;
  IF coalesce(_d->'theme'->>'contentWidth','normal') NOT IN ('narrow','normal','wide') THEN RAISE EXCEPTION 'Unknown content width'; END IF;
  IF coalesce(_d->'theme'->>'layout','essential') NOT IN ('essential','editorial','studio','local','signature','expressive') THEN RAISE EXCEPTION 'Unknown theme'; END IF;
  FOR s IN SELECT * FROM jsonb_array_elements(_d->'sections') LOOP
    IF NOT ((s->>'type') = ANY(allowed)) THEN RAISE EXCEPTION 'Unknown section type'; END IF;
    IF coalesce(s->'props'->>'layout','split') NOT IN ('split','full','centered') THEN RAISE EXCEPTION 'Unknown hero layout'; END IF;
    IF s->'props' ? 'date' AND (s->'props'->>'date') !~ '^\d{4}-\d{2}-\d{2}$' THEN RAISE EXCEPTION 'Invalid date'; END IF;
  END LOOP;
  IF _sells AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_d->'sections') x WHERE x->>'type' = 'products' AND coalesce((x->>'hidden')::boolean, false) = false) THEN
    RAISE EXCEPTION 'Your website needs a visible products section so customers can order'; END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.validate_storefront_design(_d jsonb)
 RETURNS void LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$ SELECT public.validate_storefront_design(_d, true) $$;