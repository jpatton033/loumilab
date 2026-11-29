# Senti — Time, World Context and Media (SENTI-003)

Expands the private Research Studio without new top-level modules. Explore · Library · Research stays; everything lands inside the existing exploration workspace. Black-and-gold look and public site unchanged. No paid AI, transcription or GPU is turned on.

## What gets built now

**1. Dates on every source (foundation)**
- Each source can hold several separate dates: created, published, recorded, broadcast, uploaded (automatic), plus dates of events it describes.
- Each date keeps the researcher's original wording ("circa 1920", "late 1960s", "between 1935 and 1940"), a searchable earliest/latest range, precision (exact day/month/year/decade/range/unknown), where it came from, and verification status.
- "Unknown" is always allowed. Corrections add a new version; earlier values stay visible in history.
- Add Source asks for the creation/recording date prominently, with an "I don't know" option.

**2. Senti World Events Index**
- Shared, reusable historical records: date or range, place and scope (local / regional / national / international), multiple categories (politics, government, culture and arts, race and civil rights, social movements, economics, labor, science, technology, international affairs, other), description, people/organizations involved, references with rights info.
- Each record is labelled Fact, Interpretation, Disputed or Incomplete, and has a verification status; edits are versioned.
- Researchers add and approve records in the Library. Only approved records appear in Context Lens.
- Starts with a small curated set (about 12 well-documented 1960s US events, each citing Library of Congress / National Archives pages), entered as drafts for you to approve. No automatic imports; Wikidata/LoC import is a documented future hook only.

**3. Context Lens + timeline (in the exploration workspace)**
- New "Context" tab next to the passages and relationship graph.
- Pick a window (±1, ±5, ±10 years or custom), categories and geographic scope.
- Candidate events are listed with the reason they surfaced: Time overlap, Shared place, Shared name/entity, Directly referenced. Overlap alone is always labelled "Time overlap only — not evidence of influence".
- Events after a source's creation date are marked "After creation — may affect reception, not origin".
- If nothing approved matches: a plain "No verified events in the index for this period" message.
- Timeline shows sources (each date type labelled) and events in order, with range zoom, filters, and a cap of ~40 visible events; selecting an event opens its details and evidence.
- Researchers can Link, Reject or Qualify a suggestion; decisions go into the existing versioned history.

**4. Relationships across sources and time**
- Existing relationships, entities and correction history untouched.
- New relationship types: temporal overlap, thematic similarity, direct reference, corroboration, contradiction, documented historical connection. "Causal" is never assigned automatically.
- Links can connect passages, transcript segments, events, people, places, organizations; each keeps its evidence (passage, or media timestamp).
- Optional "perspective & provenance" note per source (whose perspective, what's known of its origin). Senti never infers race, politics or motives.

**5. Audio, video and image sources (one Add Source flow)**
- Same flow for documents, audio, video and images: pick file, add details (speaker, location, duration, broadcast/recording date, attribution), review content, add to an exploration.
- Separate private storage with owner-only access and per-type limits kept in settings (starting: audio 100 MB, video 250 MB, images 20 MB; documents stay 10 MB).
- Identical files are detected by their fingerprint and not processed twice.
- Status shown on each source: Uploaded, Awaiting Transcript, Processing, Completed, Failed.
- Audio/video: researchers paste or upload a transcript (plain text or timed captions .srt/.vtt). Timed segments keep timestamps and speakers; clicking a passage seeks the player to that moment. Transcripts are editable and versioned before use as evidence.
- Images: stored with metadata and a researcher-written description; no automatic image reading.
- Automated transcription: a clearly marked "Not configured" integration point only. Nothing is faked.

**6. SENTI-003 experiment**
- Registered in Research with the stated question, plus a small versioned synthetic dataset (exact/approximate/conflicting dates, before/after events, coincidental overlap cases).
- A rule-based evaluation runs real checks (date classification, event retrieval precision/recall, unsupported-connection rate) against the current baseline and records real results. Transcript accuracy metrics stay "not configured".

## Not included now (needs your approval later)
- Automated transcription service, image interpretation, Wikidata/LoC importers, GPU work.

## Completion report
Afterwards I'll report what works, what's experimental, storage needs and cost estimate, and walk through a demo: a 1968 poem dated "April 1968" linked to one approved event, plus a timed transcript in the same exploration. Demo data is cleaned up after.

## Technical details
- Migration: `senti_source_dates` (source_id, kind, original_text, earliest/latest date, precision, provenance, verification, version, superseded_by), `senti_world_events` + `senti_world_event_versions` + `senti_world_event_refs`, `senti_event_links` (source/passage ↔ world event, link_type, reason, decision), `senti_transcript_segments` (source_id, start_ms, end_ms, speaker, text, version), new columns on `senti_sources` (media_type, processing_status, duration_ms, perspective_note, mime, bytes); `senti_relations.kind` extended with the new categories plus a `cross_source` flag. All RLS gated on `senti_is_researcher`, grants included, `(select auth.uid())` form, indexes on FKs and date ranges.
- Storage: new private `senti-media` bucket, owner-path policies.
- Date parsing and candidate scoring as pure functions in `_shared/sentiTime.ts` (shared by `senti-studio` and tests); new `senti-studio` actions: set_date, add_media_source, attach_transcript, context_lens, decide_link, world_event CRUD/approve. CAPABILITIES updated honestly.
- UI: Add Source unified in Explore; Context tab + timeline in `Workspace.tsx`; World Events section in Library; SENTI-003 in Experiments.
- Tests: date parsing ("circa 1920", "late 1960s", ranges, unknown), after-creation flag, overlap never marked causal, transcript .srt/.vtt parsing, duplicate-hash skip.
- AGENTS.md rule added for sentiTime.ts and World Events.
