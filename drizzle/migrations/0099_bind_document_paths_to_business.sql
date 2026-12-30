CREATE OR REPLACE FUNCTION public.guard_document_path()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.storage_path IS NULL
     OR split_part(NEW.storage_path, '/', 1) <> NEW.merchant_id::text
     OR NEW.storage_path LIKE '%..%'
     OR length(NEW.storage_path) <= length(NEW.merchant_id::text) + 1 THEN
    RAISE EXCEPTION 'A document must be stored in its own business folder';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW.storage_path IS DISTINCT FROM OLD.storage_path OR NEW.merchant_id IS DISTINCT FROM OLD.merchant_id) THEN
    RAISE EXCEPTION 'A document''s file and business cannot be changed';
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.guard_document_path() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_document_path ON public.merchant_documents;
CREATE TRIGGER guard_document_path
BEFORE INSERT OR UPDATE ON public.merchant_documents
FOR EACH ROW EXECUTE FUNCTION public.guard_document_path();

DROP POLICY IF EXISTS "Owners edit documents" ON public.merchant_documents;
CREATE POLICY "Owners edit documents" ON public.merchant_documents
FOR UPDATE TO authenticated
USING (merchant_id IN (SELECT merchants.id FROM public.merchants WHERE merchants.owner_id = (SELECT auth.uid())))
WITH CHECK (
  merchant_id IN (SELECT merchants.id FROM public.merchants WHERE merchants.owner_id = (SELECT auth.uid()))
  AND split_part(storage_path, '/', 1) = merchant_id::text
);