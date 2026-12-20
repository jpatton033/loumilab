CREATE OR REPLACE FUNCTION public.email_setup_guard_client_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  -- Direct updates from a signed-in session may only touch the checklist.
  -- Server-side actions (no signed-in user) keep full control.
  IF auth.uid() IS NOT NULL
     AND (to_jsonb(NEW) - 'checklist' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'checklist' - 'updated_at') THEN
    RAISE EXCEPTION 'Only the checklist can be changed here' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS email_setup_client_update_guard ON public.email_setup_requests;
CREATE TRIGGER email_setup_client_update_guard
BEFORE UPDATE ON public.email_setup_requests
FOR EACH ROW EXECUTE FUNCTION public.email_setup_guard_client_update();