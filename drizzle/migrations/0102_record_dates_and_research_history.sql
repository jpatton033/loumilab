-- 1. Legal versions: public reads only once the version is in effect (same Eastern-date rule as legal_current_version).
DROP POLICY IF EXISTS "Published versions are public, others staff-only" ON public.legal_document_versions;
CREATE POLICY "Effective published versions are public, others staff-only" ON public.legal_document_versions
  FOR SELECT
  USING (
    (status = 'published' AND effective_date IS NOT NULL
      AND effective_date <= (now() AT TIME ZONE 'America/New_York')::date)
    OR public.is_staff(auth.uid())
  );

-- 2. Journal entries: authorship is recorded by the system and never reassigned.
CREATE OR REPLACE FUNCTION public.guard_senti_journal_author() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN NEW.author_id := auth.uid(); ELSE NEW.author_id := OLD.author_id; END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_senti_journal_author() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_senti_journal_author ON public.senti_journal;
CREATE TRIGGER guard_senti_journal_author BEFORE INSERT OR UPDATE ON public.senti_journal
  FOR EACH ROW EXECUTE FUNCTION public.guard_senti_journal_author();

-- 3. Journal history: written only by the senti_journal_history trigger; researchers read it.
DROP POLICY IF EXISTS "researchers all" ON public.senti_journal_revisions;
CREATE POLICY "researchers read" ON public.senti_journal_revisions
  FOR SELECT TO authenticated USING ((SELECT public.senti_is_researcher((SELECT auth.uid()))));
REVOKE INSERT, UPDATE, DELETE ON public.senti_journal_revisions FROM authenticated, anon;

-- 4. Setup notes: the note time is the moment it was written.
DROP TRIGGER IF EXISTS pin_created_at ON public.email_setup_notes;
CREATE TRIGGER pin_created_at BEFORE INSERT OR UPDATE ON public.email_setup_notes
  FOR EACH ROW EXECUTE FUNCTION public.pin_created_at();

-- 5. The Dot.: publication date is stamped on first publish and kept afterwards.
CREATE OR REPLACE FUNCTION public.guard_dot_issue_published_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.published_at := CASE WHEN NEW.status = 'published' THEN now() ELSE NULL END;
    ELSIF NEW.status = 'published' THEN
      NEW.published_at := coalesce(OLD.published_at, now());
    ELSE
      NEW.published_at := OLD.published_at;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_dot_issue_published_at() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_dot_issue_published_at ON public.dot_issues;
CREATE TRIGGER guard_dot_issue_published_at BEFORE INSERT OR UPDATE ON public.dot_issues
  FOR EACH ROW EXECUTE FUNCTION public.guard_dot_issue_published_at();