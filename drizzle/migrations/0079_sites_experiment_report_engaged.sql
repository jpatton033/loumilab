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
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.sites_experiment_events e WHERE e.experiment_id = a.experiment_id AND e.visitor_id = a.visitor_id
        AND e.event IN ('cta_clicked','designs_viewed','pricing_viewed','builder_started','signup_started','plan_selected','trial_started','checkout_started'))) AS engaged,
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