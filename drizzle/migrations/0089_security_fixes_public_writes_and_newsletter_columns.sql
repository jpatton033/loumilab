-- 1. Requests reach a business inbox only through the sites-inquiry function (service role).
DROP POLICY IF EXISTS "Anyone can submit a service request" ON public.merchant_jobs;
REVOKE INSERT ON public.merchant_jobs FROM anon;

-- 2. Workspace admins may change a member's role, never who the membership belongs to.
REVOKE UPDATE ON public.spaces_members FROM anon, authenticated;
GRANT UPDATE (role) ON public.spaces_members TO authenticated;

-- 3. Feature request dates are set by the system.
DROP TRIGGER IF EXISTS pin_created_at ON public.feature_requests;
CREATE TRIGGER pin_created_at BEFORE INSERT ON public.feature_requests
  FOR EACH ROW EXECUTE FUNCTION public.pin_created_at();

-- 4. Project request attachments must be the submitter's own fresh uploads.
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
  IF current_user NOT IN ('anon', 'authenticated') OR public.is_staff(auth.uid()) THEN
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

  -- The folder must be an upload slot issued for this submission…
  IF NOT EXISTS (
    SELECT 1 FROM public.custom_project_upload_slots s WHERE s.folder = slot_folder::uuid
  ) THEN
    RAISE EXCEPTION 'Invalid attachment.' USING ERRCODE = '22023';
  END IF;
  -- …and not one another request already used.
  IF EXISTS (
    SELECT 1 FROM public.custom_project_leads l, unnest(l.attachment_paths) AS used(path)
    WHERE used.path LIKE slot_folder || '/%'
  ) THEN
    RAISE EXCEPTION 'Invalid attachment.' USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.custom_lead_guard_attachments() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS custom_lead_guard_attachments ON public.custom_project_leads;
CREATE TRIGGER custom_lead_guard_attachments BEFORE INSERT ON public.custom_project_leads
  FOR EACH ROW EXECUTE FUNCTION public.custom_lead_guard_attachments();

-- 5. Newsletter delivery details are admin-only.
REVOKE SELECT ON public.dot_issues FROM anon, authenticated;
GRANT SELECT (id, issue_number, slug, title, subtitle, issue_month, editors_note, story_title, story_body,
  short_stories, resource_links, product_update, closing_thought, cover_image_url, status, published_at,
  created_at, updated_at, content_format) ON public.dot_issues TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.dot_issue_delivery()
RETURNS TABLE (id uuid, emailed_at timestamptz, emailed_count integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.id, i.emailed_at, i.emailed_count
  FROM public.dot_issues i
  WHERE public.has_role((SELECT auth.uid()), 'admin'::public.app_role);
$$;

REVOKE EXECUTE ON FUNCTION public.dot_issue_delivery() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dot_issue_delivery() TO authenticated, service_role;