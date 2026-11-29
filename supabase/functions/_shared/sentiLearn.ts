// senti-learn-0.1 — pure, deterministic learning rules (no AI calls, no network).
// Relationship classification over source pairs: documented / thematic / temporal_only / none.
export const LEARN_VERSION = "senti-learn-0.1";
export const PROPOSER_VERSION = "senti-learn-proposer-0.1";
export const LABELS = ["documented", "thematic", "temporal_only", "none"] as const;
export type PairLabel = typeof LABELS[number];
export type Split = "train" | "validation" | "test";
export const MIN_PER_CLASS = 40;
export const WORLD_KINDS = ["recorded", "verified", "inferred", "hypothesis", "conflicting", "unknown"] as const;

const STOP = new Set("the a an and or of to in on at for by with from as is was were be been are it this that these those he she they we you i his her their our its not but into over after before about than then so such".split(" "));
export const tokens = (s: string) => (s.toLowerCase().match(/[a-z][a-z'-]{2,}/g) ?? []).filter((w) => !STOP.has(w));
export const names = (s: string) => new Set((s.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g) ?? []).filter((n) => !STOP.has(n.toLowerCase())).map((n) => n.toLowerCase()));
export const years = (s: string) => new Set((s.match(/\b1[5-9]\d\d\b|\b20\d\d\b/g) ?? []).map(Number));
const jac = <T,>(a: Set<T>, b: Set<T>) => { if (!a.size && !b.size) return 0; let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };
const inter = <T,>(a: Set<T>, b: Set<T>) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i; };

export const FEATURES = ["bias", "word_overlap", "shared_names", "name_overlap", "shared_year", "year_gap", "shared_events", "explicit_ref", "length_ratio"] as const;
/** eventKeys: lowercase names of approved World Events, so a shared event mention is a feature (never a cause). */
export function features(a: string, b: string, eventKeys: string[] = []): number[] {
  const ta = new Set(tokens(a)), tb = new Set(tokens(b)), na = names(a), nb = names(b), ya = years(a), yb = years(b);
  const la = a.toLowerCase(), lb = b.toLowerCase();
  const ev = eventKeys.filter((k) => k && la.includes(k) && lb.includes(k)).length;
  let gap = 1; if (ya.size && yb.size) gap = Math.min(...[...ya].flatMap((x) => [...yb].map((y) => Math.abs(x - y)))) / 10;
  const explicit = /\b(according to|quoted|in response to|replied|said of|referring to|following the)\b/i.test(a + " " + b) && inter(na, nb) > 0 ? 1 : 0;
  return [1, jac(ta, tb), Math.min(inter(na, nb), 5) / 5, jac(na, nb), inter(ya, yb) > 0 ? 1 : 0, Math.min(gap, 1), Math.min(ev, 3) / 3, explicit, Math.min(a.length, b.length) / Math.max(a.length, b.length, 1)];
}

/** Deterministic baseline (rules) — what Senti did before learning. */
export function rulesClassify(a: string, b: string, eventKeys: string[] = []): PairLabel {
  const f = features(a, b, eventKeys);
  if (f[7] === 1 || (f[2] >= 0.4 && f[6] > 0)) return "documented";
  if (f[1] >= 0.12 || f[3] >= 0.2) return "thematic";
  if (f[4] === 1 || f[6] > 0) return "temporal_only";
  return "none";
}

/** Structured-memory baseline: shared entities only. */
export function memoryClassify(a: string, b: string): PairLabel {
  const s = inter(names(a), names(b));
  return s >= 2 ? "documented" : s === 1 ? "thematic" : years(a).size && inter(years(a), years(b)) ? "temporal_only" : "none";
}

/** Stable split assignment from an id (70/15/15). Once stored, the DB locks it. */
export function splitFor(id: string): Split {
  let h = 2166136261; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  const r = (h >>> 0) % 100; return r < 70 ? "train" : r < 85 ? "validation" : "test";
}

export type Example = { id: string; a: string; b: string; label: PairLabel; split: Split };
export function readiness(ex: Example[]) {
  const counts = Object.fromEntries(LABELS.map((l) => [l, ex.filter((e) => e.split === "train" && e.label === l).length])) as Record<PairLabel, number>;
  const test = ex.filter((e) => e.split === "test").length;
  const ready = LABELS.every((l) => counts[l] >= MIN_PER_CLASS) && test >= LABELS.length;
  return { ready, counts, test, min: MIN_PER_CLASS };
}
/** Throws if any held-out example would reach training. */
export function guardSplits(train: Example[]) {
  const bad = train.filter((e) => e.split !== "train");
  if (bad.length) throw new Error(`Held-out examples cannot be trained on (${bad.length} found)`);
}

export type Weights = number[][]; // [label][feature]
const softmax = (z: number[]) => { const m = Math.max(...z); const e = z.map((v) => Math.exp(v - m)); const s = e.reduce((x, y) => x + y, 0); return e.map((v) => v / s); };
export function scores(w: Weights, x: number[]) { return softmax(w.map((r) => r.reduce((s, v, i) => s + v * x[i], 0))); }
export function predict(w: Weights, x: number[]): { label: PairLabel; scores: Record<PairLabel, number> } {
  const p = scores(w, x); const i = p.indexOf(Math.max(...p));
  return { label: LABELS[i], scores: Object.fromEntries(LABELS.map((l, k) => [l, Math.round(p[k] * 1000) / 1000])) as Record<PairLabel, number> };
}
/** Multinomial logistic regression, full-batch gradient descent with L2. Deterministic (zero init). */
export function train(data: { x: number[]; y: PairLabel }[], cfg = { epochs: 400, lr: 0.5, l2: 0.001 }): Weights {
  const k = LABELS.length, d = data[0]?.x.length ?? FEATURES.length;
  const w: Weights = Array.from({ length: k }, () => Array(d).fill(0));
  for (let ep = 0; ep < cfg.epochs; ep++) {
    const g = Array.from({ length: k }, () => Array(d).fill(0));
    for (const { x, y } of data) { const p = scores(w, x); const yi = LABELS.indexOf(y); for (let c = 0; c < k; c++) { const err = p[c] - (c === yi ? 1 : 0); for (let j = 0; j < d; j++) g[c][j] += err * x[j]; } }
    for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) w[c][j] -= cfg.lr * (g[c][j] / data.length + cfg.l2 * w[c][j]);
  }
  return w.map((r) => r.map((v) => Math.round(v * 1e6) / 1e6));
}

export type Metrics = { n: number; accuracy: number; macro_f1: number; false_positive_rate: number; per_label: Record<PairLabel, { precision: number; recall: number; f1: number }> };
/** false_positive_rate: share of true "none" pairs given any connection (the unsupported-link rate). */
export function metrics(truth: PairLabel[], pred: PairLabel[]): Metrics {
  const n = truth.length; const r = (v: number) => Math.round(v * 1000) / 1000;
  const per = Object.fromEntries(LABELS.map((l) => {
    const tp = truth.filter((t, i) => t === l && pred[i] === l).length, fp = pred.filter((p, i) => p === l && truth[i] !== l).length, fn = truth.filter((t, i) => t === l && pred[i] !== l).length;
    const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0;
    return [l, { precision: r(precision), recall: r(recall), f1: r(precision + recall ? (2 * precision * recall) / (precision + recall) : 0) }];
  })) as Metrics["per_label"];
  const negs = truth.map((t, i) => [t, pred[i]]).filter(([t]) => t === "none");
  return { n, accuracy: r(n ? truth.filter((t, i) => t === pred[i]).length / n : 0), macro_f1: r(LABELS.reduce((s, l) => s + per[l].f1, 0) / LABELS.length),
    false_positive_rate: r(negs.length ? negs.filter(([, p]) => p !== "none").length / negs.length : 0), per_label: per };
}

export type Source = { id: string; title: string; text: string };
export type Proposal = { statement: string; rationale: string; supporting: string[]; alternatives: string[]; missing_evidence: string; source_ids: string[] };
/** Bounded hypothesis proposer: pairs of sources sharing ≥2 names or an approved World Event. Never claims causation. */
export function propose(sources: Source[], eventKeys: string[] = [], limit = 20): Proposal[] {
  const out: Proposal[] = [];
  for (let i = 0; i < sources.length && out.length < limit; i++) for (let j = i + 1; j < sources.length && out.length < limit; j++) {
    const A = sources[i], B = sources[j]; const shared = [...names(A.text)].filter((n) => names(B.text).has(n));
    const ev = eventKeys.filter((k) => A.text.toLowerCase().includes(k) && B.text.toLowerCase().includes(k));
    if (shared.length < 2 && !ev.length) continue;
    out.push({ statement: `"${A.title}" and "${B.title}" may be related`,
      rationale: [shared.length ? `Both mention ${shared.slice(0, 5).join(", ")}` : "", ev.length ? `Both reference the World Event(s): ${ev.join(", ")}` : ""].filter(Boolean).join(". ") + ".",
      supporting: [...shared.slice(0, 5).map((s) => `name:${s}`), ...ev.map((e) => `event:${e}`)],
      alternatives: ["Shared names may refer to different people or places.", "Both sources may only share a period, not a substantive connection.", "One source may be summarizing common public knowledge rather than responding to the other."],
      missing_evidence: "A direct reference, quotation or documented exchange between the sources, or an independent record linking them.",
      source_ids: [A.id, B.id] });
  }
  return out;
}
