# Senti Adaptive Learning & World Model (SENTI-004)

Builds on the existing Studio (Explore, Library, Research, Models, Experiments, Evaluations, World Events, Context Lens). No new top-level navigation, no public-site redesign, no paid AI, no GPU.

## 1. Audit first
- Confirm what actually works today: rules engine (senti-rules-0.1 / senti-core-0.1), Date Intelligence, World Events Index, Context Lens, relationship history, Models page.
- Confirm the Senti build is clean (an earlier type-check message was inconsistent).
- Results go into the final report, with each part marked Operational, Experimental or Planned.

## 2. World Model layer (an extension of relational memory, not a new system)
- Every relationship gets one of six labels: Recorded statement, Verified historical, Inferred, Hypothesis, Conflicting, Unknown. It also keeps its origin, evidence, time span and status.
- Approved World Events and source dates feed into it. Events that are only close in time are never labeled as causes.
- On screen it is a "World Model" view inside Research, with filters by kind, time and evidence.

## 3. Hypotheses
- A rules-based proposer suggests candidates, for example "these sources mention the same event, person or movement." Each candidate says why it was proposed, what evidence supports it, what other explanations exist, and what evidence is still missing.
- Researchers can Accept, Reject, Qualify or Request evaluation. Every decision is kept as a new version, never overwritten.
- Hypotheses always look different from documented facts.

## 4. Feedback to training examples
- Researchers can confirm or reject a link, correct an entity, flag a date error, or add evidence. Feedback is stored apart from the sources, with the reviewer, time, reason and evidence.
- A review queue turns approved feedback into labeled pairs. Each pair gets one of four labels: documented, thematic, time/place-only, or none.
- Pairs are kept as versioned datasets locked into training, validation and held-out test sets. Test pairs can never be used for training.
- Nothing retrains automatically.

## 5. senti-learn-0.1 (real, small, honest)
- Decision (tell me if you prefer otherwise): train a very small, interpretable classifier inside the existing backend, using simple text-overlap, entity, date and event features. Training costs nothing and takes seconds.
- Alongside it: export formats and an API contract so an external Python service can plug in later.
- Training only runs when a dataset version has enough reviewed labels (at least 40 per class). Otherwise the screen shows "insufficient data" and nothing is faked.
- Every model version is kept with its weights, dataset version, settings, processing time and size.
- The engine is marked Operational only after a real trained model passes its held-out test.

## 6. Predictions and SENTI-004
- Predictions return candidate links with the method, model version and evidence. Scores are labeled "uncalibrated" unless calibration has actually been measured.
- Create the SENTI-004 experiment "Learning Historical Relationships." It compares rules, memory retrieval and the trained model on the same held-out set, measuring accuracy, precision, recall, false positives, evidence attribution and cost. It includes negative pairs that share a period but have no real link.
- Results are recorded only from real runs. Starter pairs come from the existing April 1968 material and the 1967–1969 window, but they stay unlabeled until a human reviews them.

## 7. Learning history
- The research history gets two separate streams: "Knowledge updates" (memory changes) and "Model learning" (trained versions with before/after metrics from real evaluations). There are no illustrative charts.

## 8. Limits kept
- The public Lab and homepage stay unchanged. There are no personality or consciousness features.
- The final report covers the 10 items the brief requires and clearly separates what was built, what is experimental, and what is longer-term.

## Technical details
- Migration: add `kind` and `temporal_scope` to relations; new tables `senti_hypotheses` and `senti_hypothesis_versions`, `senti_feedback`, `senti_pair_examples` (with split and label), `senti_predictions`, and `senti_model_versions` (weights as jsonb plus metrics). All are researcher-only through `senti_is_researcher`, with grants, and history is append-only.
- Pure rules go in `supabase/functions/_shared/sentiLearn.ts`: features, the hypothesis proposer, logistic-regression training and inference, the split guard and metrics. Unit tests check that the split guard blocks test leakage, that the minimum-label gate works, and that metrics are computed correctly.
- New actions in `senti-studio` (for example `learn.ts`): propose_hypotheses, decide_hypothesis, submit_feedback, promote_feedback, train_model, evaluate, predict, export_dataset.
- UI: extend the existing Studio pages Research, Models (Learning.tsx), Experiments and Evaluations. Record the rule in `src/pages/senti/AGENTS.md`.
- Seed the SENTI-004 experiment and the engine row `senti-learn-0.1` with status planned.
