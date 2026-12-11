UPDATE public.orders_plans SET annual_price_cents = 14400, annual_billing_active = true WHERE slug = 'starter';
UPDATE public.orders_plans SET annual_price_cents = 27840, annual_billing_active = true WHERE slug = 'business';

CREATE TABLE public.sites_trials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL UNIQUE REFERENCES public.merchants(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL UNIQUE,
  plan_slug text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active',
  ended_at timestamptz,
  extended_by uuid,
  extension_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sites_trials_plan_chk CHECK (plan_slug IN ('starter','business')),
  CONSTRAINT sites_trials_status_chk CHECK (status IN ('active','cancelled','expired','converted'))
);
ALTER TABLE public.sites_trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read trials" ON public.sites_trials FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));

CREATE OR REPLACE FUNCTION public.sites_expire_trials() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer := 0; r record;
BEGIN
  FOR r IN SELECT * FROM public.sites_trials WHERE status = 'active' AND ends_at <= now() FOR UPDATE LOOP
    IF EXISTS (SELECT 1 FROM public.merchant_subscriptions s WHERE s.merchant_id = r.merchant_id
               AND s.status IN ('active','trialing','past_due')) THEN
      UPDATE public.sites_trials SET status = 'converted', ended_at = now() WHERE id = r.id;
    ELSE
      UPDATE public.sites_trials SET status = 'expired', ended_at = now() WHERE id = r.id;
      UPDATE public.merchants SET plan_slug = 'launch' WHERE id = r.merchant_id AND plan_slug = r.plan_slug;
    END IF;
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_expire_trials() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sites_extend_trial(_trial uuid, _days integer, _reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _days < 1 OR _days > 14 OR coalesce(length(trim(_reason)),0) < 3 THEN RAISE EXCEPTION 'Give 1-14 days and a reason'; END IF;
  UPDATE public.sites_trials SET ends_at = ends_at + make_interval(days => _days), extended_by = auth.uid(),
    extension_reason = _reason WHERE id = _trial AND status = 'active';
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, new_value)
    SELECT auth.uid(), 'sites_trial_extended', 'sites_trial', _trial, jsonb_build_object('days', _days, 'reason', _reason)
    WHERE EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='audit_logs' AND column_name='entity_id');
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_extend_trial(uuid, integer, text) FROM public, anon;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('sites-expire-trials', '34 * * * *', 'select public.sites_expire_trials()');
  END IF;
END $$;