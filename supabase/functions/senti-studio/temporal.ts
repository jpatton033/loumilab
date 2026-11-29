// SENTI-003 operations: source dates, media sources, transcripts, World Events Index and Context Lens.
// Rules live in ../_shared/sentiTime.ts. Nothing here calls an AI model or a paid service.
import { z } from "npm:zod@3";
import { admin } from "../_shared/auth.ts";
import { entityKey, parseObservation, relationWeight } from "../_shared/sentiEngine.ts";
import { MAX_PASSAGES, splitPassages } from "../_shared/sentiExplore.ts";
import { CORE_VERSION, RULES_VERSION } from "../_shared/sentiCore.ts";
import { MEDIA_LIMITS, SCOPES, SENTI003_RECORDS, TIME_VERSION, WORLD_CATEGORIES, contextCandidates, evaluateTemporal, parseDate, parseTranscript } from "../_shared/sentiTime.ts";

const id = z.string().uuid();
const dateKind = z.enum(["created", "published", "recorded", "broadcast", "described"]);
const dateIn = z.object({ kind: dateKind, text: z.string().trim().max(80) });
const linkType = z.enum(["temporal_overlap", "thematic_similarity", "direct_reference", "corroboration", "contradiction", "documented_historical"]);
const eventFields = z.object({
  title: z.string().trim().min(3).max(160), description: z.string().trim().max(2000).default(""), date_text: z.string().trim().min(1).max(80),
  place: z.string().trim().max(120).nullable().optional(), scope: z.enum(SCOPES), categories: z.array(z.enum(WORLD_CATEGORIES)).min(1).max(6),
  entities: z.array(z.string().trim().min(1).max(80)).max(20).default([]), claim_type: z.enum(["fact", "interpretation", "disputed", "incomplete"]),
  refs: z.array(z.object({ title: z.string().trim().min(1).max(200), url: z.string().url().max(500).nullable().optional(), institution: z.string().max(120).nullable().optional(), rights: z.string().max(200).nullable().optional() })).max(10).default([]),
});

export const TemporalBody = z.discriminatedUnion("op", [
  z.object({ op: z.literal("set_date"), source_id: id, kind: dateKind, text: z.string().trim().max(80), verification: z.enum(["unverified", "verified", "disputed"]).optional(), note: z.string().max(300).optional() }),
  z.object({ op: z.literal("set_perspective"), source_id: id, note: z.string().trim().max(1000) }),
  z.object({ op: z.literal("add_media_source"), exploration_id: id, title: z.string().trim().min(1).max(160), media: z.enum(["audio", "video", "image"]), file_path: z.string().max(300), sha256: z.string().length(64), mime: z.string().max(100), bytes: z.number().int().positive(),
    duration_ms: z.number().int().nonnegative().nullable().optional(), description: z.string().max(20000).optional(), dates: z.array(dateIn).max(5).default([]), perspective_note: z.string().max(1000).optional(),
    metadata: z.object({ speaker: z.string().max(120).optional(), location: z.string().max(120).optional(), attribution: z.string().max(200).optional(), original_publication: z.string().max(200).optional(), author: z.string().max(120).optional() }).default({}), research_consent: z.boolean().optional() }),
  z.object({ op: z.literal("attach_transcript"), source_id: id, transcript: z.string().min(2).max(120_000), language: z.string().max(20).optional() }),
  z.object({ op: z.literal("context_lens"), exploration_id: id, source_id: id, window_years: z.number().int().min(0).max(50).optional(), from: z.string().date().optional(), to: z.string().date().optional(), categories: z.array(z.string()).max(12).optional(), scopes: z.array(z.string()).max(4).optional() }),
  z.object({ op: z.literal("decide_link"), exploration_id: id, source_id: id, world_event_id: id, link_type: linkType, decision: z.enum(["linked", "rejected", "qualified"]), reasons: z.array(z.string().max(40)).max(6).default([]), note: z.string().max(500).optional() }),
  z.object({ op: z.literal("world_event_save"), id: id.optional(), event: eventFields, reason: z.string().max(300).optional() }),
  z.object({ op: z.literal("world_event_decide"), id, verification: z.enum(["approved", "rejected", "draft"]) }),
  z.object({ op: z.literal("seed_world_events") }),
  z.object({ op: z.literal("seed_senti003") }),
]);
export const TEMPORAL_OPS = new Set(TemporalBody.options.map((o) => o.shape.op.value));
type B = z.infer<typeof TemporalBody>;

const json = (cors: Record<string, string>) => (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

export async function handleTemporal(b: B, uid: string, cors: Record<string, string>) {
  const out = json(cors);
  const isStaff = async () => !!(await admin.rpc("is_staff", { _user_id: uid })).data;
  const exploration = async (eid: string) => {
    const { data } = await admin.from("senti_explorations").select("*").eq("id", eid).maybeSingle();
    return data && (data.owner_id === uid || (await isStaff())) ? data : null;
  };
  const source = async (sid: string) => {
    const { data } = await admin.from("senti_sources").select("*").eq("id", sid).maybeSingle();
    return data && (data.owner_id === uid || (await isStaff())) ? data : null;
  };
  const writeDate = async (src: { id: string; owner_id: string }, kind: string, text: string, provenance = "researcher", verification = "unverified", note?: string) => {
    const p = parseDate(text);
    const { data: prev } = await admin.from("senti_source_dates").select("id, version").eq("source_id", src.id).eq("kind", kind).is("superseded_by", null).maybeSingle();
    const { data: row, error } = await admin.from("senti_source_dates").insert({ source_id: src.id, owner_id: src.owner_id, kind, original_text: text, earliest: p.earliest, latest: p.latest, precision: p.precision, provenance, verification, note: [p.approximate ? "approximate" : "", note ?? ""].filter(Boolean).join(" · ") || null, version: (prev?.version ?? 0) + 1, created_by: uid }).select("*").single();
    if (error) throw error;
    if (prev) await admin.from("senti_source_dates").update({ superseded_by: row.id }).eq("id", prev.id);
    return row;
  };
  const readPassages = async (x: { session_id: string }, src: { id: string }, passages: { text: string; attributes?: Record<string, unknown> }[]) => {
    const sid = x.session_id;
    const { count } = await admin.from("senti_events").select("id", { count: "exact", head: true }).eq("session_id", sid);
    let seq = count ?? 0; const ids: string[] = [];
    for (let i = 0; i < passages.length; i++) {
      const parsed = parseObservation(passages[i].text);
      const { data: ev, error } = await admin.from("senti_events").insert({ session_id: sid, seq: ++seq, text: passages[i].text, time_hint: parsed.timeHint, polarity: parsed.polarity, source: "explore", event_type: "passage", source_id: src.id, passage_index: i, attributes: passages[i].attributes ?? {} }).select("id").single();
      if (error) throw error; ids.push(ev.id);
      for (const e of parsed.entities) {
        const key = entityKey(e.label) || e.label.toLowerCase().trim();
        const { data: ex } = await admin.from("senti_entities").select("id, mentions").eq("session_id", sid).eq("key", key).maybeSingle();
        if (ex) await admin.from("senti_entities").update({ mentions: ex.mentions + 1 }).eq("id", ex.id); else await admin.from("senti_entities").insert({ session_id: sid, key, label: e.label, kind: e.kind });
      }
      for (const r of parsed.relations) {
        const { data: ex } = await admin.from("senti_relations").select("*").eq("session_id", sid).eq("source_key", r.source).eq("target_key", r.target).eq("predicate", r.predicate).maybeSingle();
        const support = (ex?.support ?? 0) + (r.polarity === 1 ? 1 : 0), contradict = (ex?.contradict ?? 0) + (r.polarity === -1 ? 1 : 0);
        const evidence = [...(ex?.evidence ?? []), ev.id];
        const prevSources = ex?.evidence?.length ? (await admin.from("senti_events").select("source_id").in("id", ex.evidence)).data ?? [] : [];
        const row = { support, contradict, weight: relationWeight(support, contradict), evidence, version: (ex?.version ?? 0) + 1, kind: ex?.kind ?? "inferred", cross_source: !!ex?.cross_source || prevSources.some((p) => p.source_id && p.source_id !== src.id), updated_at: new Date().toISOString() };
        const { data: rel } = ex ? await admin.from("senti_relations").update(row).eq("id", ex.id).select("*").single() : await admin.from("senti_relations").insert({ session_id: sid, source_key: r.source, target_key: r.target, predicate: r.predicate, ...row }).select("*").single();
        if (rel) await admin.from("senti_relation_versions").insert({ relation_id: rel.id, version: rel.version, snapshot: rel, reason: ex ? (r.polarity === 1 ? "supported" : "contradicted") : "created", created_by: uid });
      }
    }
    return ids;
  };

  if (b.op === "set_date") {
    const src = await source(b.source_id); if (!src) return out({ error: "Source not found" }, 404);
    return out({ date: await writeDate(src, b.kind, b.text, "researcher", b.verification ?? "unverified", b.note) });
  }
  if (b.op === "set_perspective") {
    const src = await source(b.source_id); if (!src) return out({ error: "Source not found" }, 404);
    await admin.from("senti_sources").update({ perspective_note: b.note || null }).eq("id", src.id);
    return out({ ok: true });
  }
  if (b.op === "add_media_source") {
    const x = await exploration(b.exploration_id); if (!x) return out({ error: "Exploration not found" }, 404);
    if (!b.file_path.startsWith(`${x.owner_id}/`)) return out({ error: "File not found" }, 400);
    if (b.bytes > MEDIA_LIMITS[b.media]) return out({ error: "This file is over the size limit." }, 400);
    const { data: dup } = await admin.from("senti_sources").select("id, title, exploration_id").eq("owner_id", x.owner_id).eq("sha256", b.sha256).limit(1).maybeSingle();
    if (dup) { await admin.storage.from("senti-media").remove([b.file_path]); return out({ duplicate: dup }); }
    const desc = (b.description ?? "").trim();
    const passages = b.media === "image" && desc ? splitPassages(desc).slice(0, MAX_PASSAGES) : [];
    const status = b.media === "image" ? (passages.length ? "completed" : "uploaded") : "awaiting_transcript";
    const { data: src, error } = await admin.from("senti_sources").insert({ exploration_id: x.id, owner_id: x.owner_id, title: b.title, kind: b.media, media_type: b.media, processing_status: status, original_text: desc, text: desc, metadata: Object.fromEntries(Object.entries(b.metadata).filter(([, v]) => v)), file_path: b.file_path, sha256: b.sha256, mime: b.mime, bytes: b.bytes, duration_ms: b.duration_ms ?? null, perspective_note: b.perspective_note || null, passages: passages.length, engine_version: `${RULES_VERSION}+${CORE_VERSION}+${TIME_VERSION}`, research_consent: !!b.research_consent }).select("*").single();
    if (error) throw error;
    for (const d of b.dates) await writeDate(src, d.kind, d.text);
    if (passages.length) await readPassages(x, src, passages.map((t) => ({ text: t, attributes: { from: "researcher_description" } })));
    await admin.from("senti_explorations").update({ updated_at: new Date().toISOString() }).eq("id", x.id);
    return out({ source: src });
  }
  if (b.op === "attach_transcript") {
    const src = await source(b.source_id); if (!src) return out({ error: "Source not found" }, 404);
    if (src.media_type !== "audio" && src.media_type !== "video") return out({ error: "Transcripts are for audio and video sources." }, 400);
    const segs = parseTranscript(b.transcript).filter((s) => s.text.length >= 2);
    if (!segs.length) return out({ error: "Senti couldn't find any lines in this transcript." }, 400);
    if (segs.length > MAX_PASSAGES) return out({ error: `This transcript has ${segs.length} lines. Senti can read up to ${MAX_PASSAGES} at a time.` }, 400);
    const { data: last } = await admin.from("senti_transcript_segments").select("transcript_version").eq("source_id", src.id).order("transcript_version", { ascending: false }).limit(1).maybeSingle();
    const version = (last?.transcript_version ?? 0) + 1;
    const { data: x } = await admin.from("senti_explorations").select("session_id").eq("id", src.exploration_id).single();
    // Only the first transcript creates passages and connections; corrections are kept as new versions and update passage wording.
    let eventIds: string[] = [];
    if (version === 1) eventIds = await readPassages(x!, src, segs.map((s) => ({ text: s.speaker ? `${s.speaker}: ${s.text}` : s.text, attributes: { start_ms: s.start_ms, end_ms: s.end_ms, speaker: s.speaker } })));
    else {
      const { data: evs } = await admin.from("senti_events").select("id, passage_index").eq("source_id", src.id).order("passage_index");
      eventIds = (evs ?? []).map((e) => e.id);
      for (let i = 0; i < Math.min(eventIds.length, segs.length); i++) await admin.from("senti_events").update({ text: segs[i].speaker ? `${segs[i].speaker}: ${segs[i].text}` : segs[i].text, attributes: { start_ms: segs[i].start_ms, end_ms: segs[i].end_ms, speaker: segs[i].speaker, transcript_version: version } }).eq("id", eventIds[i]);
    }
    await admin.from("senti_transcript_segments").insert(segs.map((s, i) => ({ source_id: src.id, owner_id: src.owner_id, transcript_version: version, idx: i, start_ms: s.start_ms, end_ms: s.end_ms, speaker: s.speaker, text: s.text, language: b.language ?? null, method: "manual", event_id: eventIds[i] ?? null })));
    const text = segs.map((s) => s.text).join("\n");
    await admin.from("senti_sources").update({ processing_status: "completed", text, passages: version === 1 ? segs.length : src.passages }).eq("id", src.id);
    return out({ version, segments: segs.length, timed: segs.some((s) => s.start_ms != null) });
  }
  if (b.op === "context_lens") {
    const x = await exploration(b.exploration_id); if (!x) return out({ error: "Exploration not found" }, 404);
    const src = await source(b.source_id); if (!src || src.exploration_id !== x.id) return out({ error: "Source not found" }, 404);
    const { data: dates } = await admin.from("senti_source_dates").select("kind, earliest, latest, precision, original_text").eq("source_id", src.id).is("superseded_by", null);
    const anchor = ["created", "recorded", "broadcast", "published"].map((k) => (dates ?? []).find((d) => d.kind === k && d.earliest)).find(Boolean);
    if (!anchor) return out({ anchor: null, candidates: [], events: [], reason: "no_date" });
    const { data: events } = await admin.from("senti_world_events").select("*, senti_world_event_refs(title, url, institution, rights)").eq("verification", "approved").limit(2000);
    const cands = contextCandidates({ earliest: anchor.earliest, latest: anchor.latest, text: src.text ?? "", place: (src.metadata as Record<string, string>)?.place ?? (src.metadata as Record<string, string>)?.location ?? null }, events ?? [], { windowYears: b.window_years, from: b.from, to: b.to, categories: b.categories, scopes: b.scopes });
    const { data: links } = await admin.from("senti_event_links").select("*").eq("source_id", src.id).is("superseded_by", null);
    const used = new Set([...cands.map((c) => c.event_id), ...(links ?? []).map((l) => l.world_event_id)]);
    return out({ anchor, candidates: cands, events: (events ?? []).filter((e) => used.has(e.id)), links: links ?? [], total_approved: events?.length ?? 0 });
  }
  if (b.op === "decide_link") {
    const x = await exploration(b.exploration_id); if (!x) return out({ error: "Exploration not found" }, 404);
    const src = await source(b.source_id); if (!src || src.exploration_id !== x.id) return out({ error: "Source not found" }, 404);
    const { data: we } = await admin.from("senti_world_events").select("id, earliest").eq("id", b.world_event_id).eq("verification", "approved").maybeSingle();
    if (!we) return out({ error: "Only approved world events can be linked." }, 400);
    const { data: created } = await admin.from("senti_source_dates").select("latest").eq("source_id", src.id).in("kind", ["created", "recorded"]).is("superseded_by", null).limit(1).maybeSingle();
    const { data: prev } = await admin.from("senti_event_links").select("id, version").eq("source_id", src.id).eq("world_event_id", we.id).is("superseded_by", null).maybeSingle();
    const { data: row, error } = await admin.from("senti_event_links").insert({ exploration_id: x.id, source_id: src.id, world_event_id: we.id, owner_id: src.owner_id, link_type: b.link_type, reasons: b.reasons, decision: b.decision, note: b.note ?? null, after_creation: !!(created?.latest && we.earliest && we.earliest > created.latest), version: (prev?.version ?? 0) + 1, created_by: uid }).select("*").single();
    if (error) throw error;
    if (prev) await admin.from("senti_event_links").update({ superseded_by: row.id }).eq("id", prev.id);
    return out({ link: row });
  }
  if (b.op === "world_event_save") {
    const p = parseDate(b.event.date_text);
    if (p.precision === "unknown") return out({ error: "World events need a date or date range Senti can read, like 1968-04-04, March 1968 or between 1935 and 1940." }, 400);
    const { refs, ...f } = b.event;
    const row = { ...f, place: f.place || null, earliest: p.earliest, latest: p.latest, precision: p.precision, updated_at: new Date().toISOString() };
    let ev;
    if (b.id) {
      const { data: cur } = await admin.from("senti_world_events").select("*").eq("id", b.id).maybeSingle(); if (!cur) return out({ error: "Event not found" }, 404);
      ev = (await admin.from("senti_world_events").update({ ...row, version: cur.version + 1, verification: "draft", approved_by: null, approved_at: null }).eq("id", b.id).select("*").single()).data;
      await admin.from("senti_world_event_refs").delete().eq("event_id", b.id);
    } else ev = (await admin.from("senti_world_events").insert({ ...row, created_by: uid }).select("*").single()).data;
    if (!ev) throw new Error("world event save failed");
    if (refs.length) await admin.from("senti_world_event_refs").insert(refs.map((r) => ({ ...r, event_id: ev.id })));
    await admin.from("senti_world_event_versions").insert({ event_id: ev.id, version: ev.version, snapshot: { ...ev, refs }, reason: b.reason ?? (b.id ? "edited (needs approval again)" : "created"), created_by: uid });
    return out({ event: ev });
  }
  if (b.op === "world_event_decide") {
    const { data: cur } = await admin.from("senti_world_events").select("*").eq("id", b.id).maybeSingle(); if (!cur) return out({ error: "Event not found" }, 404);
    const { data: ev } = await admin.from("senti_world_events").update({ verification: b.verification, approved_by: b.verification === "approved" ? uid : null, approved_at: b.verification === "approved" ? new Date().toISOString() : null, version: cur.version + 1 }).eq("id", b.id).select("*").single();
    await admin.from("senti_world_event_versions").insert({ event_id: b.id, version: ev!.version, snapshot: ev, reason: b.verification, created_by: uid });
    return out({ event: ev });
  }
  if (b.op === "seed_world_events") {
    const { count } = await admin.from("senti_world_events").select("id", { count: "exact", head: true });
    if (count) return out({ created: 0 });
    let n = 0;
    for (const s of SEED) {
      const p = parseDate(s.date_text);
      const { data: ev } = await admin.from("senti_world_events").insert({ title: s.title, description: s.description, date_text: s.date_text, earliest: p.earliest, latest: p.latest, precision: p.precision, place: s.place, scope: s.scope, categories: s.categories, entities: s.entities, claim_type: "fact", verification: "draft", created_by: uid }).select("*").single();
      if (!ev) continue;
      await admin.from("senti_world_event_refs").insert({ event_id: ev.id, title: s.ref.title, url: s.ref.url, institution: s.ref.institution, rights: "Link to public institutional page; no content copied." });
      await admin.from("senti_world_event_versions").insert({ event_id: ev.id, version: 1, snapshot: ev, reason: "starter record (needs researcher approval)", created_by: uid });
      n++;
    }
    return out({ created: n });
  }
  if (b.op === "seed_senti003") {
    const name = "SENTI-003 temporal context (synthetic)";
    let { data: ds } = await admin.from("senti_datasets").select("id").eq("name", name).maybeSingle();
    if (!ds) ds = (await admin.from("senti_datasets").insert({ name, description: "Dates (exact, approximate, ranges, unknown, conflicting) and fictional world events, including before/after and coincidental overlap cases.", origin: "Synthetic, written by Loumilab for SENTI-003.", permissions: "Internal research use; fictional events; no personal data.", synthetic: true, created_by: uid }).select("id").single()).data;
    let { data: dv } = await admin.from("senti_dataset_versions").select("id").eq("dataset_id", ds!.id).eq("version", "1.0").maybeSingle();
    if (!dv) dv = (await admin.from("senti_dataset_versions").insert({ dataset_id: ds!.id, version: "1.0", records: SENTI003_RECORDS, record_count: SENTI003_RECORDS.length, splits: { test: SENTI003_RECORDS.length }, schema: { type: "date|context", input: "string", expect: "{precision, earliest, latest}", source: "{date, text, place?}", events: "WorldEvent[]", relevant: "string[]", after: "string[]" }, created_by: uid }).select("id").single()).data;
    const ename = "SENTI-003 — Temporal & Historical Context Relationships";
    const { data: ex } = await admin.from("senti_experiments").select("id").eq("name", ename).maybeSingle();
    if (ex) return out({ experiment_id: ex.id, created: false });
    const { data: nx } = await admin.from("senti_experiments").insert({ name: ename, hypothesis: "Can Senti identify historically meaningful relationships between sources created across different periods and media while distinguishing documented connections from coincidence, thematic similarity, and unsupported causal interpretations?", description: "Compares the old year-only rules (rules) with senti-time-0.1 date handling and Context Lens (memory). Transcript accuracy is not measured until a transcription service is configured.", category: "temporal", dataset_version_id: dv!.id, engine_version: CORE_VERSION, config: { suite: "senti-003" }, criteria: "Date accuracy above the old baseline; zero causal labels; unsupported connection rate reported.", notes: "Synthetic, fictional events only so far. Licensed historical material still to be added.", status: "draft", created_by: uid }).select("id").single();
    return out({ experiment_id: nx!.id, created: true });
  }
  return out({ error: "Unknown operation" }, 400);
}

export { evaluateTemporal };

const loc = (q: string) => `https://www.loc.gov/search/?q=${encodeURIComponent(q)}`;
/** Starter records: well-documented US events of the 1960s. Entered as drafts; a researcher must approve each. */
const SEED: { title: string; description: string; date_text: string; place: string; scope: string; categories: string[]; entities: string[]; ref: { title: string; url: string; institution: string } }[] = [
  { title: "Assassination of President John F. Kennedy", description: "President Kennedy was shot and killed in Dallas, Texas.", date_text: "1963-11-22", place: "Dallas, Texas", scope: "national", categories: ["politics", "government"], entities: ["John F. Kennedy", "Kennedy", "Dallas"], ref: { title: "Library of Congress search: Kennedy assassination 1963", url: loc("Kennedy assassination 1963"), institution: "Library of Congress" } },
  { title: "March on Washington for Jobs and Freedom", description: "A mass demonstration in Washington, D.C., for civil and economic rights, where Martin Luther King Jr. delivered the \"I Have a Dream\" speech.", date_text: "1963-08-28", place: "Washington, D.C.", scope: "national", categories: ["civil_rights", "social_movements", "labor"], entities: ["Martin Luther King Jr.", "March on Washington", "A. Philip Randolph", "Bayard Rustin"], ref: { title: "Library of Congress search: March on Washington 1963", url: loc("March on Washington 1963"), institution: "Library of Congress" } },
  { title: "Civil Rights Act of 1964 signed", description: "Federal law prohibiting discrimination based on race, color, religion, sex or national origin, signed by President Lyndon B. Johnson.", date_text: "1964-07-02", place: "Washington, D.C.", scope: "national", categories: ["civil_rights", "government"], entities: ["Civil Rights Act", "Lyndon B. Johnson", "Johnson"], ref: { title: "Civil Rights Act (1964) — Milestone Documents", url: "https://www.archives.gov/milestone-documents/civil-rights-act", institution: "U.S. National Archives" } },
  { title: "Medicare and Medicaid signed into law", description: "Amendments to the Social Security Act creating Medicare and Medicaid were signed by President Johnson.", date_text: "1965-07-30", place: "Independence, Missouri", scope: "national", categories: ["government", "economics"], entities: ["Medicare", "Medicaid", "Lyndon B. Johnson"], ref: { title: "Library of Congress search: Medicare Medicaid 1965", url: loc("Medicare Medicaid 1965 Social Security Amendments"), institution: "Library of Congress" } },
  { title: "Voting Rights Act of 1965 signed", description: "Federal law prohibiting racial discrimination in voting, signed by President Johnson.", date_text: "1965-08-06", place: "Washington, D.C.", scope: "national", categories: ["civil_rights", "government"], entities: ["Voting Rights Act", "Lyndon B. Johnson"], ref: { title: "Voting Rights Act (1965) — Milestone Documents", url: "https://www.archives.gov/milestone-documents/voting-rights-act", institution: "U.S. National Archives" } },
  { title: "Delano grape strike begins", description: "Filipino American farmworkers of the Agricultural Workers Organizing Committee walked out of Delano-area vineyards; Mexican American farmworkers led by Cesar Chavez joined days later.", date_text: "1965-09-08", place: "Delano, California", scope: "regional", categories: ["labor", "civil_rights", "social_movements"], entities: ["Larry Itliong", "Cesar Chavez", "Dolores Huerta", "Delano"], ref: { title: "Library of Congress search: Delano grape strike", url: loc("Delano grape strike 1965"), institution: "Library of Congress" } },
  { title: "Start of the Tet Offensive", description: "North Vietnamese and Viet Cong forces launched coordinated attacks across South Vietnam during the Tet holiday.", date_text: "1968-01-30", place: "South Vietnam", scope: "international", categories: ["international", "politics"], entities: ["Tet Offensive", "Vietnam", "Viet Cong"], ref: { title: "Library of Congress search: Tet Offensive 1968", url: loc("Tet Offensive 1968"), institution: "Library of Congress" } },
  { title: "Assassination of Martin Luther King Jr.", description: "Martin Luther King Jr. was shot and killed in Memphis, Tennessee, where he had come to support striking sanitation workers.", date_text: "1968-04-04", place: "Memphis, Tennessee", scope: "national", categories: ["civil_rights", "social_movements", "labor"], entities: ["Martin Luther King Jr.", "King", "Memphis"], ref: { title: "Library of Congress search: Martin Luther King assassination 1968", url: loc("Martin Luther King assassination 1968"), institution: "Library of Congress" } },
  { title: "Civil Rights Act of 1968 (Fair Housing Act) signed", description: "Federal law prohibiting discrimination in the sale, rental and financing of housing.", date_text: "1968-04-11", place: "Washington, D.C.", scope: "national", categories: ["civil_rights", "government"], entities: ["Fair Housing Act", "Civil Rights Act of 1968", "Lyndon B. Johnson"], ref: { title: "Library of Congress search: Fair Housing Act 1968", url: loc("Fair Housing Act 1968"), institution: "Library of Congress" } },
  { title: "Assassination of Robert F. Kennedy", description: "Senator Robert F. Kennedy was shot in Los Angeles after the California primary and died the next day.", date_text: "1968-06-05", place: "Los Angeles, California", scope: "national", categories: ["politics"], entities: ["Robert F. Kennedy", "Los Angeles"], ref: { title: "Library of Congress search: Robert F. Kennedy 1968", url: loc("Robert F. Kennedy assassination 1968"), institution: "Library of Congress" } },
  { title: "Protests at the Democratic National Convention", description: "Anti-war demonstrations and clashes with police took place in Chicago during the Democratic National Convention.", date_text: "August 1968", place: "Chicago, Illinois", scope: "national", categories: ["politics", "social_movements"], entities: ["Democratic National Convention", "Chicago"], ref: { title: "Library of Congress search: 1968 Democratic National Convention Chicago", url: loc("1968 Democratic National Convention Chicago"), institution: "Library of Congress" } },
  { title: "Stonewall uprising", description: "Patrons of the Stonewall Inn in New York City resisted a police raid, beginning several nights of protest.", date_text: "1969-06-28", place: "New York City", scope: "national", categories: ["social_movements", "civil_rights"], entities: ["Stonewall Inn", "Stonewall", "New York"], ref: { title: "Library of Congress search: Stonewall 1969", url: loc("Stonewall 1969"), institution: "Library of Congress" } },
  { title: "Apollo 11 Moon landing", description: "NASA astronauts Neil Armstrong and Buzz Aldrin landed on the Moon.", date_text: "1969-07-20", place: "Moon", scope: "international", categories: ["science", "technology"], entities: ["Apollo 11", "Neil Armstrong", "Buzz Aldrin", "NASA"], ref: { title: "Library of Congress search: Apollo 11", url: loc("Apollo 11 1969"), institution: "Library of Congress" } },
];
