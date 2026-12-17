-- 1. Invoices: payment state can only come from a verified payment (service role) or staff.
CREATE OR REPLACE FUNCTION public.guard_merchant_invoice_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR public.is_staff(auth.uid()) THEN RETURN NEW; END IF;
  IF NEW.paid_at IS DISTINCT FROM OLD.paid_at
     OR NEW.stripe_payment_intent_id IS DISTINCT FROM OLD.stripe_payment_intent_id
     OR NEW.stripe_checkout_session_id IS DISTINCT FROM OLD.stripe_checkout_session_id
     OR NEW.platform_fee_cents IS DISTINCT FROM OLD.platform_fee_cents
     OR NEW.platform_fee_bps IS DISTINCT FROM OLD.platform_fee_bps
     OR NEW.fee_schedule_id IS DISTINCT FROM OLD.fee_schedule_id
     OR NEW.fee_volume_start_cents IS DISTINCT FROM OLD.fee_volume_start_cents
     OR NEW.fee_breakdown IS DISTINCT FROM OLD.fee_breakdown
     OR NEW.fee_refunded_cents IS DISTINCT FROM OLD.fee_refunded_cents
     OR NEW.merchant_id IS DISTINCT FROM OLD.merchant_id
     OR NEW.public_token IS DISTINCT FROM OLD.public_token THEN
    RAISE EXCEPTION 'Payment details on an invoice can only be set by a confirmed payment';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND (NEW.status::text = 'paid' OR OLD.status::text = 'paid') THEN
    RAISE EXCEPTION 'An invoice is marked paid only when its payment is confirmed';
  END IF;
  IF OLD.status::text = 'paid' AND (NEW.amount_cents IS DISTINCT FROM OLD.amount_cents OR NEW.kind IS DISTINCT FROM OLD.kind) THEN
    RAISE EXCEPTION 'A paid invoice cannot be changed';
  END IF;
  RETURN NEW;
END $function$;

REVOKE EXECUTE ON FUNCTION public.guard_merchant_invoice_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_merchant_invoice_update ON public.merchant_invoices;
CREATE TRIGGER guard_merchant_invoice_update BEFORE UPDATE ON public.merchant_invoices
  FOR EACH ROW EXECUTE FUNCTION public.guard_merchant_invoice_update();

-- 2. Local claims: staff cannot approve their own claim.
CREATE OR REPLACE FUNCTION public.decide_local_claim(_claim_id uuid, _approve boolean, _notes text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE cl public.local_claims; p public.merchant_local_profiles; mid uuid;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO cl FROM public.local_claims WHERE id = _claim_id FOR UPDATE;
  IF cl.id IS NULL OR cl.status <> 'pending' THEN RAISE EXCEPTION 'Claim is not pending'; END IF;
  IF NOT _approve THEN
    UPDATE public.local_claims SET status='rejected', decided_by=auth.uid(), decided_at=now(), decision_notes=_notes WHERE id=_claim_id;
    INSERT INTO public.audit_logs (action, actor_id, target_id, reason) VALUES ('local.claim_rejected', auth.uid(), cl.profile_id, _notes);
    RETURN;
  END IF;
  -- Approval needs an independent reviewer.
  IF cl.user_id = auth.uid() THEN RAISE EXCEPTION 'You cannot approve your own claim. Ask another staff member to review it.'; END IF;
  SELECT * INTO p FROM public.merchant_local_profiles WHERE id = cl.profile_id FOR UPDATE;
  IF p.merchant_id IS NOT NULL OR p.ownership_status = 'claimed' THEN RAISE EXCEPTION 'This listing already has an owner'; END IF;
  SELECT id INTO mid FROM public.merchants WHERE owner_id = cl.user_id ORDER BY created_at LIMIT 1;
  IF mid IS NOT NULL AND EXISTS (SELECT 1 FROM public.merchant_local_profiles WHERE merchant_id = mid) THEN
    RAISE EXCEPTION 'This person already manages a Local listing'; END IF;
  IF mid IS NULL THEN
    INSERT INTO public.merchants (owner_id, business_name, contact_email, plan_slug, accepting_orders)
      VALUES (cl.user_id, coalesce(p.display_name,'My business'), coalesce(cl.user_email, p.public_email, ''), 'launch', false) RETURNING id INTO mid;
  END IF;
  UPDATE public.merchant_local_profiles SET merchant_id = mid, ownership_status = 'claimed' WHERE id = p.id;
  UPDATE public.local_claims SET status='approved', decided_by=auth.uid(), decided_at=now(), decision_notes=_notes WHERE id=_claim_id;
  UPDATE public.local_claims SET status='rejected', decided_by=auth.uid(), decided_at=now(), decision_notes='Another claim was approved'
    WHERE profile_id = p.id AND status = 'pending' AND id <> _claim_id;
  INSERT INTO public.audit_logs (action, actor_id, target_id, new_value, reason)
    VALUES ('local.claim_approved', auth.uid(), p.id, jsonb_build_object('owner', cl.user_id, 'merchant', mid), _notes);
END $function$;

-- 3. Document storage: uploads need the Documents add-on, matching the rule on merchant_documents.
DROP POLICY IF EXISTS "Owners upload document files" ON storage.objects;
CREATE POLICY "Owners upload document files" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'merchant-documents'
  AND EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.owner_id = (SELECT auth.uid())
      AND m.id::text = (storage.foldername(name))[1]
      AND public.sites_module_entitled(m.id, 'documents')
  )
);