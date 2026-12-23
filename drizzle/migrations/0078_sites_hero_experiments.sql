CREATE TABLE public.sites_experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL,
  run integer NOT NULL DEFAULT 1,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','running','paused','completed')),
  allocation_b integer NOT NULL DEFAULT 50 CHECK (allocation_b BETWEEN 0 AND 100),
  default_variant text NOT NULL DEFAULT 'a' CHECK (default_variant IN ('a','b')),
  applied_variant text CHECK (applied_variant IN ('a','b')),
  baseline_rate numeric,
  mde_relative numeric NOT NULL DEFAULT 1.0,
  target_per_variant integer,
  min_days integer NOT NULL DEFAULT 30,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (key, run)
);
CREATE UNIQUE INDEX sites_experiments_one_live ON public.sites_experiments (key) WHERE status <> 'completed';
GRANT SELECT ON public.sites_experiments TO authenticated;
GRANT ALL ON public.sites_experiments TO service_role;
ALTER TABLE public.sites_experiments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read experiments" ON public.sites_experiments FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));

CREATE TABLE public.sites_experiment_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id uuid NOT NULL REFERENCES public.sites_experiments(id) ON DELETE CASCADE,
  visitor_id text NOT NULL,
  variant text NOT NULL CHECK (variant IN ('a','b')),
  country text,
  device text NOT NULL DEFAULT 'mobile',
  browser text,
  source text,
  campaign text,
  is_returning boolean NOT NULL DEFAULT false,
  user_id uuid,
  linked_at timestamptz,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (experiment_id, visitor_id)
);
CREATE INDEX sites_experiment_assignments_user_idx ON public.sites_experiment_assignments (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX sites_experiment_assignments_visitor_idx ON public.sites_experiment_assignments (visitor_id);
GRANT SELECT ON public.sites_experiment_assignments TO authenticated;
GRANT ALL ON public.sites_experiment_assignments TO service_role;
ALTER TABLE public.sites_experiment_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read experiment assignments" ON public.sites_experiment_assignments FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));

CREATE TABLE public.sites_experiment_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  experiment_id uuid NOT NULL REFERENCES public.sites_experiments(id) ON DELETE CASCADE,
  visitor_id text NOT NULL,
  event text NOT NULL,
  value numeric,
  detail text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (experiment_id, visitor_id, event)
);
GRANT SELECT ON public.sites_experiment_events TO authenticated;
GRANT ALL ON public.sites_experiment_events TO service_role;
ALTER TABLE public.sites_experiment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read experiment events" ON public.sites_experiment_events FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));

CREATE TABLE public.sites_experiment_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id uuid NOT NULL REFERENCES public.sites_experiments(id) ON DELETE CASCADE,
  action text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sites_experiment_actions_exp_idx ON public.sites_experiment_actions (experiment_id, created_at DESC);
GRANT SELECT ON public.sites_experiment_actions TO authenticated;
GRANT ALL ON public.sites_experiment_actions TO service_role;
ALTER TABLE public.sites_experiment_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read experiment actions" ON public.sites_experiment_actions FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));

CREATE TABLE public.sites_plan_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  stripe_invoice_id text NOT NULL UNIQUE,
  kind text NOT NULL DEFAULT 'plan' CHECK (kind IN ('plan','addon')),
  amount_cents integer NOT NULL CHECK (amount_cents >= 0),
  currency text NOT NULL DEFAULT 'usd',
  livemode boolean NOT NULL DEFAULT false,
  paid_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sites_plan_payments_merchant_idx ON public.sites_plan_payments (merchant_id, paid_at DESC);
GRANT SELECT ON public.sites_plan_payments TO authenticated;
GRANT ALL ON public.sites_plan_payments TO service_role;
ALTER TABLE public.sites_plan_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read plan payments" ON public.sites_plan_payments FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));

-- Public: what to show right now. No visitor data.
CREATE OR REPLACE FUNCTION public.sites_experiment_config(_key text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('id', id, 'status', status, 'default_variant', default_variant, 'applied_variant', applied_variant)
  FROM public.sites_experiments WHERE key = _key
  ORDER BY (status <> 'completed') DESC, run DESC LIMIT 1;
$$;

-- Public: enrol an anonymous phone visitor. The server picks the version, once.
CREATE OR REPLACE FUNCTION public.sites_experiment_assign(
  _key text, _visitor text, _country text, _device text, _browser text, _source text, _campaign text, _is_returning boolean
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e public.sites_experiments; v text; uid uuid := auth.uid();
BEGIN
  IF _visitor IS NULL OR _visitor !~ '^[a-z0-9]{16,64}$' THEN RETURN NULL; END IF;
  IF _device IS DISTINCT FROM 'mobile' THEN RETURN NULL; END IF;
  IF uid IS NOT NULL AND public.is_staff(uid) THEN RETURN NULL; END IF;
  SELECT * INTO e FROM public.sites_experiments WHERE key = _key AND status = 'running';
  IF NOT FOUND THEN RETURN NULL; END IF;
  INSERT INTO public.sites_experiment_assignments (experiment_id, visitor_id, variant, country, browser, source, campaign, is_returning)
  VALUES (
    e.id, _visitor,
    CASE WHEN random() * 100 < e.allocation_b THEN 'b' ELSE 'a' END,
    CASE WHEN _country ~ '^[A-Z]{2}$' THEN _country END,
    CASE WHEN _browser IN ('safari','chrome','firefox','edge','samsung','instagram','facebook','other') THEN _browser ELSE 'other' END,
    left(coalesce(nullif(lower(_source), ''), 'direct'), 40),
    nullif(left(regexp_replace(coalesce(_campaign, ''), '[^A-Za-z0-9_. -]', '', 'g'), 60), ''),
    coalesce(_is_returning, false)
  ) ON CONFLICT (experiment_id, visitor_id) DO NOTHING;
  SELECT variant INTO v FROM public.sites_experiment_assignments WHERE experiment_id = e.id AND visitor_id = _visitor;
  INSERT INTO public.sites_experiment_events (experiment_id, visitor_id, event)
  VALUES (e.id, _visitor, 'assigned') ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('id', e.id, 'variant', v);
END $$;

-- Public: one step per enrolled visitor, from a fixed list. Counted once.
CREATE OR REPLACE FUNCTION public.sites_experiment_event(_experiment uuid, _visitor text, _event text, _value numeric DEFAULT NULL, _detail text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _event NOT IN ('hero_viewed','poster_loaded','video_started','video_failed','video_fallback','cta_clicked','designs_viewed',
    'builder_started','signup_started','pricing_viewed','plan_selected','trial_started','checkout_started','js_error',
    'perf_lcp','perf_inp','perf_cls','perf_cta_ready','perf_video_start','perf_video_bytes') THEN RETURN; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.sites_experiment_assignments a JOIN public.sites_experiments e ON e.id = a.experiment_id
    WHERE a.experiment_id = _experiment AND a.visitor_id = _visitor AND e.status <> 'completed'
  ) THEN RETURN; END IF;
  INSERT INTO public.sites_experiment_events (experiment_id, visitor_id, event, value, detail)
  VALUES (_experiment, _visitor, _event,
    CASE WHEN _value BETWEEN 0 AND 1000000000 THEN _value END,
    CASE WHEN _detail ~ '^[a-z_]{1,24}$' THEN _detail END)
  ON CONFLICT DO NOTHING;
END $$;

-- Signed-in: tie this browser's enrolment to the account so real results can be counted. Staff are never tied.
CREATE OR REPLACE FUNCTION public.sites_experiment_link(_visitor text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR _visitor IS NULL OR _visitor !~ '^[a-z0-9]{16,64}$' OR public.is_staff(uid) THEN RETURN; END IF;
  UPDATE public.sites_experiment_assignments a SET user_id = uid, linked_at = now()
  WHERE a.visitor_id = _visitor AND a.user_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.sites_experiment_assignments o WHERE o.experiment_id = a.experiment_id AND o.user_id = uid);
END $$;

-- Staff: the side-by-side report. Sign-ups, sites, trials, subscriptions and payments come from the real records.
CREATE OR REPLACE FUNCTION public.admin_sites_experiment_report(
  _experiment uuid, _from timestamptz DEFAULT NULL, _to timestamptz DEFAULT NULL, _country text DEFAULT NULL,
  _browser text DEFAULT NULL, _source text DEFAULT NULL, _campaign text DEFAULT NULL, _is_returning boolean DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  WITH a AS (
    SELECT x.* FROM public.sites_experiment_assignments x
    WHERE x.experiment_id = _experiment
      AND (_from IS NULL OR x.assigned_at >= _from) AND (_to IS NULL OR x.assigned_at < _to)
      AND (_country IS NULL OR x.country = _country) AND (_browser IS NULL OR x.browser = _browser)
      AND (_source IS NULL OR x.source = _source) AND (_campaign IS NULL OR x.campaign = _campaign)
      AND (_is_returning IS NULL OR x.is_returning = _is_returning)
  ),
  ev AS (
    SELECT a.variant, e.event, count(*) AS n
    FROM a JOIN public.sites_experiment_events e ON e.experiment_id = a.experiment_id AND e.visitor_id = a.visitor_id
    WHERE left(e.event, 5) <> 'perf_' GROUP BY 1, 2
  ),
  fb AS (
    SELECT a.variant, coalesce(e.detail, 'other') AS reason, count(*) AS n
    FROM a JOIN public.sites_experiment_events e ON e.experiment_id = a.experiment_id AND e.visitor_id = a.visitor_id
    WHERE e.event = 'video_fallback' GROUP BY 1, 2
  ),
  pf AS (
    SELECT a.variant, e.event, count(*) AS n, avg(e.value) AS avg,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY e.value) AS p50,
      percentile_cont(0.75) WITHIN GROUP (ORDER BY e.value) AS p75
    FROM a JOIN public.sites_experiment_events e ON e.experiment_id = a.experiment_id AND e.visitor_id = a.visitor_id
    WHERE left(e.event, 5) = 'perf_' AND e.value IS NOT NULL GROUP BY 1, 2
  ),
  ver AS (
    SELECT a.variant,
      count(*) AS assigned,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM auth.users u WHERE u.id = a.user_id AND u.created_at >= a.assigned_at - interval '10 minutes')) AS registered,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.merchants m JOIN public.merchant_storefronts s ON s.merchant_id = m.id
        WHERE m.owner_id = a.user_id AND s.created_at >= a.assigned_at)) AS sites_created,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.merchants m JOIN public.merchant_storefronts s ON s.merchant_id = m.id
        WHERE m.owner_id = a.user_id AND s.created_at >= a.assigned_at AND s.is_published)) AS sites_published,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.sites_trials t WHERE t.owner_id = a.user_id AND t.started_at >= a.assigned_at)) AS trials,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.merchants m JOIN public.merchant_subscriptions ms ON ms.merchant_id = m.id
        WHERE m.owner_id = a.user_id AND ms.stripe_subscription_id IS NOT NULL AND ms.created_at >= a.assigned_at)) AS checkouts_completed,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.merchants m JOIN public.merchant_subscriptions ms ON ms.merchant_id = m.id
        WHERE m.owner_id = a.user_id AND ms.status = 'active' AND ms.created_at >= a.assigned_at)) AS subscriptions_active,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.merchants m JOIN public.sites_plan_payments p ON p.merchant_id = m.id
        WHERE m.owner_id = a.user_id AND p.amount_cents > 0 AND p.paid_at >= a.assigned_at)) AS paying,
      coalesce(sum((SELECT sum(p.amount_cents) FROM public.merchants m JOIN public.sites_plan_payments p ON p.merchant_id = m.id
        WHERE m.owner_id = a.user_id AND p.paid_at >= a.assigned_at)), 0) AS revenue_cents
    FROM a GROUP BY 1
  )
  SELECT jsonb_build_object(
    'verified', coalesce((SELECT jsonb_object_agg(variant, to_jsonb(ver) - 'variant') FROM ver), '{}'::jsonb),
    'events', coalesce((SELECT jsonb_agg(to_jsonb(ev)) FROM ev), '[]'::jsonb),
    'fallbacks', coalesce((SELECT jsonb_agg(to_jsonb(fb)) FROM fb), '[]'::jsonb),
    'perf', coalesce((SELECT jsonb_agg(to_jsonb(pf)) FROM pf), '[]'::jsonb),
    'first_assigned', (SELECT min(assigned_at) FROM public.sites_experiment_assignments WHERE experiment_id = _experiment),
    'options', jsonb_build_object(
      'countries', coalesce((SELECT jsonb_agg(DISTINCT country) FROM public.sites_experiment_assignments WHERE experiment_id = _experiment AND country IS NOT NULL), '[]'::jsonb),
      'browsers', coalesce((SELECT jsonb_agg(DISTINCT browser) FROM public.sites_experiment_assignments WHERE experiment_id = _experiment AND browser IS NOT NULL), '[]'::jsonb),
      'sources', coalesce((SELECT jsonb_agg(DISTINCT source) FROM public.sites_experiment_assignments WHERE experiment_id = _experiment AND source IS NOT NULL), '[]'::jsonb),
      'campaigns', coalesce((SELECT jsonb_agg(DISTINCT campaign) FROM public.sites_experiment_assignments WHERE experiment_id = _experiment AND campaign IS NOT NULL), '[]'::jsonb)
    )
  ) INTO result;
  RETURN result;
END $$;

-- Staff: live numbers used to plan the sample size.
CREATE OR REPLACE FUNCTION public.admin_sites_experiment_baseline()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN jsonb_build_object(
    'phone_visits_30d', (SELECT count(DISTINCT session_id) FROM public.site_page_views WHERE path = '/sites' AND device = 'mobile' AND created_at >= now() - interval '30 days'),
    'phone_visits_14d', (SELECT count(DISTINCT session_id) FROM public.site_page_views WHERE path = '/sites' AND device = 'mobile' AND created_at >= now() - interval '14 days'),
    'visits_30d', (SELECT count(DISTINCT session_id) FROM public.site_page_views WHERE path = '/sites' AND created_at >= now() - interval '30 days'),
    'sites_created_30d', (SELECT count(*) FROM public.merchant_storefronts WHERE created_at >= now() - interval '30 days')
  );
END $$;

-- Admins only: every change to a test, recorded.
CREATE OR REPLACE FUNCTION public.admin_sites_experiment_action(_id uuid, _action text, _payload jsonb DEFAULT '{}'::jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e public.sites_experiments; uid uuid := auth.uid(); target uuid := _id; v text := _payload->>'variant';
BEGIN
  IF uid IS NULL OR NOT public.has_role(uid, 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO e FROM public.sites_experiments WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Experiment not found'; END IF;

  IF _action = 'configure' THEN
    IF e.status <> 'draft' THEN RAISE EXCEPTION 'Settings can only change before the test starts'; END IF;
    UPDATE public.sites_experiments SET
      allocation_b = coalesce((_payload->>'allocation_b')::int, allocation_b),
      baseline_rate = coalesce((_payload->>'baseline_rate')::numeric, baseline_rate),
      mde_relative = coalesce((_payload->>'mde_relative')::numeric, mde_relative),
      target_per_variant = coalesce((_payload->>'target_per_variant')::int, target_per_variant),
      min_days = coalesce((_payload->>'min_days')::int, min_days),
      updated_at = now() WHERE id = _id;
  ELSIF _action = 'start' THEN
    IF e.status <> 'draft' THEN RAISE EXCEPTION 'Only a test that has not started can be started'; END IF;
    IF e.target_per_variant IS NULL THEN RAISE EXCEPTION 'Set the planned sample size first'; END IF;
    UPDATE public.sites_experiments SET status = 'running', started_at = now(), applied_variant = NULL, updated_at = now() WHERE id = _id;
  ELSIF _action = 'pause' THEN
    IF e.status <> 'running' THEN RAISE EXCEPTION 'Only a running test can be paused'; END IF;
    UPDATE public.sites_experiments SET status = 'paused', updated_at = now() WHERE id = _id;
  ELSIF _action = 'resume' THEN
    IF e.status <> 'paused' THEN RAISE EXCEPTION 'Only a paused test can be resumed'; END IF;
    UPDATE public.sites_experiments SET status = 'running', updated_at = now() WHERE id = _id;
  ELSIF _action = 'end' THEN
    IF e.status NOT IN ('running','paused') THEN RAISE EXCEPTION 'Only a started test can be ended'; END IF;
    UPDATE public.sites_experiments SET status = 'completed', ended_at = now(), updated_at = now() WHERE id = _id;
  ELSIF _action = 'set_default' THEN
    IF v IS NULL OR v NOT IN ('a','b') THEN RAISE EXCEPTION 'Unknown version'; END IF;
    UPDATE public.sites_experiments SET default_variant = v, updated_at = now() WHERE id = _id;
  ELSIF _action = 'apply' THEN
    IF v IS NULL OR v NOT IN ('a','b') THEN RAISE EXCEPTION 'Unknown version'; END IF;
    UPDATE public.sites_experiments SET applied_variant = v, default_variant = v, status = 'completed',
      ended_at = coalesce(ended_at, now()), updated_at = now() WHERE id = _id;
  ELSIF _action = 'rollback' THEN
    UPDATE public.sites_experiments SET applied_variant = NULL, default_variant = 'a',
      status = CASE WHEN status = 'running' THEN 'paused' ELSE status END, updated_at = now() WHERE id = _id;
  ELSIF _action = 'new_run' THEN
    IF EXISTS (SELECT 1 FROM public.sites_experiments WHERE key = e.key AND status <> 'completed') THEN
      RAISE EXCEPTION 'Finish the current test first';
    END IF;
    INSERT INTO public.sites_experiments (key, run, name, default_variant, min_days, mde_relative)
    SELECT e.key, max(x.run) + 1, e.name, coalesce(e.applied_variant, e.default_variant), e.min_days, e.mde_relative
    FROM public.sites_experiments x WHERE x.key = e.key
    RETURNING id INTO target;
  ELSE
    RAISE EXCEPTION 'Unknown action';
  END IF;

  INSERT INTO public.sites_experiment_actions (experiment_id, action, detail, actor_id) VALUES (target, _action, coalesce(_payload, '{}'::jsonb), uid);
  RETURN target;
END $$;

REVOKE EXECUTE ON FUNCTION public.admin_sites_experiment_report(uuid, timestamptz, timestamptz, text, text, text, text, boolean) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.admin_sites_experiment_baseline() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.admin_sites_experiment_action(uuid, text, jsonb) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.sites_experiment_link(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_sites_experiment_report(uuid, timestamptz, timestamptz, text, text, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_sites_experiment_baseline() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_sites_experiment_action(uuid, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sites_experiment_link(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sites_experiment_config(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sites_experiment_assign(text, text, text, text, text, text, text, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sites_experiment_event(uuid, text, text, numeric, text) TO anon, authenticated;

INSERT INTO public.sites_experiments (key, run, name) VALUES ('sites_hero_mobile', 1, 'Sites phone hero: cinematic video vs. still');