CREATE OR REPLACE FUNCTION public.legal_admin_overview(_slug text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE r jsonb;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  WITH customers AS (
    SELECT DISTINCT u.id AS user_id, u.email
    FROM public.spaces_members m
    JOIN auth.users u ON u.id = m.user_id
    WHERE u.deleted_at IS NULL
  )
  SELECT jsonb_build_object(
    'versions', coalesce((SELECT jsonb_agg(jsonb_build_object('id', v.id, 'version', v.version, 'status', v.status,
        'content', v.content, 'content_hash', v.content_hash, 'effective_date', v.effective_date, 'published_at', v.published_at,
        'requires_reacceptance', v.requires_reacceptance, 'approval_note', v.approval_note, 'created_at', v.created_at,
        'acceptances', (SELECT count(*) FROM legal_acceptances a WHERE a.version_id = v.id)) ORDER BY v.created_at DESC)
      FROM legal_document_versions v JOIN legal_documents d ON d.id = v.document_id WHERE d.slug = _slug), '[]'::jsonb),
    'customers', (SELECT count(*) FROM customers),
    'pending', coalesce((SELECT jsonb_agg(jsonb_build_object('user_id', c.user_id, 'email', c.email))
      FROM customers c
      WHERE public.legal_needs_acceptance(_slug, c.user_id)), '[]'::jsonb)
  ) INTO r;
  RETURN r;
END $function$;