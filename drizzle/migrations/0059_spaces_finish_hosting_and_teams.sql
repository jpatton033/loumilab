-- Apps: retirement
ALTER TABLE public.spaces_apps ADD COLUMN IF NOT EXISTS retired_at timestamptz, ADD COLUMN IF NOT EXISTS purge_after timestamptz;
-- Workspaces: optional deploy approvals
ALTER TABLE public.spaces_workspaces ADD COLUMN IF NOT EXISTS require_approval boolean NOT NULL DEFAULT false;
-- Versions: dependency report + approval state
ALTER TABLE public.spaces_versions
  ADD COLUMN IF NOT EXISTS deps jsonb,
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS approval_decided_by uuid,
  ADD COLUMN IF NOT EXISTS approval_decided_at timestamptz;
ALTER TABLE public.spaces_versions ADD CONSTRAINT spaces_versions_approval_check CHECK (approval_status IN ('none','pending','approved','rejected'));

-- Passport history can't be edited
CREATE OR REPLACE FUNCTION public.spaces_no_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'History entries cannot be changed'; END $$;
CREATE TRIGGER spaces_passport_immutable BEFORE UPDATE ON public.spaces_passport_events FOR EACH ROW EXECUTE FUNCTION public.spaces_no_update();

-- Workspace activity (append-only)
CREATE TABLE public.spaces_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.spaces_workspaces(id) ON DELETE CASCADE,
  app_id uuid,
  kind text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.spaces_activity TO authenticated;
GRANT ALL ON public.spaces_activity TO service_role;
ALTER TABLE public.spaces_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY act_select ON public.spaces_activity FOR SELECT TO authenticated USING (public.spaces_role_rank(workspace_id, (select auth.uid())) >= 3);
CREATE INDEX spaces_activity_ws_idx ON public.spaces_activity (workspace_id, created_at DESC);
CREATE TRIGGER spaces_activity_immutable BEFORE UPDATE ON public.spaces_activity FOR EACH ROW EXECUTE FUNCTION public.spaces_no_update();

CREATE OR REPLACE FUNCTION public.spaces_activity_from_passport() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.spaces_activity(workspace_id, app_id, kind, detail, actor_id)
  VALUES (NEW.workspace_id, NEW.app_id, NEW.kind, COALESCE(NEW.detail,'{}'::jsonb) || jsonb_build_object('app', (SELECT name FROM public.spaces_apps WHERE id = NEW.app_id)), NEW.actor_id);
  RETURN NEW;
END $$;
CREATE TRIGGER spaces_passport_to_activity AFTER INSERT ON public.spaces_passport_events FOR EACH ROW EXECUTE FUNCTION public.spaces_activity_from_passport();

CREATE OR REPLACE FUNCTION public.spaces_activity_from_members() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.spaces_activity(workspace_id, kind, detail, actor_id) VALUES (NEW.workspace_id, 'member_added', jsonb_build_object('email', NEW.email, 'role', NEW.role), auth.uid());
  ELSIF TG_OP = 'UPDATE' AND NEW.role <> OLD.role THEN
    INSERT INTO public.spaces_activity(workspace_id, kind, detail, actor_id) VALUES (NEW.workspace_id, 'role_changed', jsonb_build_object('email', NEW.email, 'from', OLD.role, 'to', NEW.role), auth.uid());
  ELSIF TG_OP = 'DELETE' AND EXISTS (SELECT 1 FROM public.spaces_workspaces WHERE id = OLD.workspace_id) THEN
    INSERT INTO public.spaces_activity(workspace_id, kind, detail, actor_id) VALUES (OLD.workspace_id, 'member_removed', jsonb_build_object('email', OLD.email, 'role', OLD.role), auth.uid());
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE TRIGGER spaces_members_activity AFTER INSERT OR UPDATE OR DELETE ON public.spaces_members FOR EACH ROW EXECUTE FUNCTION public.spaces_activity_from_members();

-- Daily usage
CREATE TABLE public.spaces_usage_daily (
  app_id uuid NOT NULL REFERENCES public.spaces_apps(id) ON DELETE CASCADE,
  day date NOT NULL,
  requests bigint NOT NULL DEFAULT 0,
  bytes bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (app_id, day)
);
GRANT SELECT ON public.spaces_usage_daily TO authenticated;
GRANT ALL ON public.spaces_usage_daily TO service_role;
ALTER TABLE public.spaces_usage_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY usage_select ON public.spaces_usage_daily FOR SELECT TO authenticated USING (public.spaces_can_view_app(app_id, (select auth.uid())));

-- Ownership transfers
CREATE TABLE public.spaces_app_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id uuid NOT NULL REFERENCES public.spaces_apps(id) ON DELETE CASCADE,
  from_workspace_id uuid NOT NULL REFERENCES public.spaces_workspaces(id) ON DELETE CASCADE,
  to_workspace_id uuid NOT NULL REFERENCES public.spaces_workspaces(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','cancelled')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.spaces_app_transfers TO authenticated;
GRANT ALL ON public.spaces_app_transfers TO service_role;
ALTER TABLE public.spaces_app_transfers ENABLE ROW LEVEL SECURITY;
CREATE POLICY transfer_select ON public.spaces_app_transfers FOR SELECT TO authenticated USING (
  public.spaces_role_rank(from_workspace_id, (select auth.uid())) >= 3 OR public.spaces_role_rank(to_workspace_id, (select auth.uid())) >= 3);
CREATE INDEX spaces_transfers_app_idx ON public.spaces_app_transfers (app_id);
CREATE INDEX spaces_transfers_from_idx ON public.spaces_app_transfers (from_workspace_id);
CREATE INDEX spaces_transfers_to_idx ON public.spaces_app_transfers (to_workspace_id);
CREATE UNIQUE INDEX spaces_transfers_one_pending ON public.spaces_app_transfers (app_id) WHERE status = 'pending';

-- App guard: allow workspace change only inside an accepted transfer
CREATE OR REPLACE FUNCTION public.spaces_app_guard()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.id <> OLD.id OR NEW.created_by <> OLD.created_by OR NEW.created_at <> OLD.created_at THEN
      RAISE EXCEPTION 'Immutable app fields'; END IF;
    IF NEW.workspace_id <> OLD.workspace_id AND current_setting('spaces.transfer', true) IS DISTINCT FROM 'on' THEN
      RAISE EXCEPTION 'Apps move only through an accepted transfer'; END IF;
    IF NEW.current_version_id IS DISTINCT FROM OLD.current_version_id AND auth.role() <> 'service_role' THEN
      RAISE EXCEPTION 'Versions change only through deploy'; END IF;
    IF NEW.slug <> OLD.slug AND OLD.current_version_id IS NOT NULL AND auth.role() <> 'service_role' AND current_setting('spaces.purge', true) IS DISTINCT FROM 'on' THEN
      RAISE EXCEPTION 'Address cannot change after the first deploy'; END IF;
    IF (NEW.retired_at IS DISTINCT FROM OLD.retired_at OR NEW.purge_after IS DISTINCT FROM OLD.purge_after) AND auth.role() <> 'service_role' AND current_setting('spaces.purge', true) IS DISTINCT FROM 'on' THEN
      RAISE EXCEPTION 'Retirement changes only through Spaces'; END IF;
    IF OLD.retired_at IS NOT NULL AND NEW.retired_at IS NOT NULL AND NEW.status <> OLD.status AND auth.role() <> 'service_role' THEN
      RAISE EXCEPTION 'Restore a retired app from its settings'; END IF;
    NEW.updated_at := now();
    IF NEW.workspace_id = OLD.workspace_id THEN
    INSERT INTO public.spaces_passport_events(app_id, workspace_id, kind, detail, actor_id)
    VALUES (NEW.id, NEW.workspace_id, 'updated', jsonb_build_object(
      'name', CASE WHEN NEW.name <> OLD.name THEN NEW.name END,
      'visibility', CASE WHEN NEW.visibility <> OLD.visibility THEN NEW.visibility END,
      'status', CASE WHEN NEW.status <> OLD.status THEN NEW.status END,
      'version', CASE WHEN NEW.current_version_id IS DISTINCT FROM OLD.current_version_id THEN NEW.current_version_id END), auth.uid());
    END IF;
  ELSE
    INSERT INTO public.spaces_passport_events(app_id, workspace_id, kind, detail, actor_id)
    VALUES (NEW.id, NEW.workspace_id, 'created', jsonb_build_object('name', NEW.name, 'slug', NEW.slug, 'built_with', NEW.built_with), auth.uid());
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.spaces_request_transfer(_app uuid, _to uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.spaces_apps; _id uuid; _uid uuid := auth.uid();
BEGIN
  SELECT * INTO a FROM public.spaces_apps WHERE id = _app;
  IF a.id IS NULL THEN RAISE EXCEPTION 'App not found'; END IF;
  IF public.spaces_role_rank(a.workspace_id, _uid) < 3 THEN RAISE EXCEPTION 'Only owners and administrators can transfer an app'; END IF;
  IF public.spaces_role_rank(_to, _uid) < 3 THEN RAISE EXCEPTION 'You can only transfer to a workspace you manage'; END IF;
  IF _to = a.workspace_id THEN RAISE EXCEPTION 'The app is already in that workspace'; END IF;
  IF a.retired_at IS NOT NULL THEN RAISE EXCEPTION 'Restore the app before transferring it'; END IF;
  INSERT INTO public.spaces_app_transfers(app_id, from_workspace_id, to_workspace_id, requested_by) VALUES (_app, a.workspace_id, _to, _uid) RETURNING id INTO _id;
  INSERT INTO public.spaces_passport_events(app_id, workspace_id, kind, detail, actor_id)
  VALUES (_app, a.workspace_id, 'transfer_requested', jsonb_build_object('to', (SELECT name FROM public.spaces_workspaces WHERE id = _to)), _uid);
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.spaces_decide_transfer(_transfer uuid, _accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.spaces_app_transfers; _uid uuid := auth.uid();
BEGIN
  SELECT * INTO t FROM public.spaces_app_transfers WHERE id = _transfer FOR UPDATE;
  IF t.id IS NULL OR t.status <> 'pending' THEN RAISE EXCEPTION 'This transfer is no longer pending'; END IF;
  IF NOT _accept AND public.spaces_role_rank(t.from_workspace_id, _uid) >= 3 AND public.spaces_role_rank(t.to_workspace_id, _uid) < 4 THEN
    UPDATE public.spaces_app_transfers SET status = 'cancelled', decided_by = _uid, decided_at = now() WHERE id = t.id;
    INSERT INTO public.spaces_passport_events(app_id, workspace_id, kind, detail, actor_id) VALUES (t.app_id, t.from_workspace_id, 'transfer_cancelled', '{}'::jsonb, _uid);
    RETURN;
  END IF;
  IF public.spaces_role_rank(t.to_workspace_id, _uid) < 4 THEN RAISE EXCEPTION 'Only the receiving workspace owner can decide'; END IF;
  IF NOT _accept THEN
    UPDATE public.spaces_app_transfers SET status = 'declined', decided_by = _uid, decided_at = now() WHERE id = t.id;
    INSERT INTO public.spaces_passport_events(app_id, workspace_id, kind, detail, actor_id) VALUES (t.app_id, t.from_workspace_id, 'transfer_declined', '{}'::jsonb, _uid);
    RETURN;
  END IF;
  PERFORM set_config('spaces.transfer', 'on', true);
  UPDATE public.spaces_apps SET workspace_id = t.to_workspace_id WHERE id = t.app_id;
  PERFORM set_config('spaces.transfer', 'off', true);
  UPDATE public.spaces_app_transfers SET status = 'accepted', decided_by = _uid, decided_at = now() WHERE id = t.id;
  INSERT INTO public.spaces_passport_events(app_id, workspace_id, kind, detail, actor_id)
  VALUES (t.app_id, t.to_workspace_id, 'transferred', jsonb_build_object(
    'from', (SELECT name FROM public.spaces_workspaces WHERE id = t.from_workspace_id),
    'to', (SELECT name FROM public.spaces_workspaces WHERE id = t.to_workspace_id)), _uid);
  INSERT INTO public.spaces_activity(workspace_id, app_id, kind, detail, actor_id)
  VALUES (t.from_workspace_id, t.app_id, 'transferred_out', jsonb_build_object('to', (SELECT name FROM public.spaces_workspaces WHERE id = t.to_workspace_id)), _uid);
END $$;
REVOKE ALL ON FUNCTION public.spaces_request_transfer(uuid, uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.spaces_decide_transfer(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.spaces_request_transfer(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.spaces_decide_transfer(uuid, boolean) TO authenticated;

-- Create a workspace of a chosen kind
CREATE OR REPLACE FUNCTION public.spaces_create_workspace(_name text, _kind text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF _kind NOT IN ('personal','team','organization') THEN RAISE EXCEPTION 'Unknown workspace type'; END IF;
  _id := public.spaces_create_workspace(_name);
  UPDATE public.spaces_workspaces SET kind = _kind WHERE id = _id;
  RETURN _id;
END $$;
REVOKE ALL ON FUNCTION public.spaces_create_workspace(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.spaces_create_workspace(text, text) TO authenticated;

-- After the 30-day hold, release the address of retired apps (versions and export stay)
CREATE OR REPLACE FUNCTION public.spaces_release_retired() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  PERFORM set_config('spaces.purge', 'on', true);
  UPDATE public.spaces_apps SET slug = 'retired-' || replace(id::text, '-', ''), purge_after = NULL
  WHERE retired_at IS NOT NULL AND purge_after IS NOT NULL AND purge_after <= now();
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.spaces_release_retired() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spaces_release_retired() TO service_role;