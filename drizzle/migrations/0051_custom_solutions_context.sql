ALTER TYPE public.custom_lead_status ADD VALUE IF NOT EXISTS 'under_review';
ALTER TYPE public.custom_lead_status ADD VALUE IF NOT EXISTS 'requirements';
ALTER TYPE public.custom_lead_status ADD VALUE IF NOT EXISTS 'awaiting_approval';
ALTER TYPE public.custom_lead_status ADD VALUE IF NOT EXISTS 'closed';

ALTER TABLE public.custom_project_leads
  ADD COLUMN IF NOT EXISTS source_page text,
  ADD COLUMN IF NOT EXISTS source_product text,
  ADD COLUMN IF NOT EXISTS source_module text,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS request_kind text NOT NULL DEFAULT 'custom_development',
  ADD COLUMN IF NOT EXISTS desired_outcome text,
  ADD COLUMN IF NOT EXISTS reusable_candidate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS merchant_id uuid;
ALTER TABLE public.custom_project_leads ALTER COLUMN business_name SET DEFAULT '';
ALTER TABLE public.custom_project_leads ALTER COLUMN build_goal SET DEFAULT '';
ALTER TABLE public.custom_project_leads ADD CONSTRAINT custom_project_leads_kind_chk
  CHECK (request_kind IN ('custom_development','integration','reusable_module','managed_service','feature_request'));
CREATE INDEX IF NOT EXISTS custom_project_leads_merchant_idx ON public.custom_project_leads (merchant_id);

CREATE OR REPLACE FUNCTION public.custom_lead_prepare()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN
    NEW.merchant_id := (SELECT id FROM public.merchants WHERE owner_id = auth.uid() ORDER BY created_at LIMIT 1);
    NEW.reusable_candidate := false;
    IF NEW.request_kind NOT IN ('custom_development','integration','managed_service') THEN
      NEW.request_kind := 'custom_development';
    END IF;
  END IF;
  NEW.source_page := left(NEW.source_page, 120);
  NEW.source_product := left(NEW.source_product, 40);
  NEW.source_module := left(NEW.source_module, 40);
  NEW.category := left(NEW.category, 60);
  NEW.desired_outcome := left(NEW.desired_outcome, 4000);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS custom_lead_prepare ON public.custom_project_leads;
CREATE TRIGGER custom_lead_prepare BEFORE INSERT ON public.custom_project_leads
  FOR EACH ROW EXECUTE FUNCTION public.custom_lead_prepare();

CREATE TABLE public.feature_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  merchant_id uuid,
  source_module text,
  problem text NOT NULL CHECK (char_length(problem) BETWEEN 3 AND 4000),
  needed text CHECK (char_length(needed) <= 4000),
  current_process text CHECK (char_length(current_process) <= 4000),
  existing_software text CHECK (char_length(existing_software) <= 2000),
  desired_outcome text CHECK (char_length(desired_outcome) <= 4000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','under_review','planned','reusable_candidate','closed')),
  internal_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.feature_requests TO authenticated;
GRANT ALL ON public.feature_requests TO service_role;
ALTER TABLE public.feature_requests ENABLE ROW LEVEL SECURITY;
CREATE INDEX feature_requests_user_idx ON public.feature_requests (user_id, created_at DESC);
CREATE POLICY "Merchants submit own feature requests" ON public.feature_requests FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND status = 'new' AND internal_notes IS NULL);
CREATE POLICY "Owners and staff read feature requests" ON public.feature_requests FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff update feature requests" ON public.feature_requests FOR UPDATE TO authenticated
  USING ((select public.is_staff((select auth.uid())))) WITH CHECK ((select public.is_staff((select auth.uid()))));

CREATE OR REPLACE FUNCTION public.feature_request_prepare()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.merchant_id := (SELECT id FROM public.merchants WHERE owner_id = NEW.user_id ORDER BY created_at LIMIT 1);
  NEW.source_module := left(NEW.source_module, 40);
  IF NOT public.check_and_increment_rate_limit('feature_req:' || NEW.user_id::text, 10, 86400) THEN
    RAISE EXCEPTION 'Rate limit reached. Please try again tomorrow.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER feature_request_prepare BEFORE INSERT ON public.feature_requests
  FOR EACH ROW EXECUTE FUNCTION public.feature_request_prepare();