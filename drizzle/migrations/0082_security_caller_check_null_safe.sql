CREATE OR REPLACE FUNCTION public.caller_may_check_user(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(
    coalesce(auth.jwt() ->> 'role', '') NOT IN ('anon', 'authenticated')
      OR coalesce(_uid = auth.uid(), false)
      OR (auth.uid() IS NOT NULL AND coalesce(public.is_staff(auth.uid()), false)),
    false)
$$;
REVOKE ALL ON FUNCTION public.caller_may_check_user(uuid) FROM PUBLIC, anon, authenticated;