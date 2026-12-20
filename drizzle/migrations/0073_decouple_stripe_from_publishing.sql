ALTER TABLE public.merchant_storefronts
  ADD COLUMN IF NOT EXISTS inquiry_cta text NOT NULL DEFAULT 'contact';
ALTER TABLE public.merchant_storefronts
  ADD CONSTRAINT merchant_storefronts_inquiry_cta_check CHECK (inquiry_cta IN ('contact','quote','inquire'));

-- Publishing no longer depends on Stripe. Items are required only when the site sells.
CREATE OR REPLACE FUNCTION public.storefront_can_publish(_storefront_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.merchant_storefronts s
    WHERE s.id = _storefront_id
      AND coalesce(btrim(s.description), '') <> ''
      AND (
        NOT EXISTS (SELECT 1 FROM public.merchant_modules mm
                     WHERE mm.merchant_id = s.merchant_id
                       AND mm.module_key IN ('commerce','food') AND mm.enabled)
        OR EXISTS (SELECT 1 FROM public.merchant_products p
                    WHERE p.storefront_id = s.id AND p.is_active)
        OR EXISTS (SELECT 1 FROM public.merchant_services v
                    WHERE v.merchant_id = s.merchant_id AND v.is_active)
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.enforce_storefront_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Legacy writes that only flip is_published still resolve to a status.
  IF TG_OP = 'UPDATE'
     AND NEW.is_published IS DISTINCT FROM OLD.is_published
     AND NEW.status = OLD.status THEN
    NEW.status := CASE WHEN NEW.is_published THEN 'published'::public.storefront_status
                       ELSE 'ready'::public.storefront_status END;
  END IF;

  IF NEW.status = 'published'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published'::public.storefront_status) THEN
    IF NOT public.storefront_can_publish(NEW.id) THEN
      RAISE EXCEPTION 'This site is not ready to publish yet. Add a description first, and at least one item or service if you sell online.'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  NEW.is_published := (NEW.status = 'published');
  RETURN NEW;
END;
$function$;

-- A Stripe change only switches online payments on or off. The site stays as the merchant left it.
CREATE OR REPLACE FUNCTION public.sync_accepting_orders_on_payout_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.payout_status <> 'payout_enabled' THEN
    UPDATE public.merchants
      SET accepting_orders = false
      WHERE id = NEW.merchant_id AND accepting_orders = true;
  ELSE
    UPDATE public.merchants
      SET accepting_orders = true
      WHERE id = NEW.merchant_id AND accepting_orders = false;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_public_store_context(_storefront_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'accepting_orders', m.accepting_orders,
    'industry_slug', m.industry_slug,
    'inquiry_cta', s.inquiry_cta
  )
  from public.merchant_storefronts s
  join public.merchants m on m.id = s.merchant_id
  where s.id = _storefront_id
    and (s.is_published or s.status in ('published', 'paused'))
$function$;