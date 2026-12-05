ALTER TABLE public.merchant_customers
  ADD COLUMN IF NOT EXISTS email_norm text,
  ADD COLUMN IF NOT EXISTS phone_norm text,
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS merged_into uuid REFERENCES public.merchant_customers(id),
  ADD COLUMN IF NOT EXISTS last_activity_at timestamptz,
  ADD COLUMN IF NOT EXISTS total_spent_cents integer NOT NULL DEFAULT 0;

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES public.merchant_customers(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS orders_customer_id_idx ON public.orders (customer_id);
CREATE INDEX IF NOT EXISTS merchant_jobs_customer_id_idx ON public.merchant_jobs (customer_id);
CREATE INDEX IF NOT EXISTS merchant_customers_merchant_idx ON public.merchant_customers (merchant_id, last_activity_at DESC);
CREATE INDEX IF NOT EXISTS merchant_customers_merged_into_idx ON public.merchant_customers (merged_into);

CREATE OR REPLACE FUNCTION public.crm_norm_email(_e text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT nullif(lower(trim(coalesce(_e,''))), '') $$;
CREATE OR REPLACE FUNCTION public.crm_norm_phone(_p text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN length(d) >= 7 THEN right(d, 10) END FROM (SELECT regexp_replace(coalesce(_p,''), '\D', '', 'g') d) x $$;

CREATE OR REPLACE FUNCTION public.crm_customer_normalize() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.email_norm := public.crm_norm_email(NEW.email);
  NEW.phone_norm := public.crm_norm_phone(NEW.phone);
  NEW.tags := coalesce((SELECT array_agg(DISTINCT t ORDER BY t) FROM unnest(NEW.tags) u(t0), LATERAL (SELECT left(lower(trim(t0)),40) t) z WHERE t <> ''), '{}');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS crm_customer_normalize ON public.merchant_customers;
CREATE TRIGGER crm_customer_normalize BEFORE INSERT OR UPDATE ON public.merchant_customers
  FOR EACH ROW EXECUTE FUNCTION public.crm_customer_normalize();
UPDATE public.merchant_customers SET email = email;

CREATE UNIQUE INDEX IF NOT EXISTS merchant_customers_email_uniq ON public.merchant_customers (merchant_id, email_norm)
  WHERE email_norm IS NOT NULL AND archived_at IS NULL AND merged_into IS NULL;
CREATE INDEX IF NOT EXISTS merchant_customers_phone_idx ON public.merchant_customers (merchant_id, phone_norm) WHERE phone_norm IS NOT NULL;

-- Notes
CREATE TABLE public.merchant_customer_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.merchant_customers(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  author_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.merchant_customer_notes TO authenticated;
GRANT ALL ON public.merchant_customer_notes TO service_role;
ALTER TABLE public.merchant_customer_notes ENABLE ROW LEVEL SECURITY;
CREATE INDEX merchant_customer_notes_customer_idx ON public.merchant_customer_notes (customer_id, created_at DESC);
CREATE INDEX merchant_customer_notes_merchant_idx ON public.merchant_customer_notes (merchant_id);
CREATE POLICY "Owners read notes" ON public.merchant_customer_notes FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners add notes" ON public.merchant_customer_notes FOR INSERT TO authenticated
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid()))
    AND author_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.merchant_customers c WHERE c.id = customer_id AND c.merchant_id = merchant_customer_notes.merchant_id));
CREATE POLICY "Owners delete notes" ON public.merchant_customer_notes FOR DELETE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

-- Merge log (append-only, written by RPC)
CREATE TABLE public.merchant_customer_merges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  kept_id uuid NOT NULL REFERENCES public.merchant_customers(id) ON DELETE CASCADE,
  merged_id uuid NOT NULL REFERENCES public.merchant_customers(id) ON DELETE CASCADE,
  merged_snapshot jsonb NOT NULL,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.merchant_customer_merges TO authenticated;
GRANT ALL ON public.merchant_customer_merges TO service_role;
ALTER TABLE public.merchant_customer_merges ENABLE ROW LEVEL SECURITY;
CREATE INDEX merchant_customer_merges_merchant_idx ON public.merchant_customer_merges (merchant_id, created_at DESC);
CREATE INDEX merchant_customer_merges_kept_idx ON public.merchant_customer_merges (kept_id);
CREATE INDEX merchant_customer_merges_merged_idx ON public.merchant_customer_merges (merged_id);
CREATE POLICY "Owners read merges" ON public.merchant_customer_merges FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

-- Stats
CREATE OR REPLACE FUNCTION public.crm_refresh_stats(_c uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.merchant_customers c SET
    total_spent_cents =
      coalesce((SELECT sum(o.total_cents) FROM public.orders o WHERE o.customer_id = _c AND o.status IN ('paid','preparing','ready','out_for_delivery','completed')),0)
      + coalesce((SELECT sum(i.amount_cents) FROM public.merchant_invoices i JOIN public.merchant_jobs j ON j.id = i.job_id WHERE j.customer_id = _c AND i.status = 'paid'),0),
    last_activity_at = greatest(
      (SELECT max(o.created_at) FROM public.orders o WHERE o.customer_id = _c),
      (SELECT max(j.updated_at) FROM public.merchant_jobs j WHERE j.customer_id = _c))
  WHERE c.id = _c $$;
REVOKE EXECUTE ON FUNCTION public.crm_refresh_stats(uuid) FROM public, anon, authenticated;

-- Find or create
CREATE OR REPLACE FUNCTION public.crm_upsert_customer(_merchant uuid, _name text, _email text, _phone text, _address text, _source text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e text := public.crm_norm_email(_email); p text := public.crm_norm_phone(_phone); cid uuid;
BEGIN
  IF e IS NULL AND p IS NULL THEN RETURN NULL; END IF;
  IF e IS NOT NULL THEN
    SELECT id INTO cid FROM public.merchant_customers WHERE merchant_id = _merchant AND email_norm = e AND archived_at IS NULL AND merged_into IS NULL LIMIT 1;
  ELSE
    SELECT id INTO cid FROM public.merchant_customers WHERE merchant_id = _merchant AND phone_norm = p AND archived_at IS NULL AND merged_into IS NULL ORDER BY created_at LIMIT 1;
  END IF;
  IF cid IS NULL THEN
    INSERT INTO public.merchant_customers (merchant_id, name, email, phone, address, source)
    VALUES (_merchant, coalesce(nullif(trim(_name),''), split_part(coalesce(_email,''),'@',1), 'Customer'), nullif(trim(_email),''), nullif(trim(_phone),''), nullif(trim(_address),''), _source)
    RETURNING id INTO cid;
  ELSE
    UPDATE public.merchant_customers SET
      phone = coalesce(phone, nullif(trim(_phone),'')),
      email = coalesce(email, nullif(trim(_email),'')),
      address = coalesce(address, nullif(trim(_address),''))
    WHERE id = cid;
  END IF;
  RETURN cid;
END $$;
REVOKE EXECUTE ON FUNCTION public.crm_upsert_customer(uuid,text,text,text,text,text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.crm_link_order() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.customer_id IS NULL THEN
    NEW.customer_id := public.crm_upsert_customer(NEW.merchant_id, NEW.customer_name, NEW.customer_email, NEW.customer_phone, NEW.delivery_address, 'order');
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.crm_link_job() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.customer_id IS NULL THEN
    NEW.customer_id := public.crm_upsert_customer(NEW.merchant_id, NEW.customer_name, NEW.customer_email, NEW.customer_phone, NEW.service_address, 'job');
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.crm_after_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.customer_id IS NOT NULL THEN PERFORM public.crm_refresh_stats(NEW.customer_id); END IF;
  IF TG_OP = 'UPDATE' AND OLD.customer_id IS DISTINCT FROM NEW.customer_id AND OLD.customer_id IS NOT NULL THEN PERFORM public.crm_refresh_stats(OLD.customer_id); END IF;
  RETURN NULL;
END $$;
CREATE OR REPLACE FUNCTION public.crm_after_invoice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  SELECT customer_id INTO cid FROM public.merchant_jobs WHERE id = NEW.job_id;
  IF cid IS NOT NULL THEN PERFORM public.crm_refresh_stats(cid); END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.crm_link_order(), public.crm_link_job(), public.crm_after_activity(), public.crm_after_invoice() FROM public, anon, authenticated;

CREATE TRIGGER crm_link_order BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.crm_link_order();
CREATE TRIGGER crm_link_job BEFORE INSERT ON public.merchant_jobs FOR EACH ROW EXECUTE FUNCTION public.crm_link_job();
CREATE TRIGGER crm_order_stats AFTER INSERT OR UPDATE OF status, total_cents, customer_id ON public.orders FOR EACH ROW EXECUTE FUNCTION public.crm_after_activity();
CREATE TRIGGER crm_job_stats AFTER INSERT OR UPDATE ON public.merchant_jobs FOR EACH ROW EXECUTE FUNCTION public.crm_after_activity();
CREATE TRIGGER crm_invoice_stats AFTER INSERT OR UPDATE OF status ON public.merchant_invoices FOR EACH ROW EXECUTE FUNCTION public.crm_after_invoice();

-- Backfill past orders and jobs
UPDATE public.orders o SET customer_id = public.crm_upsert_customer(o.merchant_id, o.customer_name, o.customer_email, o.customer_phone, o.delivery_address, 'order') WHERE o.customer_id IS NULL;
UPDATE public.merchant_jobs j SET customer_id = public.crm_upsert_customer(j.merchant_id, j.customer_name, j.customer_email, j.customer_phone, j.service_address, 'job') WHERE j.customer_id IS NULL;

-- Timeline
CREATE OR REPLACE FUNCTION public.crm_customer_timeline(_customer uuid)
RETURNS TABLE (kind text, ref_id uuid, label text, status text, amount_cents integer, occurred_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE m uuid;
BEGIN
  SELECT c.merchant_id INTO m FROM public.merchant_customers c JOIN public.merchants mm ON mm.id = c.merchant_id WHERE c.id = _customer AND mm.owner_id = auth.uid();
  IF m IS NULL THEN RAISE EXCEPTION 'Not authorised'; END IF;
  RETURN QUERY
    SELECT 'order'::text, o.id, coalesce(o.reference, 'Order'), o.status::text, o.total_cents, o.created_at FROM public.orders o WHERE o.customer_id = _customer AND o.merchant_id = m
    UNION ALL
    SELECT 'job', j.id, coalesce(j.title, j.reference, 'Job'), j.status::text, j.total_cents, j.created_at FROM public.merchant_jobs j WHERE j.customer_id = _customer AND j.merchant_id = m
    UNION ALL
    SELECT 'estimate', q.id, coalesce(q.title, 'Estimate'), q.status::text, q.subtotal_cents, coalesce(q.sent_at, q.created_at) FROM public.merchant_quotes q JOIN public.merchant_jobs j ON j.id = q.job_id WHERE j.customer_id = _customer AND q.merchant_id = m
    UNION ALL
    SELECT 'invoice', i.id, initcap(coalesce(i.kind,'invoice')), i.status::text, i.amount_cents, coalesce(i.paid_at, i.created_at) FROM public.merchant_invoices i JOIN public.merchant_jobs j ON j.id = i.job_id WHERE j.customer_id = _customer AND i.merchant_id = m
    UNION ALL
    SELECT 'message', oc.id, 'Order messages', count(om.id)::text, NULL::integer, max(om.created_at)
      FROM public.order_conversations oc JOIN public.orders o ON o.id = oc.order_id JOIN public.order_messages om ON om.conversation_id = oc.id
      WHERE o.customer_id = _customer AND oc.merchant_id = m AND om.sender <> 'system' GROUP BY oc.id
    ORDER BY 6 DESC;
END $$;
REVOKE EXECUTE ON FUNCTION public.crm_customer_timeline(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crm_customer_timeline(uuid) TO authenticated;

-- Import
CREATE OR REPLACE FUNCTION public.crm_import_customers(_merchant uuid, _rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; cid uuid; ins int := 0; upd int := 0; skip int := 0; before_count int; nm text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND owner_id = auth.uid()) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF jsonb_typeof(_rows) <> 'array' OR jsonb_array_length(_rows) > 2000 THEN RAISE EXCEPTION 'Import up to 2,000 rows at a time'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(_rows) LOOP
    nm := left(nullif(trim(r->>'name'),''), 200);
    IF nm IS NULL OR (public.crm_norm_email(r->>'email') IS NULL AND public.crm_norm_phone(r->>'phone') IS NULL AND nullif(trim(r->>'address'),'') IS NULL) THEN
      IF nm IS NULL THEN skip := skip + 1; CONTINUE; END IF;
    END IF;
    SELECT count(*) INTO before_count FROM public.merchant_customers WHERE merchant_id = _merchant;
    cid := public.crm_upsert_customer(_merchant, nm, left(r->>'email',320), left(r->>'phone',40), left(r->>'address',500), 'import');
    IF cid IS NULL THEN
      INSERT INTO public.merchant_customers (merchant_id, name, address, source) VALUES (_merchant, nm, nullif(trim(left(r->>'address',500)),''), 'import') RETURNING id INTO cid;
    END IF;
    IF (SELECT count(*) FROM public.merchant_customers WHERE merchant_id = _merchant) > before_count THEN ins := ins + 1; ELSE upd := upd + 1; END IF;
    IF jsonb_typeof(r->'tags') = 'array' THEN
      UPDATE public.merchant_customers SET tags = tags || ARRAY(SELECT jsonb_array_elements_text(r->'tags') LIMIT 20) WHERE id = cid;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('added', ins, 'updated', upd, 'skipped', skip);
END $$;
REVOKE EXECUTE ON FUNCTION public.crm_import_customers(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crm_import_customers(uuid, jsonb) TO authenticated;

-- Duplicates
CREATE OR REPLACE FUNCTION public.crm_duplicate_candidates(_merchant uuid)
RETURNS TABLE (a_id uuid, b_id uuid, reason text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.merchants WHERE id = _merchant AND owner_id = auth.uid()) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  RETURN QUERY
  SELECT a.id, b.id, CASE WHEN a.phone_norm = b.phone_norm THEN 'Same phone' ELSE 'Same name' END
  FROM public.merchant_customers a JOIN public.merchant_customers b
    ON a.merchant_id = b.merchant_id AND a.id < b.id
   AND (a.phone_norm = b.phone_norm OR (lower(trim(a.name)) = lower(trim(b.name)) AND (a.email_norm IS NULL OR b.email_norm IS NULL)))
  WHERE a.merchant_id = _merchant AND a.archived_at IS NULL AND b.archived_at IS NULL AND a.merged_into IS NULL AND b.merged_into IS NULL
  LIMIT 100;
END $$;
REVOKE EXECUTE ON FUNCTION public.crm_duplicate_candidates(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crm_duplicate_candidates(uuid) TO authenticated;

-- Merge
CREATE OR REPLACE FUNCTION public.crm_merge_customers(_keep uuid, _merge uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k public.merchant_customers; d public.merchant_customers;
BEGIN
  IF _keep = _merge THEN RAISE EXCEPTION 'Pick two different customers'; END IF;
  SELECT * INTO k FROM public.merchant_customers WHERE id = _keep FOR UPDATE;
  SELECT * INTO d FROM public.merchant_customers WHERE id = _merge FOR UPDATE;
  IF k.id IS NULL OR d.id IS NULL OR k.merchant_id <> d.merchant_id
     OR NOT EXISTS (SELECT 1 FROM public.merchants WHERE id = k.merchant_id AND owner_id = auth.uid()) THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF k.merged_into IS NOT NULL OR d.merged_into IS NOT NULL THEN RAISE EXCEPTION 'Already merged'; END IF;
  INSERT INTO public.merchant_customer_merges (merchant_id, kept_id, merged_id, merged_snapshot, actor_id)
  VALUES (k.merchant_id, k.id, d.id, to_jsonb(d), auth.uid());
  UPDATE public.merchant_customers SET merged_into = k.id, archived_at = now() WHERE id = d.id;
  UPDATE public.merchant_customers SET
    email = coalesce(k.email, d.email), phone = coalesce(k.phone, d.phone), address = coalesce(k.address, d.address),
    notes = CASE WHEN d.notes IS NULL THEN k.notes WHEN k.notes IS NULL THEN d.notes ELSE k.notes || E'\n\n' || d.notes END,
    tags = k.tags || d.tags
  WHERE id = k.id;
  UPDATE public.orders SET customer_id = k.id WHERE customer_id = d.id;
  UPDATE public.merchant_jobs SET customer_id = k.id WHERE customer_id = d.id;
  UPDATE public.merchant_customer_notes SET customer_id = k.id WHERE customer_id = d.id;
  PERFORM public.crm_refresh_stats(k.id);
END $$;
REVOKE EXECUTE ON FUNCTION public.crm_merge_customers(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crm_merge_customers(uuid, uuid) TO authenticated;

UPDATE public.sites_module_catalog SET status = 'available', updated_at = now() WHERE module_key = 'crm';