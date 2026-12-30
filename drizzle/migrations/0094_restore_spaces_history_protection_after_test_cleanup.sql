CREATE OR REPLACE FUNCTION public.spaces_no_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'History entries cannot be changed'; END $$;