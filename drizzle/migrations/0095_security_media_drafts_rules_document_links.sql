-- 1. Public media: only files used by published content
CREATE OR REPLACE FUNCTION public.kc_media_public(_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH n AS (SELECT '/functions/v1/kc-media?path=' || _path AS needle)
  SELECT _path ~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9._-]+)+$' AND position('..' in _path) = 0 AND (
    EXISTS (SELECT 1 FROM public.kc_articles a, n WHERE a.status = 'published' AND strpos(to_jsonb(a)::text, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM public.kc_attachments t JOIN public.kc_articles a ON a.id = t.article_id, n WHERE a.status = 'published' AND strpos(t.file_url, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM public.hero_products a, n WHERE a.is_active AND a.is_featured AND strpos(to_jsonb(a)::text, n.needle) > 0)
    OR EXISTS (SELECT 1 FROM public.dot_issues a, n WHERE a.status = 'published' AND strpos(to_jsonb(a)::text, n.needle) > 0)
  )
$function$;

-- 2. Mail drafts: server sets the saved date on insert
CREATE OR REPLACE FUNCTION public.guard_admin_email_message()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' THEN RAISE EXCEPTION 'Only drafts can be saved directly'; END IF;
    NEW.sent_by := auth.uid();
    NEW.sent_by_email := nullif(auth.jwt() ->> 'email', '');
    NEW.sent_at := NULL;
    NEW.provider_message_id := NULL;
    NEW.error_text := NULL;
    NEW.direction := 'outbound';
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  IF OLD.status <> 'draft' OR NEW.status <> 'draft' THEN
    RAISE EXCEPTION 'Only drafts can be edited';
  END IF;
  NEW.sent_by := OLD.sent_by;
  NEW.sent_by_email := OLD.sent_by_email;
  NEW.sent_at := NULL;
  NEW.provider_message_id := NULL;
  NEW.error_text := NULL;
  NEW.direction := OLD.direction;
  NEW.created_at := OLD.created_at;
  RETURN NEW;
END $function$;

-- 3. Automation rules: edits must satisfy the same conditions as creation
ALTER POLICY "Owners edit rules" ON public.automation_rules
  WITH CHECK (
    merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid()))
    AND public.sites_module_entitled(merchant_id, 'automation')
  );

-- 4. Revocable document share links
CREATE TABLE public.merchant_document_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.merchant_documents(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX merchant_document_shares_document_id_idx ON public.merchant_document_shares (document_id);
CREATE INDEX merchant_document_shares_merchant_id_idx ON public.merchant_document_shares (merchant_id);

GRANT SELECT, INSERT, DELETE ON public.merchant_document_shares TO authenticated;
GRANT ALL ON public.merchant_document_shares TO service_role;

ALTER TABLE public.merchant_document_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read document links" ON public.merchant_document_shares
  FOR SELECT TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE POLICY "Owners create document links" ON public.merchant_document_shares
  FOR INSERT TO authenticated
  WITH CHECK (
    merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid()))
    AND public.sites_module_entitled(merchant_id, 'documents')
    AND EXISTS (SELECT 1 FROM public.merchant_documents d WHERE d.id = document_id AND d.merchant_id = merchant_document_shares.merchant_id)
  );

CREATE POLICY "Owners remove document links" ON public.merchant_document_shares
  FOR DELETE TO authenticated
  USING (merchant_id IN (SELECT id FROM public.merchants WHERE owner_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.guard_document_share()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.created_at := now();
  IF NEW.expires_at <= now() OR NEW.expires_at > now() + interval '30 days 1 hour' THEN
    RAISE EXCEPTION 'A link can last up to 30 days';
  END IF;
  RETURN NEW;
END $function$;

CREATE TRIGGER guard_document_share BEFORE INSERT ON public.merchant_document_shares
  FOR EACH ROW EXECUTE FUNCTION public.guard_document_share();