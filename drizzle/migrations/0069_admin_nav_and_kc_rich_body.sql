CREATE TABLE public.admin_nav_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  layout jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_nav_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own nav prefs select" ON public.admin_nav_preferences FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own nav prefs insert" ON public.admin_nav_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.is_staff((select auth.uid()))));
CREATE POLICY "Own nav prefs update" ON public.admin_nav_preferences FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own nav prefs delete" ON public.admin_nav_preferences FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.admin_nav_defaults (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  layout jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_nav_defaults ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.is_super_admin(_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_uid, 'admin') OR public.has_admin_role(_uid, 'super_admin');
$$;
REVOKE EXECUTE ON FUNCTION public.is_super_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, service_role;
CREATE POLICY "Staff read nav defaults" ON public.admin_nav_defaults FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Super insert nav defaults" ON public.admin_nav_defaults FOR INSERT TO authenticated WITH CHECK ((select public.is_super_admin((select auth.uid()))));
CREATE POLICY "Super update nav defaults" ON public.admin_nav_defaults FOR UPDATE TO authenticated USING ((select public.is_super_admin((select auth.uid())))) WITH CHECK ((select public.is_super_admin((select auth.uid()))));

CREATE OR REPLACE FUNCTION public.audit_nav_defaults() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  INSERT INTO public.audit_logs(actor_id, actor_role, action, target_type, target_id, old_value, new_value)
  VALUES (auth.uid(), 'super_admin', 'admin_nav.defaults_updated', 'admin_nav_defaults', '1',
          CASE WHEN TG_OP = 'UPDATE' THEN OLD.layout END, NEW.layout);
  RETURN NEW;
END $$;
CREATE TRIGGER audit_nav_defaults BEFORE INSERT OR UPDATE ON public.admin_nav_defaults
FOR EACH ROW EXECUTE FUNCTION public.audit_nav_defaults();

ALTER TABLE public.kc_articles
  ADD COLUMN body_format text NOT NULL DEFAULT 'markdown',
  ADD COLUMN body_doc jsonb;
CREATE OR REPLACE FUNCTION public.kc_body_format_check() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.body_format NOT IN ('markdown','rich_v1') THEN RAISE EXCEPTION 'invalid body_format'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER kc_body_format_check BEFORE INSERT OR UPDATE ON public.kc_articles
FOR EACH ROW EXECUTE FUNCTION public.kc_body_format_check();