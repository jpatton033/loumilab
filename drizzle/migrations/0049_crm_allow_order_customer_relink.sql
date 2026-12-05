CREATE OR REPLACE FUNCTION public.guard_merchant_order_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR public.is_staff(auth.uid()) THEN RETURN NEW; END IF;
  IF NEW.customer_id IS DISTINCT FROM OLD.customer_id AND NEW.customer_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.merchant_customers c WHERE c.id = NEW.customer_id AND c.merchant_id = NEW.merchant_id) THEN
    RAISE EXCEPTION 'Customer belongs to another business';
  END IF;
  IF (to_jsonb(NEW) - 'status' - 'updated_at' - 'customer_id') IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'updated_at' - 'customer_id') THEN
    RAISE EXCEPTION 'Only the order status can be changed';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status IN ('pending','paid','failed','refunded') THEN
      RAISE EXCEPTION 'This status is set automatically by payments';
    END IF;
    IF OLD.paid_at IS NULL AND NEW.status <> 'cancelled' THEN
      RAISE EXCEPTION 'Unpaid orders can only be cancelled';
    END IF;
  END IF;
  RETURN NEW;
END $function$;