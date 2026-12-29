CREATE TABLE public.merchant_media_assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
 path text NOT NULL UNIQUE, name text NOT NULL, folder text NOT NULL DEFAULT '', alt_text text NOT NULL DEFAULT '',
 mime_type text NOT NULL, width integer NOT NULL DEFAULT 0, height integer NOT NULL DEFAULT 0, bytes bigint NOT NULL DEFAULT 0,
 preview_path text, created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT media_name_length CHECK (length(name) BETWEEN 1 AND 160),
 CONSTRAINT media_folder_length CHECK (length(folder)<=80), CONSTRAINT media_alt_length CHECK (length(alt_text)<=500),
 CONSTRAINT media_path_owner CHECK (split_part(path,'/',1)=merchant_id::text)
);
GRANT SELECT, UPDATE, DELETE ON public.merchant_media_assets TO authenticated;
GRANT ALL ON public.merchant_media_assets TO service_role;
ALTER TABLE public.merchant_media_assets ENABLE ROW LEVEL SECURITY;
CREATE INDEX merchant_media_assets_owner_created ON public.merchant_media_assets(merchant_id,created_at DESC,id);
CREATE POLICY media_owner_read ON public.merchant_media_assets FOR SELECT TO authenticated USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id=(SELECT auth.uid())) OR (SELECT public.is_staff((SELECT auth.uid()))));
CREATE POLICY media_owner_update ON public.merchant_media_assets FOR UPDATE TO authenticated USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id=(SELECT auth.uid()))) WITH CHECK (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id=(SELECT auth.uid())));
CREATE POLICY media_owner_delete ON public.merchant_media_assets FOR DELETE TO authenticated USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id=(SELECT auth.uid())));
CREATE FUNCTION public.sites_media_contains(_value text,_path text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT position('/merchant-media/'||_path IN coalesce(_value,''))>0 OR position('path='||replace(_path,'/','%2F') IN coalesce(_value,''))>0 $$;
CREATE FUNCTION public.sites_media_references(_path text) RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce(array_agg(DISTINCT label),ARRAY[]::text[]) FROM (
 SELECT 'Saved draft' AS label FROM storefront_designs WHERE sites_media_contains(draft::text,_path)
 UNION ALL SELECT 'Published website' FROM storefront_designs WHERE sites_media_contains(published::text,_path)
 UNION ALL SELECT 'Published version '||version::text FROM storefront_design_versions WHERE sites_media_contains(design::text,_path)
 UNION ALL SELECT 'Business logo or cover' FROM merchant_storefronts WHERE sites_media_contains(logo_url,_path) OR sites_media_contains(hero_image_url,_path)
 UNION ALL SELECT 'Product image' FROM merchant_products WHERE sites_media_contains(image_url,_path)
 ) refs $$;
REVOKE ALL ON FUNCTION public.sites_media_references(text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sites_media_references(text) TO service_role;
CREATE FUNCTION public.sites_media_unreferenced(_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT cardinality(public.sites_media_references(_path))=0 AND NOT EXISTS(SELECT 1 FROM merchant_media_assets a WHERE a.preview_path=_path AND cardinality(public.sites_media_references(a.path))>0) $$;
REVOKE ALL ON FUNCTION public.sites_media_unreferenced(text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.sites_media_unreferenced(text) TO authenticated,service_role;
CREATE POLICY media_reference_delete_guard ON public.merchant_media_assets AS RESTRICTIVE FOR DELETE TO authenticated USING (public.sites_media_unreferenced(path));
CREATE POLICY media_storage_delete_guard ON storage.objects AS RESTRICTIVE FOR DELETE TO authenticated USING (bucket_id<>'merchant-media' OR public.sites_media_unreferenced(name));
CREATE POLICY media_storage_update_guard ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated USING (bucket_id<>'merchant-media' OR public.sites_media_unreferenced(name)) WITH CHECK (bucket_id<>'merchant-media' OR public.sites_media_unreferenced(name));
CREATE FUNCTION public.sites_media_public(_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM merchant_storefronts s LEFT JOIN storefront_designs d ON d.storefront_id=s.id WHERE (s.is_published OR s.status IN ('published','paused')) AND (sites_media_contains(d.published::text,_path) OR sites_media_contains(s.logo_url,_path) OR sites_media_contains(s.hero_image_url,_path)))
 OR EXISTS(SELECT 1 FROM merchant_products p JOIN merchant_storefronts s ON s.id=p.storefront_id WHERE p.is_active AND (s.is_published OR s.status IN ('published','paused')) AND sites_media_contains(p.image_url,_path)) $$;
REVOKE ALL ON FUNCTION public.sites_media_public(text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sites_media_public(text) TO service_role;
CREATE FUNCTION public.sites_safe_personalization_image(_url text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT _url='' OR _url ~ '^/[^/][A-Za-z0-9_./?&=%-]*$' OR _url ~ '^https://yjjwpbjcxdaifizpbkad\.supabase\.co/(storage/v1/object/sign/merchant-media/|functions/v1/sites-media\?path=)' $$;
CREATE FUNCTION public.validate_sites_personalization(_d jsonb) RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
 DECLARE b jsonb; s jsonb; f jsonb; k text; all_sections jsonb;
 BEGIN
 b:=_d->'brand';
 IF b IS NOT NULL THEN
 IF jsonb_typeof(b)<>'object' THEN RAISE EXCEPTION 'Invalid website brand'; END IF;
 IF b ? 'name' AND (jsonb_typeof(b->'name')<>'string' OR length(b->>'name')>120 OR length(trim(b->>'name'))=0) THEN RAISE EXCEPTION 'Invalid website name'; END IF;
 IF b ? 'logo' AND jsonb_typeof(b->'logo')<>'null' AND (jsonb_typeof(b->'logo')<>'string' OR NOT sites_safe_personalization_image(b->>'logo')) THEN RAISE EXCEPTION 'Invalid logo'; END IF;
 IF b ? 'favicon' AND jsonb_typeof(b->'favicon')<>'null' AND (jsonb_typeof(b->'favicon')<>'string' OR NOT sites_safe_personalization_image(b->>'favicon')) THEN RAISE EXCEPTION 'Invalid favicon'; END IF;
 IF b ? 'logoSize' AND (jsonb_typeof(b->'logoSize')<>'number' OR (b->>'logoSize')::numeric NOT BETWEEN 24 AND 96) THEN RAISE EXCEPTION 'Logo size must be 24–96'; END IF;
 IF b ? 'logoAlign' AND b->>'logoAlign' NOT IN ('left','center') THEN RAISE EXCEPTION 'Invalid logo alignment'; END IF;
 END IF;
 all_sections:=_d->'sections';
 FOR s IN SELECT value FROM jsonb_array_elements(coalesce(_d->'pages','[]'::jsonb)) LOOP all_sections:=all_sections||(s->'sections'); END LOOP;
 FOR s IN SELECT value FROM jsonb_array_elements(all_sections) LOOP
 IF s->'props' ? 'imageAlt' AND (jsonb_typeof(s->'props'->'imageAlt')<>'string' OR length(s->'props'->>'imageAlt')>500) THEN RAISE EXCEPTION 'Invalid image description'; END IF;
 IF s->'props' ? 'imageFrame' THEN
 f:=s->'props'->'imageFrame';
 IF jsonb_typeof(f)<>'object' THEN RAISE EXCEPTION 'Invalid image framing'; END IF;
 FOREACH k IN ARRAY ARRAY['x','y','zoom'] LOOP
 IF f ? k AND (jsonb_typeof(f->k)<>'number' OR (f->>k)::numeric NOT BETWEEN (CASE WHEN k='zoom' THEN 1 ELSE 0 END) AND (CASE WHEN k='zoom' THEN 2 ELSE 100 END)) THEN RAISE EXCEPTION 'Invalid image framing'; END IF;
 END LOOP;
 END IF;
 IF s->'props' ? 'imageAlts' AND (jsonb_typeof(s->'props'->'imageAlts')<>'array' OR jsonb_array_length(s->'props'->'imageAlts')>12 OR EXISTS(SELECT 1 FROM jsonb_array_elements(s->'props'->'imageAlts') a WHERE jsonb_typeof(a)<>'string' OR length(a#>>'{}')>500)) THEN RAISE EXCEPTION 'Invalid gallery descriptions'; END IF;
 END LOOP;
 END $$;
DO $$ DECLARE definition text; BEGIN SELECT pg_get_functiondef(oid) INTO definition FROM pg_proc WHERE oid='public.validate_storefront_design(jsonb,boolean)'::regprocedure; definition:=replace(definition,'  IF _sells AND NOT EXISTS','  PERFORM public.validate_sites_personalization(_d);'||chr(10)||'  IF _sells AND NOT EXISTS'); EXECUTE definition; END $$;
CREATE FUNCTION public.sites_media_metadata_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NEW.path<>OLD.path OR NEW.merchant_id<>OLD.merchant_id OR NEW.preview_path IS DISTINCT FROM OLD.preview_path OR NEW.bytes<>OLD.bytes OR NEW.mime_type<>OLD.mime_type OR NEW.width<>OLD.width OR NEW.height<>OLD.height THEN RAISE EXCEPTION 'Only asset names, folders and descriptions may be edited'; END IF; RETURN NEW; END $$;
CREATE TRIGGER sites_media_metadata_guard BEFORE UPDATE ON public.merchant_media_assets FOR EACH ROW EXECUTE FUNCTION public.sites_media_metadata_guard();