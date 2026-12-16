CREATE OR REPLACE FUNCTION public.spaces_grant_official(_app_id uuid, _product text, _ownership_ref text, _responsible text, _note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR NOT public.spaces_can_verify(uid) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF coalesce(trim(_product),'')='' OR coalesce(trim(_ownership_ref),'')='' OR coalesce(trim(_responsible),'')='' OR coalesce(trim(_note),'')='' THEN
    RAISE EXCEPTION 'Product, ownership record, responsible person and note are required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.spaces_apps WHERE id=_app_id) THEN RAISE EXCEPTION 'App not found'; END IF;
  -- Delegated verifiers must be independent of the app; only super admins may designate an app they own or manage.
  IF NOT public.spaces_is_super(uid) AND (
       EXISTS (SELECT 1 FROM public.spaces_apps WHERE id=_app_id AND created_by=uid)
       OR public.spaces_can_manage_app(_app_id, uid)
     ) THEN
    RAISE EXCEPTION 'You cannot verify an app you own or manage. Ask another verifier or a super admin.';
  END IF;
  INSERT INTO public.spaces_official_designations(app_id,product_name,ownership_ref,responsible,note,verified_by,verified_at,revoked_by,revoked_at)
  VALUES (_app_id,trim(_product),trim(_ownership_ref),trim(_responsible),trim(_note),uid,now(),null,null)
  ON CONFLICT (app_id) DO UPDATE SET product_name=excluded.product_name, ownership_ref=excluded.ownership_ref, responsible=excluded.responsible,
    note=excluded.note, verified_by=uid, verified_at=now(), revoked_by=null, revoked_at=null;
  INSERT INTO public.spaces_designation_events(app_id,action,actor_id,note,details) VALUES (_app_id,'granted',uid,_note,jsonb_build_object('product',_product,'ownership_ref',_ownership_ref));
  INSERT INTO public.audit_logs(actor_id,action,target_type,target_id,reason,new_value) VALUES (uid,'spaces.official.grant','spaces_app',_app_id::text,_note,jsonb_build_object('product',_product));
END $function$;