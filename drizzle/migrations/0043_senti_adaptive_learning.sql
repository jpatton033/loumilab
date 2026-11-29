ALTER TABLE public.senti_relations ADD COLUMN IF NOT EXISTS world_kind text NOT NULL DEFAULT 'unknown', ADD COLUMN IF NOT EXISTS temporal_scope jsonb;
UPDATE public.senti_relations SET world_kind = CASE WHEN contradict > support THEN 'conflicting' WHEN kind='fact' THEN 'recorded' WHEN kind='inferred' THEN 'inferred' WHEN kind='hypothesis' THEN 'hypothesis' ELSE 'unknown' END;
ALTER TABLE public.senti_relations ADD CONSTRAINT senti_relations_world_kind_chk CHECK (world_kind IN ('recorded','verified','inferred','hypothesis','conflicting','unknown'));

CREATE TABLE public.senti_hypotheses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exploration_id uuid,
  statement text NOT NULL,
  rationale text NOT NULL,
  supporting jsonb NOT NULL DEFAULT '[]',
  alternatives jsonb NOT NULL DEFAULT '[]',
  missing_evidence text,
  source_ids uuid[] NOT NULL DEFAULT '{}',
  method text NOT NULL DEFAULT 'senti-learn-proposer-0.1',
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','accepted','rejected','qualified','needs_evaluation')),
  version integer NOT NULL DEFAULT 1,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX senti_hypotheses_dedupe ON public.senti_hypotheses (exploration_id, statement);
CREATE TABLE public.senti_hypothesis_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hypothesis_id uuid NOT NULL REFERENCES public.senti_hypotheses(id) ON DELETE CASCADE,
  version integer NOT NULL,
  decision text NOT NULL,
  note text,
  snapshot jsonb NOT NULL,
  decided_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.senti_hypothesis_versions (hypothesis_id, version);

CREATE TABLE public.senti_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('relation','hypothesis','prediction','pair')),
  target_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('confirm','reject','entity_correction','temporal_error','add_evidence')),
  rationale text NOT NULL,
  evidence jsonb NOT NULL DEFAULT '[]',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  created_by uuid NOT NULL,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.senti_feedback (status, created_at DESC);

CREATE TABLE public.senti_pair_examples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  a_text text NOT NULL,
  b_text text NOT NULL,
  a_ref jsonb NOT NULL DEFAULT '{}',
  b_ref jsonb NOT NULL DEFAULT '{}',
  label text CHECK (label IN ('documented','thematic','temporal_only','none')),
  split text CHECK (split IN ('train','validation','test')),
  evidence text,
  origin text NOT NULL DEFAULT 'researcher',
  feedback_id uuid REFERENCES public.senti_feedback(id),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.senti_pair_examples (split, label);
CREATE INDEX ON public.senti_pair_examples (feedback_id);

-- Splits are assigned once and can never move (prevents test leakage).
CREATE OR REPLACE FUNCTION public.senti_pair_split_lock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.split IS NOT NULL AND NEW.split IS DISTINCT FROM OLD.split THEN
    RAISE EXCEPTION 'Pair split is locked once assigned';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER senti_pair_split_lock BEFORE UPDATE ON public.senti_pair_examples FOR EACH ROW EXECUTE FUNCTION public.senti_pair_split_lock();

CREATE TABLE public.senti_model_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engine_version text NOT NULL,
  version integer NOT NULL,
  algorithm text NOT NULL,
  features text[] NOT NULL,
  weights jsonb NOT NULL,
  training_config jsonb NOT NULL DEFAULT '{}',
  example_ids jsonb NOT NULL,
  metrics jsonb NOT NULL DEFAULT '{}',
  train_ms integer,
  size_bytes integer,
  status text NOT NULL DEFAULT 'trained' CHECK (status IN ('trained','evaluated','failed_evaluation','retired')),
  limitations text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (engine_version, version)
);

CREATE TABLE public.senti_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_version_id uuid REFERENCES public.senti_model_versions(id),
  method text NOT NULL,
  input jsonb NOT NULL,
  output jsonb NOT NULL,
  ms integer,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.senti_predictions (model_version_id);

GRANT SELECT ON public.senti_hypotheses, public.senti_hypothesis_versions, public.senti_feedback, public.senti_pair_examples, public.senti_model_versions, public.senti_predictions TO authenticated;
GRANT ALL ON public.senti_hypotheses, public.senti_hypothesis_versions, public.senti_feedback, public.senti_pair_examples, public.senti_model_versions, public.senti_predictions TO service_role;

ALTER TABLE public.senti_hypotheses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senti_hypothesis_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senti_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senti_pair_examples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senti_model_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senti_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "researchers read" ON public.senti_hypotheses FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE POLICY "researchers read" ON public.senti_hypothesis_versions FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE POLICY "researchers read" ON public.senti_feedback FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE POLICY "researchers read" ON public.senti_pair_examples FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE POLICY "researchers read" ON public.senti_model_versions FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));
CREATE POLICY "researchers read" ON public.senti_predictions FOR SELECT TO authenticated USING ((select public.senti_is_researcher((select auth.uid()))));

UPDATE public.senti_engine_versions SET description = 'Small trained relationship classifier (documented / thematic / time-place only / none). Planned until a real trained version passes its held-out test.' WHERE id = 'senti-learn-0.1';

INSERT INTO public.senti_experiments (name, hypothesis, description, category, engine_version, config, criteria, status)
SELECT 'SENTI-004 — Learning Historical Relationships',
 'Can Senti learn relationship patterns from a collection of historical sources and apply those patterns accurately to previously unseen materials, outperforming deterministic baselines without producing unsupported historical connections?',
 'Compares rules, structured memory retrieval and senti-learn-0.1 on the same held-out reviewed source pairs (April 1968, 1967–1969 window), including negative pairs that share a period but no documented link. Follow-up: retrain with approved feedback and compare versions.',
 'generalization', 'senti-learn-0.1', '{"suite":"senti-004"}'::jsonb,
 'Macro-F1 above the rules baseline on held-out pairs with no increase in false-positive links on negative pairs.', 'draft'
WHERE NOT EXISTS (SELECT 1 FROM public.senti_experiments WHERE config->>'suite' = 'senti-004');