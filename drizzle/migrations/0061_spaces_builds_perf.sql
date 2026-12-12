CREATE INDEX spaces_builds_src_ver_idx ON public.spaces_builds(source_version_id);
CREATE INDEX spaces_builds_res_ver_idx ON public.spaces_builds(result_version_id);
ALTER POLICY "Viewers of the app read its builds" ON public.spaces_builds USING (public.spaces_can_view_app(app_id, (select auth.uid())));
ALTER POLICY "Viewers read build events" ON public.spaces_build_events USING (EXISTS (SELECT 1 FROM public.spaces_builds b WHERE b.id = build_id AND public.spaces_can_view_app(b.app_id, (select auth.uid()))));