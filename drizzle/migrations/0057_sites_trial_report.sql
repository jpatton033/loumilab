CREATE OR REPLACE FUNCTION public.sites_trial_report() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT jsonb_build_object(
    'plus_trials', (SELECT count(*) FROM sites_trials WHERE plan_slug = 'starter'),
    'pro_trials', (SELECT count(*) FROM sites_trials WHERE plan_slug = 'business'),
    'active_trials', (SELECT count(*) FROM sites_trials WHERE status = 'active' AND ends_at > now()),
    'converted', (SELECT count(*) FROM sites_trials WHERE status = 'converted'),
    'returned_to_free', (SELECT count(*) FROM sites_trials WHERE status IN ('expired','cancelled')),
    'monthly_subs', (SELECT count(*) FROM merchant_subscriptions WHERE status IN ('active','past_due') AND interval = 'month'),
    'annual_subs', (SELECT count(*) FROM merchant_subscriptions WHERE status IN ('active','past_due') AND interval = 'year'),
    'mrr_cents', (SELECT coalesce(sum(CASE WHEN s.interval = 'year' THEN round(p.annual_price_cents / 12.0) ELSE p.monthly_price_cents END), 0)
                  FROM merchant_subscriptions s JOIN orders_plans p ON p.slug = s.plan_slug
                  WHERE s.status IN ('active','past_due'))
  ) INTO r;
  RETURN r || jsonb_build_object('arr_cents', (r->>'mrr_cents')::bigint * 12);
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_trial_report() FROM public, anon;