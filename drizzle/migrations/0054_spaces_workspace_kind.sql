ALTER TABLE public.spaces_workspaces ADD COLUMN kind text NOT NULL DEFAULT 'personal';
CREATE OR REPLACE FUNCTION public.spaces_workspace_kind_check() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.kind NOT IN ('personal','team','organization') THEN RAISE EXCEPTION 'Invalid workspace kind'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER spaces_workspace_kind_check BEFORE INSERT OR UPDATE OF kind ON public.spaces_workspaces FOR EACH ROW EXECUTE FUNCTION public.spaces_workspace_kind_check();
COMMENT ON COLUMN public.spaces_workspaces.kind IS 'personal | team | organization. Foundation for Spaces Teams/Enterprise; personal users never need an organization.';