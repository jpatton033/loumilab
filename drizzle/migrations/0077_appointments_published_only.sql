CREATE OR REPLACE FUNCTION public.appointments_public_info(_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE m uuid; s record;
BEGIN
  SELECT st.merchant_id, st.name, mer.booking_timezone INTO s
  FROM public.merchant_storefronts st JOIN public.merchants mer ON mer.id = st.merchant_id
  WHERE st.slug = _slug AND st.status = 'published' LIMIT 1;
  IF s.merchant_id IS NULL THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.merchant_modules WHERE merchant_id = s.merchant_id AND module_key = 'appointments' AND enabled) THEN RETURN jsonb_build_object('enabled', false, 'name', s.name); END IF;
  RETURN jsonb_build_object('enabled', true, 'name', s.name, 'timezone', s.booking_timezone,
    'types', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name, 'description', description, 'duration_min', duration_min, 'price_cents', price_cents) ORDER BY name)
      FROM public.appointment_types WHERE merchant_id = s.merchant_id AND active), '[]'::jsonb));
END $function$;

CREATE OR REPLACE FUNCTION public.appointments_open_slots(_slug text, _type uuid, _day date)
 RETURNS TABLE(starts_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE mid uuid; tz text; t public.appointment_types; w record; cur timestamp; stop timestamp; st timestamptz;
BEGIN
  SELECT st2.merchant_id, mer.booking_timezone INTO mid, tz FROM public.merchant_storefronts st2 JOIN public.merchants mer ON mer.id = st2.merchant_id
  WHERE st2.slug = _slug AND st2.status = 'published' LIMIT 1;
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
END $function$;

CREATE OR REPLACE FUNCTION public.appointments_book(_slug text, _type uuid, _starts timestamp with time zone, _name text, _email text, _phone text, _notes text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE mid uuid; tz text; t public.appointment_types; new_id uuid; cid uuid; e text := nullif(lower(trim(_email)),'');
BEGIN
  IF nullif(trim(_name),'') IS NULL OR length(_name) > 120 THEN RAISE EXCEPTION 'Please enter your name'; END IF;
  IF e IS NULL OR e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(e) > 320 THEN RAISE EXCEPTION 'Please enter a valid email'; END IF;
  IF public.check_and_increment_rate_limit('appt_book:' || e, 5, 3600) THEN RAISE EXCEPTION 'Too many bookings. Please try again later.'; END IF;
  SELECT st.merchant_id, mer.booking_timezone INTO mid, tz FROM public.merchant_storefronts st JOIN public.merchants mer ON mer.id = st.merchant_id
  WHERE st.slug = _slug AND st.status = 'published' LIMIT 1;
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
END $function$;