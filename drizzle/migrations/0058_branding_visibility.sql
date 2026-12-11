CREATE OR REPLACE FUNCTION public.merchant_hides_branding(_merchant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT (p.entitlements ->> 'branding.remove_loumilab')::boolean
    FROM public.merchants m JOIN public.orders_plans p ON p.slug = m.plan_slug AND p.is_active = true
    WHERE m.id = _merchant_id), false)
$$;
REVOKE ALL ON FUNCTION public.merchant_hides_branding(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.merchant_hides_branding(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.order_hides_branding(_token uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT public.merchant_hides_branding(o.merchant_id) FROM public.orders o WHERE o.public_token = _token), false)
$$;
REVOKE ALL ON FUNCTION public.order_hides_branding(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.order_hides_branding(uuid) TO anon, authenticated, service_role;