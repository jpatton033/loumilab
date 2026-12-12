CREATE TABLE public.spaces_builds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id uuid NOT NULL REFERENCES public.spaces_apps(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.spaces_workspaces(id) ON DELETE CASCADE,
  requested_by uuid,
  source_version_id uuid REFERENCES public.spaces_versions(id) ON DELETE SET NULL,
  result_version_id uuid REFERENCES public.spaces_versions(id) ON DELETE SET NULL,
  source_kind text NOT NULL DEFAULT 'zip' CHECK (source_kind IN ('zip','github')),
  repo text, branch text, commit_sha text, root_dir text,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  provider text NOT NULL DEFAULT 'none',
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','validating','awaiting_configuration','awaiting_service','queued','building','validating_artifacts','completed','awaiting_approval','ready','deployed','failed','cancelled')),
  failure text,
  log text[] NOT NULL DEFAULT '{}',
  source_bytes bigint, extracted_bytes bigint, artifact_bytes bigint,
  duration_ms integer, usage jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz, finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.spaces_builds TO authenticated;
GRANT ALL ON public.spaces_builds TO service_role;
ALTER TABLE public.spaces_builds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Viewers of the app read its builds" ON public.spaces_builds FOR SELECT TO authenticated USING (public.spaces_can_view_app(app_id, auth.uid()));
CREATE INDEX spaces_builds_app_idx ON public.spaces_builds(app_id, created_at DESC);
CREATE INDEX spaces_builds_ws_idx ON public.spaces_builds(workspace_id);
CREATE UNIQUE INDEX spaces_builds_one_active ON public.spaces_builds(app_id) WHERE status IN ('received','validating','queued','building','validating_artifacts');

CREATE TABLE public.spaces_build_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id uuid NOT NULL REFERENCES public.spaces_builds(id) ON DELETE CASCADE,
  status text NOT NULL, note text, actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.spaces_build_events TO authenticated;
GRANT ALL ON public.spaces_build_events TO service_role;
ALTER TABLE public.spaces_build_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Viewers read build events" ON public.spaces_build_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.spaces_builds b WHERE b.id = build_id AND public.spaces_can_view_app(b.app_id, auth.uid())));
CREATE INDEX spaces_build_events_build_idx ON public.spaces_build_events(build_id, created_at);
CREATE TRIGGER spaces_build_events_immutable BEFORE UPDATE OR DELETE ON public.spaces_build_events FOR EACH ROW EXECUTE FUNCTION public.spaces_no_update();

CREATE OR REPLACE FUNCTION public.spaces_build_log_status() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.spaces_build_events(build_id, status, note, actor_id) VALUES (NEW.id, NEW.status, NEW.failure, NEW.requested_by);
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER spaces_builds_status_ins AFTER INSERT ON public.spaces_builds FOR EACH ROW EXECUTE FUNCTION public.spaces_build_log_status();
CREATE TRIGGER spaces_builds_status_upd BEFORE UPDATE ON public.spaces_builds FOR EACH ROW EXECUTE FUNCTION public.spaces_build_log_status();

CREATE TABLE public.spaces_github_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.spaces_workspaces(id) ON DELETE CASCADE,
  installation_id bigint NOT NULL,
  account_login text,
  connected_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, installation_id)
);
GRANT ALL ON public.spaces_github_connections TO service_role;
ALTER TABLE public.spaces_github_connections ENABLE ROW LEVEL SECURITY;
CREATE INDEX spaces_github_connections_ws_idx ON public.spaces_github_connections(workspace_id);