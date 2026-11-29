ALTER TABLE public.senti_sources DROP CONSTRAINT IF EXISTS senti_sources_kind_check;
ALTER TABLE public.senti_sources ADD CONSTRAINT senti_sources_kind_check CHECK (kind = ANY (ARRAY['text','pdf','docx','txt','markdown','link','audio','video','image']));
ALTER TABLE public.senti_sources
  ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT 'document',
  ADD COLUMN IF NOT EXISTS processing_status text NOT NULL DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS duration_ms integer,
  ADD COLUMN IF NOT EXISTS mime text,
  ADD COLUMN IF NOT EXISTS bytes bigint,
  ADD COLUMN IF NOT EXISTS perspective_note text;
ALTER TABLE public.senti_sources ADD CONSTRAINT senti_sources_media_type_check CHECK (media_type IN ('document','audio','video','image'));
ALTER TABLE public.senti_sources ADD CONSTRAINT senti_sources_processing_check CHECK (processing_status IN ('uploaded','awaiting_transcript','processing','completed','failed'));
CREATE INDEX IF NOT EXISTS senti_sources_owner_sha_idx ON public.senti_sources (owner_id, sha256);

ALTER TABLE public.senti_relations ADD COLUMN IF NOT EXISTS link_type text, ADD COLUMN IF NOT EXISTS cross_source boolean NOT NULL DEFAULT false;
ALTER TABLE public.senti_relations ADD CONSTRAINT senti_relations_link_type_check CHECK (link_type IS NULL OR link_type IN ('temporal_overlap','thematic_similarity','direct_reference','corroboration','contradiction','documented_historical'));

CREATE TABLE public.senti_source_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.senti_sources(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('created','published','recorded','broadcast','uploaded','described')),
  original_text text NOT NULL DEFAULT '',
  earliest date,
  latest date,
  precision text NOT NULL CHECK (precision IN ('day','month','year','decade','range','unknown')),
  provenance text NOT NULL DEFAULT 'researcher',
  verification text NOT NULL DEFAULT 'unverified' CHECK (verification IN ('unverified','verified','disputed')),
  note text,
  version integer NOT NULL DEFAULT 1,
  superseded_by uuid REFERENCES public.senti_source_dates(id) ON DELETE SET NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.senti_source_dates TO authenticated;
GRANT ALL ON public.senti_source_dates TO service_role;
ALTER TABLE public.senti_source_dates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their source dates" ON public.senti_source_dates FOR SELECT TO authenticated USING (owner_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));
CREATE INDEX senti_source_dates_source_idx ON public.senti_source_dates (source_id);
CREATE INDEX senti_source_dates_owner_idx ON public.senti_source_dates (owner_id);
CREATE INDEX senti_source_dates_superseded_idx ON public.senti_source_dates (superseded_by);
CREATE INDEX senti_source_dates_range_idx ON public.senti_source_dates (earliest, latest);

CREATE TABLE public.senti_world_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  date_text text NOT NULL DEFAULT '',
  earliest date,
  latest date,
  precision text NOT NULL DEFAULT 'day' CHECK (precision IN ('day','month','year','decade','range','unknown')),
  place text,
  scope text NOT NULL DEFAULT 'national' CHECK (scope IN ('local','regional','national','international')),
  categories text[] NOT NULL DEFAULT '{}',
  entities text[] NOT NULL DEFAULT '{}',
  claim_type text NOT NULL DEFAULT 'fact' CHECK (claim_type IN ('fact','interpretation','disputed','incomplete')),
  verification text NOT NULL DEFAULT 'draft' CHECK (verification IN ('draft','approved','rejected')),
  version integer NOT NULL DEFAULT 1,
  approved_by uuid,
  approved_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.senti_world_events TO authenticated;
GRANT ALL ON public.senti_world_events TO service_role;
ALTER TABLE public.senti_world_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Researchers read world events" ON public.senti_world_events FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE INDEX senti_world_events_range_idx ON public.senti_world_events (earliest, latest);
CREATE INDEX senti_world_events_cats_idx ON public.senti_world_events USING gin (categories);

CREATE TABLE public.senti_world_event_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.senti_world_events(id) ON DELETE CASCADE,
  version integer NOT NULL,
  snapshot jsonb NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.senti_world_event_versions TO authenticated;
GRANT ALL ON public.senti_world_event_versions TO service_role;
ALTER TABLE public.senti_world_event_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Researchers read world event history" ON public.senti_world_event_versions FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE INDEX senti_world_event_versions_event_idx ON public.senti_world_event_versions (event_id, version);

CREATE TABLE public.senti_world_event_refs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.senti_world_events(id) ON DELETE CASCADE,
  title text NOT NULL,
  url text,
  institution text,
  rights text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.senti_world_event_refs TO authenticated;
GRANT ALL ON public.senti_world_event_refs TO service_role;
ALTER TABLE public.senti_world_event_refs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Researchers read world event references" ON public.senti_world_event_refs FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE INDEX senti_world_event_refs_event_idx ON public.senti_world_event_refs (event_id);

CREATE TABLE public.senti_event_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exploration_id uuid NOT NULL REFERENCES public.senti_explorations(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.senti_sources(id) ON DELETE CASCADE,
  world_event_id uuid NOT NULL REFERENCES public.senti_world_events(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  link_type text NOT NULL CHECK (link_type IN ('temporal_overlap','thematic_similarity','direct_reference','corroboration','contradiction','documented_historical')),
  reasons text[] NOT NULL DEFAULT '{}',
  decision text NOT NULL CHECK (decision IN ('linked','rejected','qualified')),
  note text,
  evidence uuid[] NOT NULL DEFAULT '{}',
  after_creation boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1,
  superseded_by uuid REFERENCES public.senti_event_links(id) ON DELETE SET NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.senti_event_links TO authenticated;
GRANT ALL ON public.senti_event_links TO service_role;
ALTER TABLE public.senti_event_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their event links" ON public.senti_event_links FOR SELECT TO authenticated USING (owner_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));
CREATE INDEX senti_event_links_expl_idx ON public.senti_event_links (exploration_id);
CREATE INDEX senti_event_links_source_idx ON public.senti_event_links (source_id);
CREATE INDEX senti_event_links_event_idx ON public.senti_event_links (world_event_id);
CREATE INDEX senti_event_links_owner_idx ON public.senti_event_links (owner_id);
CREATE INDEX senti_event_links_superseded_idx ON public.senti_event_links (superseded_by);

CREATE TABLE public.senti_transcript_segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.senti_sources(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  transcript_version integer NOT NULL DEFAULT 1,
  idx integer NOT NULL,
  start_ms integer,
  end_ms integer,
  speaker text,
  text text NOT NULL,
  language text,
  method text NOT NULL DEFAULT 'manual',
  event_id uuid REFERENCES public.senti_events(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.senti_transcript_segments TO authenticated;
GRANT ALL ON public.senti_transcript_segments TO service_role;
ALTER TABLE public.senti_transcript_segments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their transcripts" ON public.senti_transcript_segments FOR SELECT TO authenticated USING (owner_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));
CREATE INDEX senti_transcript_segments_source_idx ON public.senti_transcript_segments (source_id, transcript_version, idx);
CREATE INDEX senti_transcript_segments_owner_idx ON public.senti_transcript_segments (owner_id);
CREATE INDEX senti_transcript_segments_event_idx ON public.senti_transcript_segments (event_id);

CREATE POLICY "Researchers upload own Senti media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'senti-media' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.senti_is_researcher((select auth.uid()))));
CREATE POLICY "Owners read own Senti media" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'senti-media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners delete own Senti media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'senti-media' AND (storage.foldername(name))[1] = (select auth.uid())::text);