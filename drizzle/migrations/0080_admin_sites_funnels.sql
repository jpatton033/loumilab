CREATE OR REPLACE FUNCTION public.admin_sites_funnels(_from timestamptz, _to timestamptz, _source text DEFAULT NULL, _device text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE browsing jsonb; sources jsonb;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;

  -- Anonymous visits that included the Sites page, and where those same visits went next.
  WITH landing AS (
    SELECT DISTINCT session_id FROM public.site_page_views
    WHERE path = '/sites' AND created_at >= _from AND created_at < _to
      AND (_source IS NULL OR referrer_source = _source) AND (_device IS NULL OR device = _device)
  ), seen AS (
    SELECT v.session_id, v.path FROM public.site_page_views v JOIN landing l USING (session_id)
    WHERE v.created_at >= _from AND v.created_at < _to + interval '1 day'
  )
  SELECT jsonb_build_object(
    'visitors', (SELECT count(*) FROM landing),
    'continued', count(DISTINCT session_id) FILTER (WHERE path <> '/sites'),
    'designs', count(DISTINCT session_id) FILTER (WHERE path = '/sites/themes' OR path LIKE '/sites/preview/%'),
    'creation', count(DISTINCT session_id) FILTER (WHERE path = '/sites/get-started'),
    'signup', count(DISTINCT session_id) FILTER (WHERE path IN ('/orders/sign-in', '/sign-in')),
    'pricing', count(DISTINCT session_id) FILTER (WHERE path = '/sites/pricing')
  ) INTO browsing FROM seen;

  SELECT COALESCE(jsonb_agg(s ORDER BY n DESC), '[]'::jsonb) INTO sources FROM (
    SELECT referrer_source AS s, count(DISTINCT session_id) AS n FROM public.site_page_views
    WHERE path = '/sites' AND created_at >= _from AND created_at < _to AND referrer_source IS NOT NULL
    GROUP BY 1 ORDER BY 2 DESC LIMIT 15
  ) t;

  RETURN jsonb_build_object(
    'browsing', browsing,
    'sources', sources,
    -- Real records. These are not tied to a traffic source.
    'records', jsonb_build_object(
      'accounts', (SELECT count(*) FROM public.merchants WHERE created_at >= _from AND created_at < _to),
      'sites_created', (SELECT count(*) FROM public.merchant_storefronts WHERE created_at >= _from AND created_at < _to),
      'sites_published', (SELECT count(*) FROM public.merchant_storefronts WHERE created_at >= _from AND created_at < _to AND status = 'published'),
      'trials_started', (SELECT count(*) FROM public.sites_trials WHERE started_at >= _from AND started_at < _to),
      'checkouts_started', (SELECT count(*) FROM public.merchant_subscriptions WHERE created_at >= _from AND created_at < _to),
      'checkouts_completed', (SELECT count(*) FROM public.merchant_subscriptions WHERE created_at >= _from AND created_at < _to AND status IN ('active', 'trialing', 'past_due', 'canceled') AND stripe_subscription_id IS NOT NULL),
      'first_payments', (SELECT count(*) FROM (SELECT merchant_id, min(paid_at) AS first_paid FROM public.sites_plan_payments WHERE livemode AND amount_cents > 0 GROUP BY 1) f WHERE first_paid >= _from AND first_paid < _to),
      'revenue_cents', (SELECT COALESCE(sum(amount_cents), 0) FROM public.sites_plan_payments WHERE livemode AND amount_cents > 0 AND paid_at >= _from AND paid_at < _to)
    ),
    -- Where things stand today, whatever the dates above.
    'now', jsonb_build_object(
      'free_accounts', (SELECT count(*) FROM public.merchants m WHERE NOT EXISTS (SELECT 1 FROM public.merchant_subscriptions s WHERE s.merchant_id = m.id AND s.status IN ('active', 'past_due')) AND NOT EXISTS (SELECT 1 FROM public.sites_trials t WHERE t.merchant_id = m.id AND t.status = 'active' AND t.ends_at > now())),
      'websites', (SELECT count(*) FROM public.merchant_storefronts),
      'published', (SELECT count(*) FROM public.merchant_storefronts WHERE status = 'published'),
      'active_trials', (SELECT count(*) FROM public.sites_trials WHERE status = 'active' AND ends_at > now()),
      'paying', (SELECT count(*) FROM public.merchant_subscriptions s WHERE s.status = 'active' AND s.livemode AND EXISTS (SELECT 1 FROM public.sites_plan_payments p WHERE p.merchant_id = s.merchant_id AND p.livemode AND p.amount_cents > 0))
    )
  );
END $function$;

REVOKE ALL ON FUNCTION public.admin_sites_funnels(timestamptz, timestamptz, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_sites_funnels(timestamptz, timestamptz, text, text) TO authenticated, service_role;