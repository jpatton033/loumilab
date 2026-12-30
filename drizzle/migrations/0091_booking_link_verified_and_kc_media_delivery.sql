CREATE OR REPLACE FUNCTION public.kc_media_public(_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH n AS (SELECT '/functions/v1/kc-media?path=' || _path AS needle)
  SELECT _path ~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9._-]+)+$' AND position('..' in _path) = 0 AND (
    EXISTS (SELECT 1 FROM public.kc_articles a, n WHERE strpos(to_jsonb(a)::text, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM public.kc_attachments a, n WHERE strpos(a.file_url, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM public.hero_products a, n WHERE strpos(to_jsonb(a)::text, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM public.dot_issues a, n WHERE strpos(to_jsonb(a)::text, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM public.dot_issue_templates a, n WHERE strpos(to_jsonb(a)::text, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'kc-media' AND o.name = _path AND o.created_at > now() - interval '24 hours')
  )
$function$;
REVOKE ALL ON FUNCTION public.kc_media_public(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kc_media_public(text) TO service_role;

ALTER TABLE public.kc_articles DISABLE TRIGGER USER;
UPDATE public.kc_articles SET
  body = regexp_replace(body, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  hero_image_url = regexp_replace(hero_image_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  og_image_url = regexp_replace(og_image_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  document_url = regexp_replace(document_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  body_doc = regexp_replace(body_doc::text, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g')::jsonb
WHERE to_jsonb(kc_articles)::text LIKE '%/kc-media/%';
ALTER TABLE public.kc_articles ENABLE TRIGGER USER;

UPDATE public.kc_attachments SET
  file_url = regexp_replace(file_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g')
WHERE file_url LIKE '%/kc-media/%';

ALTER TABLE public.hero_products DISABLE TRIGGER USER;
UPDATE public.hero_products SET
  desktop_image_url = regexp_replace(desktop_image_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  mobile_image_url = regexp_replace(mobile_image_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  media_video_url = regexp_replace(media_video_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g')
WHERE to_jsonb(hero_products)::text LIKE '%/kc-media/%';
ALTER TABLE public.hero_products ENABLE TRIGGER USER;

ALTER TABLE public.dot_issues DISABLE TRIGGER USER;
UPDATE public.dot_issues SET
  editors_note = regexp_replace(editors_note, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  story_body = regexp_replace(story_body, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  product_update = regexp_replace(product_update, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  closing_thought = regexp_replace(closing_thought, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  cover_image_url = regexp_replace(cover_image_url, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g'),
  short_stories = regexp_replace(short_stories::text, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g')::jsonb
WHERE to_jsonb(dot_issues)::text LIKE '%/kc-media/%';
ALTER TABLE public.dot_issues ENABLE TRIGGER USER;

UPDATE public.dot_issue_templates SET
  content = regexp_replace(content::text, 'https?://[A-Za-z0-9.-]+/storage/v1/object/(?:sign|public)/kc-media/([A-Za-z0-9._/-]+)(?:\?token=[A-Za-z0-9._-]+)?', 'https://c--6ba0b5ce-d56c-48e9-a073-1180cb29ca06-prod.lovable.cloud/functions/v1/kc-media?path=m/\1', 'g')::jsonb
WHERE content::text LIKE '%/kc-media/%';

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
  -- An email typed into a public form proves nothing. A booking joins an existing
  -- customer record only when the caller is signed in with that confirmed email
  -- (or is the business owner); otherwise it is stored unlinked and the record is untouched.
  SELECT c.id INTO cid FROM public.merchant_customers c
  WHERE c.merchant_id = mid AND c.email_norm = public.crm_norm_email(e) AND c.archived_at IS NULL AND c.merged_into IS NULL LIMIT 1;
  IF cid IS NULL THEN
    cid := public.crm_upsert_customer(mid, trim(_name), e, left(_phone, 40), NULL, 'appointment');
  ELSIF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid() AND lower(u.email) = e AND u.email_confirmed_at IS NOT NULL)
    AND NOT EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = mid AND m.owner_id = auth.uid()) THEN
    cid := NULL;
  END IF;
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