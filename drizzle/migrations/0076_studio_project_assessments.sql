CREATE TYPE public.studio_assessment_status AS ENUM
  ('new','under_review','contacted','consultation_scheduled','proposal_pending','proposal_sent','negotiating','converted','on_hold','closed_lost');

CREATE TABLE public.studio_assessment_counters (
  year integer PRIMARY KEY,
  last_number integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.studio_assessment_counters TO service_role;
ALTER TABLE public.studio_assessment_counters ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.studio_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  submission_key uuid NOT NULL UNIQUE,
  content_hash text NOT NULL,
  schema_version integer NOT NULL DEFAULT 1,
  name text NOT NULL,
  business text,
  email text NOT NULL,
  phone text,
  website text,
  industry text,
  org_size text,
  services text[] NOT NULL DEFAULT '{}',
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  timeline text,
  budget_range text,
  contact_method text NOT NULL DEFAULT 'email',
  privacy_ack_at timestamptz NOT NULL DEFAULT now(),
  marketing_consent boolean NOT NULL DEFAULT false,
  attribution jsonb NOT NULL DEFAULT '{}'::jsonb,
  status public.studio_assessment_status NOT NULL DEFAULT 'new',
  internal_notes text,
  assigned_to uuid,
  follow_up_at date,
  estimated_value_cents bigint CHECK (estimated_value_cents IS NULL OR estimated_value_cents >= 0),
  final_value_cents bigint CHECK (final_value_cents IS NULL OR final_value_cents >= 0),
  archived_at timestamptz,
  notify_status text NOT NULL DEFAULT 'pending' CHECK (notify_status IN ('pending','sent','failed','suppressed')),
  confirm_status text NOT NULL DEFAULT 'pending' CHECK (confirm_status IN ('pending','sent','failed','suppressed')),
  notify_attempts integer NOT NULL DEFAULT 0,
  confirm_attempts integer NOT NULL DEFAULT 0,
  email_last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX studio_assessments_created_idx ON public.studio_assessments (created_at DESC, id);
CREATE INDEX studio_assessments_status_idx ON public.studio_assessments (status);
CREATE INDEX studio_assessments_followup_idx ON public.studio_assessments (follow_up_at) WHERE follow_up_at IS NOT NULL;
CREATE INDEX studio_assessments_email_idx ON public.studio_assessments (lower(email), created_at DESC);
CREATE INDEX studio_assessments_services_idx ON public.studio_assessments USING gin (services);
CREATE INDEX studio_assessments_email_retry_idx ON public.studio_assessments (created_at)
  WHERE notify_status IN ('pending','failed') OR confirm_status IN ('pending','failed');

GRANT SELECT, UPDATE, DELETE ON public.studio_assessments TO authenticated;
GRANT ALL ON public.studio_assessments TO service_role;
ALTER TABLE public.studio_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff view studio assessments" ON public.studio_assessments
  FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff update studio assessments" ON public.studio_assessments
  FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid()))))
  WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Super admins delete studio assessments" ON public.studio_assessments
  FOR DELETE TO authenticated USING ((select public.is_super_admin((select auth.uid()))));

CREATE TABLE public.studio_assessment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.studio_assessments(id) ON DELETE CASCADE,
  actor_id uuid,
  actor_email text,
  action text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX studio_assessment_events_assessment_idx ON public.studio_assessment_events (assessment_id, created_at DESC);
GRANT SELECT ON public.studio_assessment_events TO authenticated;
GRANT ALL ON public.studio_assessment_events TO service_role;
ALTER TABLE public.studio_assessment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff view studio assessment history" ON public.studio_assessment_events
  FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));

CREATE TABLE public.studio_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  response_time_text text CHECK (response_time_text IS NULL OR char_length(response_time_text) <= 200),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.studio_settings TO authenticated;
GRANT ALL ON public.studio_settings TO service_role;
ALTER TABLE public.studio_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff view studio settings" ON public.studio_settings
  FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff update studio settings" ON public.studio_settings
  FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid()))))
  WITH CHECK ((select public.is_staff((select auth.uid()))));
INSERT INTO public.studio_settings (id) VALUES (true);

-- Reference numbers are issued by the database, never by the caller.
CREATE FUNCTION public.studio_assign_reference() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE y integer := extract(year FROM (now() AT TIME ZONE 'America/New_York'))::integer; n integer;
BEGIN
  INSERT INTO public.studio_assessment_counters (year, last_number) VALUES (y, 1)
  ON CONFLICT (year) DO UPDATE SET last_number = public.studio_assessment_counters.last_number + 1
  RETURNING last_number INTO n;
  NEW.reference := 'STU-' || y || '-' || lpad(n::text, 4, '0');
  RETURN NEW;
END $$;
CREATE TRIGGER studio_assessments_reference BEFORE INSERT ON public.studio_assessments
  FOR EACH ROW EXECUTE FUNCTION public.studio_assign_reference();

-- Staff can change only the admin fields; the visitor's submission stays as sent.
CREATE FUNCTION public.studio_assessment_guard() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    NEW.reference := OLD.reference; NEW.submission_key := OLD.submission_key; NEW.content_hash := OLD.content_hash;
    NEW.schema_version := OLD.schema_version; NEW.name := OLD.name; NEW.business := OLD.business; NEW.email := OLD.email;
    NEW.phone := OLD.phone; NEW.website := OLD.website; NEW.industry := OLD.industry; NEW.org_size := OLD.org_size;
    NEW.services := OLD.services; NEW.answers := OLD.answers; NEW.timeline := OLD.timeline; NEW.budget_range := OLD.budget_range;
    NEW.contact_method := OLD.contact_method; NEW.privacy_ack_at := OLD.privacy_ack_at; NEW.marketing_consent := OLD.marketing_consent;
    NEW.attribution := OLD.attribution; NEW.created_at := OLD.created_at;
    NEW.notify_status := OLD.notify_status; NEW.confirm_status := OLD.confirm_status;
    NEW.notify_attempts := OLD.notify_attempts; NEW.confirm_attempts := OLD.confirm_attempts; NEW.email_last_error := OLD.email_last_error;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER studio_assessments_guard BEFORE UPDATE ON public.studio_assessments
  FOR EACH ROW EXECUTE FUNCTION public.studio_assessment_guard();

CREATE FUNCTION public.studio_assessment_log() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); mail text := auth.jwt() ->> 'email';
  PROCEDURE_DUMMY integer;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.studio_assessment_events (assessment_id, actor_id, actor_email, action, detail)
    VALUES (NEW.id, uid, mail, 'status_changed', jsonb_build_object('from', OLD.status, 'to', NEW.status));
  END IF;
  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    INSERT INTO public.studio_assessment_events (assessment_id, actor_id, actor_email, action, detail)
    VALUES (NEW.id, uid, mail, 'assigned', jsonb_build_object('from', OLD.assigned_to, 'to', NEW.assigned_to));
  END IF;
  IF NEW.follow_up_at IS DISTINCT FROM OLD.follow_up_at THEN
    INSERT INTO public.studio_assessment_events (assessment_id, actor_id, actor_email, action, detail)
    VALUES (NEW.id, uid, mail, 'follow_up_set', jsonb_build_object('from', OLD.follow_up_at, 'to', NEW.follow_up_at));
  END IF;
  IF NEW.estimated_value_cents IS DISTINCT FROM OLD.estimated_value_cents THEN
    INSERT INTO public.studio_assessment_events (assessment_id, actor_id, actor_email, action, detail)
    VALUES (NEW.id, uid, mail, 'estimated_value_set', jsonb_build_object('from', OLD.estimated_value_cents, 'to', NEW.estimated_value_cents));
  END IF;
  IF NEW.final_value_cents IS DISTINCT FROM OLD.final_value_cents THEN
    INSERT INTO public.studio_assessment_events (assessment_id, actor_id, actor_email, action, detail)
    VALUES (NEW.id, uid, mail, 'final_value_set', jsonb_build_object('from', OLD.final_value_cents, 'to', NEW.final_value_cents));
  END IF;
  IF NEW.internal_notes IS DISTINCT FROM OLD.internal_notes THEN
    INSERT INTO public.studio_assessment_events (assessment_id, actor_id, actor_email, action)
    VALUES (NEW.id, uid, mail, 'notes_updated');
  END IF;
  IF (NEW.archived_at IS NULL) <> (OLD.archived_at IS NULL) THEN
    INSERT INTO public.studio_assessment_events (assessment_id, actor_id, actor_email, action)
    VALUES (NEW.id, uid, mail, CASE WHEN NEW.archived_at IS NULL THEN 'restored' ELSE 'archived' END);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER studio_assessments_log AFTER UPDATE ON public.studio_assessments
  FOR EACH ROW EXECUTE FUNCTION public.studio_assessment_log();

CREATE FUNCTION public.studio_assessment_log_delete() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.audit_logs (actor_id, actor_email, actor_role, action, target_type, target_id, old_value)
  VALUES (auth.uid(), auth.jwt() ->> 'email', 'admin', 'studio_assessment.deleted', 'studio_assessment', OLD.id::text,
          jsonb_build_object('reference', OLD.reference, 'status', OLD.status, 'submitted_at', OLD.created_at));
  RETURN OLD;
END $$;
CREATE TRIGGER studio_assessments_log_delete BEFORE DELETE ON public.studio_assessments
  FOR EACH ROW EXECUTE FUNCTION public.studio_assessment_log_delete();

-- Summary numbers for the admin, computed over every row the caller may read.
CREATE FUNCTION public.studio_assessment_metrics() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'total', count(*),
    'new', count(*) FILTER (WHERE status = 'new'),
    'pending_followups', count(*) FILTER (WHERE follow_up_at IS NOT NULL AND archived_at IS NULL AND status NOT IN ('converted','closed_lost')),
    'consultations', count(*) FILTER (WHERE status = 'consultation_scheduled'),
    'proposals_sent', count(*) FILTER (WHERE status = 'proposal_sent'),
    'converted', count(*) FILTER (WHERE status = 'converted'))
  FROM public.studio_assessments;
$$;
REVOKE EXECUTE ON FUNCTION public.studio_assessment_metrics() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.studio_assessment_metrics() TO authenticated, service_role;

-- Team members an assessment can be assigned to (names only, staff callers only).
CREATE FUNCTION public.studio_staff_list() RETURNS TABLE (user_id uuid, label text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.user_id, coalesce(nullif(trim(p.display_name), ''), 'Team member ' || left(s.user_id::text, 4))
  FROM (SELECT ur.user_id FROM public.user_roles ur WHERE ur.role = 'admin'
        UNION SELECT ar.user_id FROM public.admin_roles ar) s
  LEFT JOIN public.profiles p ON p.user_id = s.user_id
  WHERE public.is_staff(auth.uid())
  ORDER BY 2;
$$;
REVOKE EXECUTE ON FUNCTION public.studio_staff_list() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.studio_staff_list() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.studio_assign_reference() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.studio_assessment_log() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.studio_assessment_log_delete() FROM public, anon, authenticated;