-- 1. Domain search limits: full administrators only.
DROP POLICY IF EXISTS "staff update domain settings" ON public.domain_settings;
CREATE POLICY "Super admins update domain settings" ON public.domain_settings FOR UPDATE TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid())
    AND searches_per_hour BETWEEN 1 AND 500 AND checks_per_hour BETWEEN 1 AND 500);

-- 2. The Dot. delivery record is written only by the sending service.
CREATE OR REPLACE FUNCTION public.guard_dot_issue_delivery() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.emailed_at := NULL; NEW.emailed_count := 0;
    ELSE
      NEW.emailed_at := OLD.emailed_at; NEW.emailed_count := OLD.emailed_count;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_dot_issue_delivery ON public.dot_issues;
CREATE TRIGGER guard_dot_issue_delivery BEFORE INSERT OR UPDATE ON public.dot_issues
  FOR EACH ROW EXECUTE FUNCTION public.guard_dot_issue_delivery();

-- 3. Staff roles: full administrators only, never for yourself.
DROP POLICY IF EXISTS "Super admins manage admin roles" ON public.admin_roles;
CREATE POLICY "Super admins manage admin roles" ON public.admin_roles FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()) AND user_id <> auth.uid());

-- 4. Creation date and author are recorded by the database, not the writer.
CREATE OR REPLACE FUNCTION public.pin_created_at() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.pin_created_by() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN NEW.created_by := auth.uid(); ELSE NEW.created_by := OLD.created_by; END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS pin_created_at ON public.dot_issue_templates;
CREATE TRIGGER pin_created_at BEFORE INSERT OR UPDATE ON public.dot_issue_templates
  FOR EACH ROW EXECUTE FUNCTION public.pin_created_at();
DROP TRIGGER IF EXISTS pin_created_by ON public.admin_email_templates;
CREATE TRIGGER pin_created_by BEFORE INSERT OR UPDATE ON public.admin_email_templates
  FOR EACH ROW EXECUTE FUNCTION public.pin_created_by();
DROP TRIGGER IF EXISTS pin_created_by ON public.orders_promotions;
CREATE TRIGGER pin_created_by BEFORE INSERT OR UPDATE ON public.orders_promotions
  FOR EACH ROW EXECUTE FUNCTION public.pin_created_by();

-- 5. Paid plans: billing, or a finance administrator acting on someone else's business.
CREATE OR REPLACE FUNCTION public.guard_merchant_plan_slug() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role'
     OR (auth.uid() IS NOT NULL AND public.is_finance_admin(auth.uid()) AND NEW.owner_id IS DISTINCT FROM auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.plan_slug IS NOT DISTINCT FROM OLD.plan_slug THEN
    RETURN NEW;
  END IF;
  IF NEW.plan_slug = 'launch' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND EXISTS (
    SELECT 1 FROM public.merchant_subscriptions s
    WHERE s.merchant_id = NEW.id AND s.plan_slug = NEW.plan_slug
      AND s.status IN ('active','trialing','past_due')
  ) THEN
    RETURN NEW;
  END IF;
  -- Paid tiers are only granted by billing (service role) or a finance administrator for another owner's business.
  NEW.plan_slug := CASE WHEN TG_OP = 'UPDATE' THEN OLD.plan_slug ELSE 'launch' END;
  RETURN NEW;
END;
$$;

-- 6. Fee campaigns: finance administrators write, staff read, never for the author's own business.
DROP POLICY IF EXISTS "Staff manage promotions" ON public.orders_promotions;
CREATE POLICY "Staff read promotions" ON public.orders_promotions FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));
CREATE POLICY "Finance admins create promotions" ON public.orders_promotions FOR INSERT TO authenticated
  WITH CHECK (public.is_finance_admin(auth.uid()));
CREATE POLICY "Finance admins update promotions" ON public.orders_promotions FOR UPDATE TO authenticated
  USING (public.is_finance_admin(auth.uid())) WITH CHECK (public.is_finance_admin(auth.uid()));
CREATE POLICY "Finance admins delete promotions" ON public.orders_promotions FOR DELETE TO authenticated
  USING (public.is_finance_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.promo_qualify(_merchant_id uuid, _event text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  mp public.merchant_promotions;
  p public.orders_promotions;
  m public.merchants;
  plan_bps integer;
BEGIN
  SELECT * INTO mp FROM public.merchant_promotions WHERE merchant_id = _merchant_id;
  IF FOUND THEN
    IF mp.status = 'qualified' AND mp.start_trigger = _event THEN
      UPDATE public.merchant_promotions
         SET status = 'active', activated_at = now(), expires_at = now() + make_interval(days => mp.duration_days)
       WHERE id = mp.id;
    END IF;
    RETURN;
  END IF;

  SELECT * INTO m FROM public.merchants WHERE id = _merchant_id;
  IF NOT FOUND THEN RETURN; END IF;

  SELECT * INTO p FROM public.orders_promotions op
   WHERE op.status = 'active' AND now() >= op.starts_at AND now() <= op.signup_deadline
     -- A campaign never applies to a business owned by the person who created it.
     AND op.created_by IS DISTINCT FROM m.owner_id
     AND (
       (op.eligibility = 'new' AND m.created_at >= op.starts_at)
       OR (op.eligibility = 'existing' AND m.created_at < op.starts_at)
       OR (op.eligibility = 'selected' AND _merchant_id = ANY(op.selected_merchant_ids))
     )
   ORDER BY op.fee_bps ASC, op.created_at ASC LIMIT 1;
  IF NOT FOUND THEN RETURN; END IF;

  SELECT platform_fee_bps INTO plan_bps FROM public.orders_plans WHERE slug = m.plan_slug;
  plan_bps := LEAST(GREATEST(COALESCE(plan_bps, 500), 0), 1000);

  INSERT INTO public.merchant_promotions
    (merchant_id, promotion_id, status, duration_days, start_trigger, promo_fee_bps, normal_fee_bps, activated_at, expires_at)
  VALUES (
    _merchant_id, p.id,
    CASE WHEN p.start_trigger = _event THEN 'active' ELSE 'qualified' END,
    p.duration_days, p.start_trigger, LEAST(p.fee_bps, plan_bps), plan_bps,
    CASE WHEN p.start_trigger = _event THEN now() END,
    CASE WHEN p.start_trigger = _event THEN now() + make_interval(days => p.duration_days) END
  ) ON CONFLICT (merchant_id) DO NOTHING;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'promo_qualify failed: %', SQLERRM;
END $$;

-- 7. An opt-out can only be lifted by the subscriber signing up again.
CREATE OR REPLACE FUNCTION public.guard_marketing_subscriber_identity() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.email IS DISTINCT FROM OLD.email OR NEW.merchant_id IS DISTINCT FROM OLD.merchant_id OR NEW.consent_at IS DISTINCT FROM OLD.consent_at THEN
      RAISE EXCEPTION 'Subscriber addresses can only be changed by the subscriber signing up again.' USING ERRCODE = '42501';
    END IF;
    IF OLD.unsubscribed_at IS NOT NULL AND NEW.unsubscribed_at IS DISTINCT FROM OLD.unsubscribed_at THEN
      RAISE EXCEPTION 'An opt-out can only be lifted by the subscriber signing up again.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- 8. Provider prices: the "last checked" date is always the day of the change.
CREATE OR REPLACE FUNCTION public.pin_provider_price_checked_on() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' OR NEW.checked_on IS DISTINCT FROM OLD.checked_on THEN
      NEW.checked_on := current_date;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS pin_provider_price_checked_on ON public.email_provider_prices;
CREATE TRIGGER pin_provider_price_checked_on BEFORE INSERT OR UPDATE ON public.email_provider_prices
  FOR EACH ROW EXECUTE FUNCTION public.pin_provider_price_checked_on();

REVOKE EXECUTE ON FUNCTION public.guard_dot_issue_delivery() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.pin_created_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.pin_created_by() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.pin_provider_price_checked_on() FROM PUBLIC, anon, authenticated;