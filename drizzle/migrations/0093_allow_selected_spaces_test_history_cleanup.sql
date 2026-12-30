CREATE OR REPLACE FUNCTION public.spaces_no_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' AND TG_TABLE_NAME = 'spaces_config_events' AND pg_trigger_depth() > 1
    AND (to_jsonb(OLD)->>'app_id') IN (
      'a91cf275-d174-4204-9cc2-d8a113182267','8d36a671-ebb4-4545-94cc-0a1f1b57c3bb',
      '831baf3f-5072-4cce-b974-6459f9f5447e','9556c9e4-99f1-4e48-b1ce-00d8920d9e95',
      '24f8da72-40e6-423b-8b06-3866385ea293','2a34d572-a440-4577-8b44-f57a35a3d18f',
      '157357de-5afb-428a-a238-2fcc12019496')
    AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id IN (
      'bb2d844c-dfba-45ce-bc4a-c2e6f883e990','9d126510-aecc-4d31-9460-719863c99136','9e096c0f-cc7d-4c1f-86e0-0a7108af4f02'))
  THEN RETURN OLD; END IF;
  RAISE EXCEPTION 'History entries cannot be changed';
END $$;