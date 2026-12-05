CREATE OR REPLACE FUNCTION public.validate_storefront_design(_d jsonb, _sells boolean)
 RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public'
AS $function$
DECLARE s jsonb; p jsonb; slugs text[] := ARRAY[]::text[];
  allowed text[] := ARRAY['header','hero','about','products','services','featured','gallery','promo','testimonials','faq','contact','hours','footer','announcement','portfolio','steps','countdown'];
  reserved text[] := ARRAY['cart','checkout','receipt','quote','invoice','api','admin','orders','store','home','index','sign-in','login','account'];
  all_sections jsonb;
BEGIN
  IF jsonb_typeof(_d) <> 'object' OR jsonb_typeof(_d->'sections') <> 'array' OR jsonb_typeof(_d->'theme') <> 'object' THEN
    RAISE EXCEPTION 'Design is not valid'; END IF;
  IF jsonb_array_length(_d->'sections') > 40 THEN RAISE EXCEPTION 'Too many sections'; END IF;
  IF octet_length(_d::text) > 600000 THEN RAISE EXCEPTION 'Design is too large'; END IF;
  IF _d::text ~* '(<\s*script|javascript:|data:text/html|[\s"''/<]on[a-z]+\s*=)' THEN RAISE EXCEPTION 'Design contains disallowed content'; END IF;
  IF coalesce(_d->'theme'->>'buttonStyle','solid') NOT IN ('solid','outline','pill') THEN RAISE EXCEPTION 'Unknown button style'; END IF;
  IF coalesce(_d->'theme'->>'contentWidth','normal') NOT IN ('narrow','normal','wide') THEN RAISE EXCEPTION 'Unknown content width'; END IF;
  IF coalesce(_d->'theme'->>'layout','essential') NOT IN ('essential','editorial','studio','local','signature','expressive') THEN RAISE EXCEPTION 'Unknown theme'; END IF;
  all_sections := _d->'sections';
  IF _d ? 'pages' THEN
    IF jsonb_typeof(_d->'pages') <> 'array' OR jsonb_array_length(_d->'pages') > 19 THEN RAISE EXCEPTION 'Too many pages'; END IF;
    FOR p IN SELECT * FROM jsonb_array_elements(_d->'pages') LOOP
      IF jsonb_typeof(p->'sections') <> 'array' OR jsonb_array_length(p->'sections') > 40 THEN RAISE EXCEPTION 'Too many sections on a page'; END IF;
      IF coalesce(p->>'slug','') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(p->>'slug') > 40 THEN RAISE EXCEPTION 'Invalid page address'; END IF;
      IF (p->>'slug') = ANY(reserved) THEN RAISE EXCEPTION 'That page address is reserved'; END IF;
      IF (p->>'slug') = ANY(slugs) THEN RAISE EXCEPTION 'Two pages share the same address'; END IF;
      slugs := slugs || (p->>'slug');
      all_sections := all_sections || (p->'sections');
    END LOOP;
  END IF;
  FOR s IN SELECT * FROM jsonb_array_elements(all_sections) LOOP
    IF NOT ((s->>'type') = ANY(allowed)) THEN RAISE EXCEPTION 'Unknown section type'; END IF;
    IF coalesce(s->'props'->>'layout','split') NOT IN ('split','full','centered') THEN RAISE EXCEPTION 'Unknown hero layout'; END IF;
    IF s->'props' ? 'date' AND (s->'props'->>'date') !~ '^\d{4}-\d{2}-\d{2}$' THEN RAISE EXCEPTION 'Invalid date'; END IF;
  END LOOP;
  IF _sells AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_d->'sections') x WHERE x->>'type' = 'products' AND coalesce((x->>'hidden')::boolean, false) = false) THEN
    RAISE EXCEPTION 'Your website needs a visible products section on the Home page so customers can order'; END IF;
END $function$;