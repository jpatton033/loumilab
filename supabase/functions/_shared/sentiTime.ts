// Senti time, world context and media rules (SENTI-003). Pure functions shared by `senti-studio`,
// the web app and tests. No AI model. Time overlap is never treated as influence or cause.

export const TIME_VERSION = "senti-time-0.1";
export type Precision = "day" | "month" | "year" | "decade" | "range" | "unknown";
export type DateKind = "created" | "published" | "recorded" | "broadcast" | "uploaded" | "described";
export interface ParsedDate { earliest: string | null; latest: string | null; precision: Precision; approximate: boolean }

export const DATE_KINDS: Record<DateKind, string> = { created: "Created", published: "Published", recorded: "Recorded", broadcast: "Broadcast", uploaded: "Uploaded", described: "Event described" };
export const WORLD_CATEGORIES = ["politics", "government", "culture", "civil_rights", "social_movements", "economics", "labor", "science", "technology", "international", "other"] as const;
export const CATEGORY_NAMES: Record<string, string> = { politics: "Politics", government: "Government actions", culture: "Culture and the arts", civil_rights: "Race and civil rights", social_movements: "Social movements", economics: "Economics", labor: "Labor", science: "Science", technology: "Technology", international: "International affairs", other: "Other" };
export const SCOPES = ["local", "regional", "national", "international"] as const;

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => `${String(y).padStart(4, "0")}-${pad(m)}-${pad(d)}`;
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const monthIdx = (s: string) => { const i = MONTHS.findIndex((m) => m.startsWith(s.toLowerCase().slice(0, 3))); return s.length >= 3 && i >= 0 ? i + 1 : 0; };
const year = (y: number): ParsedDate => ({ earliest: ymd(y, 1, 1), latest: ymd(y, 12, 31), precision: "year", approximate: false });
const UNKNOWN: ParsedDate = { earliest: null, latest: null, precision: "unknown", approximate: false };

/** Normalizes a researcher's date wording into a searchable range, keeping its precision. Never invents a date. */
export function parseDate(input: string | null | undefined): ParsedDate {
  const s = (input ?? "").trim().toLowerCase().replace(/[,]/g, " ").replace(/\s+/g, " ");
  if (!s || /^(unknown|n\/?a|not known|undated|\?)$/.test(s)) return UNKNOWN;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return { earliest: s, latest: s, precision: "day", approximate: false };
  if ((m = s.match(/^(\d{4})-(\d{2})$/))) { const y = +m[1], mo = +m[2]; return { earliest: ymd(y, mo, 1), latest: ymd(y, mo, lastDay(y, mo)), precision: "month", approximate: false }; }
  if ((m = s.match(/^(?:between |from )?(\d{4}) ?(?:and|to|-|–|—|until) ?(\d{4})$/))) { const a = +m[1], b = +m[2]; if (b < a) return UNKNOWN; return { earliest: ymd(a, 1, 1), latest: ymd(b, 12, 31), precision: "range", approximate: false }; }
  if ((m = s.match(/^(?:circa|c\.?|ca\.?|about|around|approximately|approx\.?) ?(\d{4})s?$/))) { const y = +m[1]; return { earliest: ymd(y - 2, 1, 1), latest: ymd(y + 2, 12, 31), precision: "year", approximate: true }; }
  if ((m = s.match(/^(early|mid|middle|late)[- ](?:the )?(\d{3})0s$/))) {
    const d = +m[2] * 10, [a, b] = m[1] === "early" ? [0, 3] : m[1] === "late" ? [7, 9] : [4, 6];
    return { earliest: ymd(d + a, 1, 1), latest: ymd(d + b, 12, 31), precision: "decade", approximate: true };
  }
  if ((m = s.match(/^(?:the )?(\d{3})0s$/))) { const d = +m[1] * 10; return { earliest: ymd(d, 1, 1), latest: ymd(d + 9, 12, 31), precision: "decade", approximate: false }; }
  if ((m = s.match(/^([a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)? (\d{4})$/)) && monthIdx(m[1])) { const d = ymd(+m[3], monthIdx(m[1]), +m[2]); return { earliest: d, latest: d, precision: "day", approximate: false }; }
  if ((m = s.match(/^(\d{1,2})(?:st|nd|rd|th)? ([a-z]+)\.? (\d{4})$/)) && monthIdx(m[2])) { const d = ymd(+m[3], monthIdx(m[2]), +m[1]); return { earliest: d, latest: d, precision: "day", approximate: false }; }
  if ((m = s.match(/^(?:(early|late) )?([a-z]+)\.? (\d{4})$/)) && monthIdx(m[2])) { const y = +m[3], mo = monthIdx(m[2]); return { earliest: ymd(y, mo, 1), latest: ymd(y, mo, lastDay(y, mo)), precision: "month", approximate: !!m[1] }; }
  if ((m = s.match(/^(?:(early|late|mid) )?(\d{4})$/))) return { ...year(+m[2]), approximate: !!m[1] };
  return UNKNOWN;
}

/** Old baseline: only a bare four-digit year counts. Used to compare against parseDate in SENTI-003. */
export function baselineDate(input: string): ParsedDate {
  const m = input.match(/\b(\d{4})\b/); return m ? year(+m[1]) : UNKNOWN;
}

/** Plain-language range, e.g. "1967 – 1969 (approximate)". */
export function describeRange(d: { earliest: string | null; latest: string | null; precision: Precision; approximate?: boolean }): string {
  if (d.precision === "unknown" || !d.earliest) return "Unknown";
  const t = d.earliest === d.latest ? d.earliest : `${d.earliest} – ${d.latest}`;
  return d.approximate ? `${t} (approximate)` : t;
}

// ---------- Context Lens ----------
export type Reason = "time_overlap" | "shared_place" | "shared_entity" | "direct_reference";
export const REASON_WORDS: Record<Reason, string> = { time_overlap: "Time overlap only — not evidence of influence", shared_place: "Shared place", shared_entity: "Shared name or entity", direct_reference: "Directly referenced in the source" };
export type LinkType = "temporal_overlap" | "thematic_similarity" | "direct_reference" | "corroboration" | "contradiction" | "documented_historical";
export const LINK_WORDS: Record<LinkType, string> = { temporal_overlap: "Temporal overlap", thematic_similarity: "Thematic similarity", direct_reference: "Direct reference", corroboration: "Corroboration", contradiction: "Contradiction", documented_historical: "Documented historical connection" };
export interface WorldEvent { id: string; title: string; earliest: string | null; latest: string | null; place?: string | null; scope: string; categories: string[]; entities: string[]; verification: string }
export interface LensSource { earliest: string | null; latest: string | null; text: string; place?: string | null }
export interface LensOptions { windowYears?: number; from?: string; to?: string; categories?: string[]; scopes?: string[]; limit?: number }
export interface Candidate { event_id: string; reasons: Reason[]; suggested: LinkType; after_creation: boolean; distance_days: number }

const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);
const shiftYears = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCFullYear(x.getUTCFullYear() + n); return x.toISOString().slice(0, 10); };
const has = (text: string, phrase: string) => phrase.trim().length >= 3 && new RegExp(`\\b${phrase.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text);

/** Finds approved world events near a source's date and explains why each surfaced. Suggestions are never causal. */
export function contextCandidates(src: LensSource, events: WorldEvent[], o: LensOptions = {}): Candidate[] {
  if (!src.earliest || !src.latest) return [];
  const w = o.windowYears ?? 5;
  const from = o.from ?? shiftYears(src.earliest, -w), to = o.to ?? shiftYears(src.latest, w);
  const out: Candidate[] = [];
  for (const e of events) {
    if (e.verification !== "approved" || !e.earliest) continue;
    const ee = e.earliest, el = e.latest ?? e.earliest;
    if (ms(el) < ms(from) || ms(ee) > ms(to)) continue;
    if (o.categories?.length && !e.categories.some((c) => o.categories!.includes(c))) continue;
    if (o.scopes?.length && !o.scopes.includes(e.scope)) continue;
    const reasons: Reason[] = ["time_overlap"];
    if (has(src.text, e.title)) reasons.push("direct_reference");
    if (e.entities.some((n) => has(src.text, n))) reasons.push("shared_entity");
    if (e.place && (has(src.text, e.place) || (src.place && src.place.toLowerCase().includes(e.place.toLowerCase())))) reasons.push("shared_place");
    const distance = ms(ee) > ms(src.latest) ? (ms(ee) - ms(src.latest)) / 864e5 : ms(el) < ms(src.earliest) ? (ms(src.earliest) - ms(el)) / 864e5 : 0;
    out.push({ event_id: e.id, reasons, suggested: reasons.includes("direct_reference") ? "direct_reference" : "temporal_overlap", after_creation: ms(ee) > ms(src.latest), distance_days: Math.round(distance) });
  }
  const rank = (c: Candidate) => (c.reasons.includes("direct_reference") ? 0 : c.reasons.includes("shared_entity") ? 1 : c.reasons.includes("shared_place") ? 2 : 3);
  return out.sort((a, b) => rank(a) - rank(b) || a.distance_days - b.distance_days).slice(0, o.limit ?? 40);
}

// ---------- Media ----------
export type MediaType = "audio" | "video" | "image";
export const MEDIA_LIMITS: Record<MediaType, number> = { audio: 100 * 1024 * 1024, video: 250 * 1024 * 1024, image: 20 * 1024 * 1024 };
const MEDIA_EXT: Record<string, MediaType> = { mp3: "audio", wav: "audio", m4a: "audio", ogg: "audio", flac: "audio", aac: "audio", mp4: "video", mov: "video", webm: "video", m4v: "video", jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", tif: "image", tiff: "image" };
export function mediaKind(name: string, mime = ""): MediaType | null {
  const m = mime.split("/")[0]; if (m === "audio" || m === "video" || m === "image") return m;
  return MEDIA_EXT[name.toLowerCase().split(".").pop() ?? ""] ?? null;
}
export function checkMedia(name: string, bytes: number, mime = ""): string | null {
  const k = mediaKind(name, mime);
  if (!k) return "Senti accepts audio, video and image files here.";
  if (bytes <= 0) return "This file is empty.";
  if (bytes > MEDIA_LIMITS[k]) return `${k[0].toUpperCase() + k.slice(1)} files can be up to ${MEDIA_LIMITS[k] / 1024 / 1024} MB.`;
  return null;
}

export interface Segment { start_ms: number | null; end_ms: number | null; speaker: string | null; text: string }
const toMs = (t: string) => { const p = t.trim().replace(",", ".").split(":").map(Number); const [h, mi, s] = p.length === 3 ? p : [0, p[0], p[1]]; return Math.round(((h * 60 + mi) * 60 + s) * 1000); };
/** Reads a transcript: SRT/VTT captions keep timestamps; plain text becomes untimed segments. `Name:` or `<v Name>` sets the speaker. */
export function parseTranscript(raw: string): Segment[] {
  const text = raw.replace(/\r/g, "").replace(/^\uFEFF/, "");
  const speakerOf = (line: string): [string | null, string] => {
    let m = line.match(/^<v(?:\.[^ >]*)? ([^>]+)>(.*)$/); if (m) return [m[1].trim(), m[2].replace(/<\/v>/g, "").trim()];
    m = line.match(/^([A-Z][\w .'-]{0,40}):\s+(.+)$/); if (m) return [m[1].trim(), m[2].trim()];
    return [null, line.trim()];
  };
  if (/-->/.test(text)) {
    const out: Segment[] = [];
    for (const block of text.split(/\n\s*\n/)) {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      const i = lines.findIndex((l) => l.includes("-->")); if (i < 0) continue;
      const [a, b] = lines[i].split("-->"); const body = lines.slice(i + 1).join(" ").replace(/<(?!v)[^>]+>/g, "");
      if (!body.trim()) continue;
      const [speaker, t] = speakerOf(body);
      out.push({ start_ms: toMs(a), end_ms: toMs(b.trim().split(" ")[0]), speaker, text: t });
    }
    return out;
  }
  return text.split(/\n\s*\n|\n/).map((l) => l.trim()).filter((l) => l.length >= 2).map((l) => { const [speaker, t] = speakerOf(l); return { start_ms: null, end_ms: null, speaker, text: t }; });
}
export const fmtMs = (n: number | null) => { if (n == null) return ""; const s = Math.floor(n / 1000); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

// ---------- SENTI-003 evaluation ----------
export interface TemporalRecord { type: "date" | "context"; input?: string; expect?: { precision: Precision; earliest: string | null; latest: string | null }; source?: { date: string; text: string; place?: string }; events?: WorldEvent[]; relevant?: string[]; after?: string[] }
export interface TemporalRow { category: string; baseline: "rules" | "memory" | "model" | "llm"; metric: string; value: number | null; n: number; status: "measured" | "not_configured" | "not_available" }
const r3 = (n: number) => Math.round(n * 1000) / 1000;
/** Real measurements of the temporal rules against a labelled dataset. "rules" = old year-only baseline, "memory" = senti-time. */
export function evaluateTemporal(records: TemporalRecord[]): TemporalRow[] {
  const rows: TemporalRow[] = [];
  const m = (category: string, baseline: TemporalRow["baseline"], metric: string, value: number | null, n: number): TemporalRow => ({ category, baseline, metric, value: n ? value : null, n, status: n ? "measured" : "not_available" });
  const dates = records.filter((r) => r.type === "date" && r.input !== undefined && r.expect);
  const same = (p: ParsedDate, e: NonNullable<TemporalRecord["expect"]>) => p.precision === e.precision && p.earliest === e.earliest && p.latest === e.latest;
  rows.push(m("temporal_dates", "rules", "accuracy", r3(dates.filter((r) => same(baselineDate(r.input!), r.expect!)).length / (dates.length || 1)), dates.length));
  rows.push(m("temporal_dates", "memory", "accuracy", r3(dates.filter((r) => same(parseDate(r.input!), r.expect!)).length / (dates.length || 1)), dates.length));
  const ctx = records.filter((r) => r.type === "context" && r.source && r.events);
  let tp = 0, fp = 0, fn = 0, unsupported = 0, surfaced = 0, afterOk = 0, afterN = 0, causal = 0;
  for (const r of ctx) {
    const d = parseDate(r.source!.date);
    const c = contextCandidates({ earliest: d.earliest, latest: d.latest, text: r.source!.text, place: r.source!.place }, r.events!);
    const rel = new Set(r.relevant ?? []);
    const strong = c.filter((x) => x.reasons.length > 1);
    for (const x of strong) rel.has(x.event_id) ? tp++ : fp++;
    for (const id of rel) if (!strong.some((x) => x.event_id === id)) fn++;
    surfaced += c.length; unsupported += c.filter((x) => x.suggested !== "temporal_overlap" && !rel.has(x.event_id)).length;
    causal += c.filter((x) => (x.suggested as string) === "causal").length;
    for (const x of c) { afterN++; if (x.after_creation === (r.after ?? []).includes(x.event_id)) afterOk++; }
  }
  rows.push(m("context_retrieval", "memory", "precision", r3(tp / ((tp + fp) || 1)), ctx.length));
  rows.push(m("context_retrieval", "memory", "recall", r3(tp / ((tp + fn) || 1)), ctx.length));
  rows.push(m("context_retrieval", "memory", "unsupported_connection_rate", r3(unsupported / (surfaced || 1)), ctx.length));
  rows.push(m("context_retrieval", "memory", "after_creation_accuracy", r3(afterOk / (afterN || 1)), ctx.length));
  rows.push(m("context_retrieval", "memory", "causal_labels", causal, ctx.length));
  rows.push(m("context_retrieval", "rules", "recall", 0, ctx.length)); // the old engine has no world context at all
  for (const metric of ["word_error_rate", "timestamp_attribution"]) for (const b of ["memory", "model", "llm"] as const) rows.push({ category: "transcription", baseline: b, metric, value: null, n: 0, status: "not_configured" });
  return rows;
}

const ev = (id: string, title: string, earliest: string, latest: string, categories: string[], entities: string[], place: string | null = null, scope = "national"): WorldEvent => ({ id, title, earliest, latest, categories, entities, place, scope, verification: "approved" });
/** Small synthetic SENTI-003 dataset written by Loumilab. Fictional events; no personal data. */
export const SENTI003_RECORDS: TemporalRecord[] = [
  { type: "date", input: "1968-04-04", expect: { precision: "day", earliest: "1968-04-04", latest: "1968-04-04" } },
  { type: "date", input: "April 4, 1968", expect: { precision: "day", earliest: "1968-04-04", latest: "1968-04-04" } },
  { type: "date", input: "March 1968", expect: { precision: "month", earliest: "1968-03-01", latest: "1968-03-31" } },
  { type: "date", input: "1968", expect: { precision: "year", earliest: "1968-01-01", latest: "1968-12-31" } },
  { type: "date", input: "circa 1920", expect: { precision: "year", earliest: "1918-01-01", latest: "1922-12-31" } },
  { type: "date", input: "late 1960s", expect: { precision: "decade", earliest: "1967-01-01", latest: "1969-12-31" } },
  { type: "date", input: "the 1930s", expect: { precision: "decade", earliest: "1930-01-01", latest: "1939-12-31" } },
  { type: "date", input: "between 1935 and 1940", expect: { precision: "range", earliest: "1935-01-01", latest: "1940-12-31" } },
  { type: "date", input: "unknown", expect: { precision: "unknown", earliest: null, latest: null } },
  { type: "date", input: "1940 to 1935", expect: { precision: "unknown", earliest: null, latest: null } },
  { type: "context", source: { date: "1968", text: "The Harbor Strike left the docks of Port Ellis silent all winter." },
    events: [ev("s1", "Harbor Strike", "1967-11-01", "1968-02-28", ["labor"], ["Dockworkers Union"], "Port Ellis", "local"), ev("s2", "Northland Tariff Act", "1968-06-01", "1968-06-01", ["economics"], ["Northland"])], relevant: ["s1"], after: [] },
  { type: "context", source: { date: "late 1960s", text: "She wrote of rain and her mother's kitchen." },
    events: [ev("c1", "Capital March", "1968-08-01", "1968-08-01", ["civil_rights"], ["Ada Reyes"])], relevant: [], after: [] },
  { type: "context", source: { date: "March 1968", text: "Ada Reyes spoke to us in the square." },
    events: [ev("a1", "Capital March", "1968-08-01", "1968-08-01", ["civil_rights"], ["Ada Reyes"]), ev("a2", "Old Treaty", "1950-01-01", "1950-01-01", ["international"], [])], relevant: ["a1"], after: ["a1"] },
];
