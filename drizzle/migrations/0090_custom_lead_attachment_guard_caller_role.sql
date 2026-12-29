CREATE OR REPLACE FUNCTION public.custom_lead_guard_attachments()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  slot_folder text;
  p text;
BEGIN
  -- Inside a definer function current_user is the owner, so read the caller's role from the request.
  IF coalesce(auth.role(), '') NOT IN ('anon', 'authenticated') OR public.is_staff(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF NEW.attachment_paths IS NULL OR cardinality(NEW.attachment_paths) = 0 THEN
    RETURN NEW;
  END IF;
  IF cardinality(NEW.attachment_paths) > 5 THEN
    RAISE EXCEPTION 'Too many attachments.' USING ERRCODE = '22023';
  END IF;

  FOREACH p IN ARRAY NEW.attachment_paths LOOP
    IF p IS NULL OR p !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$' THEN
      RAISE EXCEPTION 'Invalid attachment.' USING ERRCODE = '22023';
    END IF;
    IF slot_folder IS NULL THEN
      slot_folder := split_part(p, '/', 1);
    ELSIF split_part(p, '/', 1) <> slot_folder THEN
      RAISE EXCEPTION 'Invalid attachment.' USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM storage.objects o
      WHERE o.bucket_id = 'custom-project-files' AND o.name = p
    ) THEN
      RAISE EXCEPTION 'Invalid attachment.' USING ERRCODE = '22023';
    END IF;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM public.custom_project_upload_slots s WHERE s.folder = slot_folder::uuid
  ) THEN
    RAISE EXCEPTION 'Invalid attachment.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.custom_project_leads l, unnest(l.attachment_paths) AS used(path)
    WHERE used.path LIKE slot_folder || '/%'
  ) THEN
    RAISE EXCEPTION 'Invalid attachment.' USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.custom_lead_guard_attachments() FROM PUBLIC, anon, authenticated;