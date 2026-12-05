CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS booking_timezone text NOT NULL DEFAULT 'America/New_York';

CREATE TABLE public.appointment_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  description text CHECK (description IS NULL OR length(description) <= 1000),
  duration_min integer NOT NULL DEFAULT 60 CHECK (duration_min BETWEEN 5 AND 480),
  buffer_min integer NOT NULL DEFAULT 0 CHECK (buffer_min BETWEEN 0 AND 240),
  price_cents integer CHECK (price_cents IS NULL OR price_cents >= 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appointment_types TO authenticated;
GRANT ALL ON public.appointment_types TO service_role;
ALTER TABLE public.appointment_types ENABLE ROW LEVEL SECURITY;
CREATE INDEX appointment_types_merchant_idx ON public.appointment_types (merchant_id);
CREATE POLICY "Owners read types" ON public.appointment_types FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Owners add types" ON public.appointment_types FOR INSERT TO authenticated
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners edit types" ON public.appointment_types FOR UPDATE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())))
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners delete types" ON public.appointment_types FOR DELETE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE TABLE public.appointment_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  CHECK (end_time > start_time)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appointment_availability TO authenticated;
GRANT ALL ON public.appointment_availability TO service_role;
ALTER TABLE public.appointment_availability ENABLE ROW LEVEL SECURITY;
CREATE INDEX appointment_availability_merchant_idx ON public.appointment_availability (merchant_id, weekday);
CREATE POLICY "Owners read hours" ON public.appointment_availability FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Owners add hours" ON public.appointment_availability FOR INSERT TO authenticated
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners edit hours" ON public.appointment_availability FOR UPDATE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())))
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners delete hours" ON public.appointment_availability FOR DELETE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  type_id uuid REFERENCES public.appointment_types(id) ON DELETE SET NULL,
  type_name text NOT NULL,
  customer_id uuid REFERENCES public.merchant_customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_email text,
  customer_phone text,
  notes text CHECK (notes IS NULL OR length(notes) <= 2000),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  busy_until timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'booked' CHECK (status IN ('booked','completed','cancelled','no_show')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at AND busy_until >= ends_at),
  CONSTRAINT appointments_no_overlap EXCLUDE USING gist (merchant_id WITH =, tstzrange(starts_at, busy_until) WITH &&) WHERE (status = 'booked')
);
GRANT SELECT, UPDATE ON public.appointments TO authenticated;
GRANT ALL ON public.appointments TO service_role;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
CREATE INDEX appointments_merchant_start_idx ON public.appointments (merchant_id, starts_at);
CREATE INDEX appointments_type_idx ON public.appointments (type_id);
CREATE INDEX appointments_customer_idx ON public.appointments (customer_id);
CREATE POLICY "Owners read appointments" ON public.appointments FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Owners update appointments" ON public.appointments FOR UPDATE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())))
  WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

-- Owners may only change status and notes; times/customer stay as booked.
CREATE OR REPLACE FUNCTION public.appointments_guard_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.merchant_id <> OLD.merchant_id OR NEW.starts_at <> OLD.starts_at OR NEW.ends_at <> OLD.ends_at
     OR NEW.busy_until <> OLD.busy_until OR NEW.customer_name <> OLD.customer_name
     OR NEW.customer_email IS DISTINCT FROM OLD.customer_email OR NEW.customer_phone IS DISTINCT FROM OLD.customer_phone THEN
    IF current_user NOT IN ('postgres','service_role','supabase_admin') THEN RAISE EXCEPTION 'Only status and notes can be changed'; END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER appointments_guard_update BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.appointments_guard_update();

-- Public: business booking info
CREATE OR REPLACE FUNCTION public.appointments_public_info(_slug text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE m uuid; s record;
BEGIN
  SELECT st.merchant_id, st.name, mer.booking_timezone INTO s
  FROM public.merchant_storefronts st JOIN public.merchants mer ON mer.id = st.merchant_id
  WHERE st.slug = _slug AND st.status::text <> 'draft' LIMIT 1;
  IF s.merchant_id IS NULL THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = s.merchant_id AND module_key = 'appointments' AND enabled) THEN RETURN jsonb_build_object('enabled', false, 'name', s.name); END IF;
  RETURN jsonb_build_object('enabled', true, 'name', s.name, 'timezone', s.booking_timezone,
    'types', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name, 'description', description, 'duration_min', duration_min, 'price_cents', price_cents) ORDER BY name)
      FROM public.appointment_types WHERE merchant_id = s.merchant_id AND active), '[]'::jsonb));
END $$;

-- Public: open start times for one local day
CREATE OR REPLACE FUNCTION public.appointments_open_slots(_slug text, _type uuid, _day date)
RETURNS TABLE(starts_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE mid uuid; tz text; t public.appointment_types; w record; cur timestamp; stop timestamp; st timestamptz;
BEGIN
  SELECT st2.merchant_id, mer.booking_timezone INTO mid, tz FROM public.merchant_storefronts st2 JOIN public.merchants mer ON mer.id = st2.merchant_id
  WHERE st2.slug = _slug AND st2.status::text <> 'draft' LIMIT 1;
  IF mid IS NULL OR NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = mid AND module_key = 'appointments' AND enabled) THEN RETURN; END IF;
  SELECT * INTO t FROM public.appointment_types WHERE id = _type AND merchant_id = mid AND active;
  IF t.id IS NULL OR _day > (now() AT TIME ZONE tz)::date + 60 THEN RETURN; END IF;
  FOR w IN SELECT start_time, end_time FROM public.appointment_availability WHERE merchant_id = mid AND weekday = extract(dow FROM _day) ORDER BY start_time LOOP
    cur := _day + w.start_time; stop := _day + w.end_time;
    WHILE cur + make_interval(mins => t.duration_min) <= stop LOOP
      st := cur AT TIME ZONE tz;
      IF st > now() + interval '1 hour' AND NOT EXISTS (
        SELECT 1 FROM public.appointments a WHERE a.merchant_id = mid AND a.status = 'booked'
          AND tstzrange(a.starts_at, a.busy_until) && tstzrange(st, st + make_interval(mins => t.duration_min + t.buffer_min))) THEN
        starts_at := st; RETURN NEXT;
      END IF;
      cur := cur + make_interval(mins => greatest(15, least(t.duration_min, 60)));
    END LOOP;
  END LOOP;
END $$;

-- Public: book
CREATE OR REPLACE FUNCTION public.appointments_book(_slug text, _type uuid, _starts timestamptz, _name text, _email text, _phone text, _notes text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE mid uuid; tz text; t public.appointment_types; new_id uuid; cid uuid; e text := nullif(lower(trim(_email)),'');
BEGIN
  IF nullif(trim(_name),'') IS NULL OR length(_name) > 120 THEN RAISE EXCEPTION 'Please enter your name'; END IF;
  IF e IS NULL OR e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(e) > 320 THEN RAISE EXCEPTION 'Please enter a valid email'; END IF;
  IF public.check_and_increment_rate_limit('appt_book:' || e, 5, 3600) THEN RAISE EXCEPTION 'Too many bookings. Please try again later.'; END IF;
  SELECT st.merchant_id, mer.booking_timezone INTO mid, tz FROM public.merchant_storefronts st JOIN public.merchants mer ON mer.id = st.merchant_id
  WHERE st.slug = _slug AND st.status::text <> 'draft' LIMIT 1;
  IF mid IS NULL THEN RAISE EXCEPTION 'Business not found'; END IF;
  IF public.check_and_increment_rate_limit('appt_book:m:' || mid::text, 60, 3600) THEN RAISE EXCEPTION 'Bookings are busy. Please try again later.'; END IF;
  SELECT * INTO t FROM public.appointment_types WHERE id = _type AND merchant_id = mid AND active;
  IF t.id IS NULL THEN RAISE EXCEPTION 'This service is not available'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.appointments_open_slots(_slug, _type, (_starts AT TIME ZONE tz)::date) s WHERE s.starts_at = _starts) THEN
    RAISE EXCEPTION 'That time is no longer available';
  END IF;
  cid := public.crm_upsert_customer(mid, trim(_name), e, left(_phone, 40), NULL, 'appointment');
  BEGIN
    INSERT INTO public.appointments (merchant_id, type_id, type_name, customer_id, customer_name, customer_email, customer_phone, notes, starts_at, ends_at, busy_until)
    VALUES (mid, t.id, t.name, cid, trim(_name), e, nullif(left(trim(_phone), 40),''), nullif(left(trim(_notes), 2000),''), _starts,
      _starts + make_interval(mins => t.duration_min), _starts + make_interval(mins => t.duration_min + t.buffer_min))
    RETURNING id INTO new_id;
  EXCEPTION WHEN exclusion_violation THEN RAISE EXCEPTION 'That time is no longer available';
  END;
  IF cid IS NOT NULL THEN PERFORM public.crm_refresh_stats(cid); END IF;
  RETURN jsonb_build_object('id', new_id, 'starts_at', _starts, 'type', t.name, 'timezone', tz);
END $$;

REVOKE EXECUTE ON FUNCTION public.appointments_public_info(text), public.appointments_open_slots(text, uuid, date), public.appointments_book(text, uuid, timestamptz, text, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.appointments_public_info(text), public.appointments_open_slots(text, uuid, date), public.appointments_book(text, uuid, timestamptz, text, text, text, text) TO anon, authenticated;

UPDATE public.sites_module_catalog SET status = 'available', updated_at = now() WHERE module_key = 'appointments';