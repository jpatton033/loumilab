CREATE OR REPLACE FUNCTION public.sites_extend_trial(_trial uuid, _days integer, _reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _days < 1 OR _days > 14 OR coalesce(length(trim(_reason)),0) < 3 THEN RAISE EXCEPTION 'Give 1-14 days and a reason'; END IF;
  UPDATE public.sites_trials SET ends_at = ends_at + make_interval(days => _days), extended_by = auth.uid(),
    extension_reason = _reason WHERE id = _trial AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Only an active trial can be extended'; END IF;
  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, new_value, reason)
  VALUES (auth.uid(), 'sites_trial_extended', 'sites_trial', _trial::text, jsonb_build_object('days', _days), _reason);
END $$;
REVOKE EXECUTE ON FUNCTION public.sites_extend_trial(uuid, integer, text) FROM public, anon;