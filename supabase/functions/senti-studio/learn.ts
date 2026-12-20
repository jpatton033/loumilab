// Adaptive learning operations: World Model labels, hypotheses, feedback, reviewed pairs, senti-learn-0.1 training,
// predictions and SENTI-004. Rules live in ../_shared/sentiLearn.ts. No AI model, GPU or paid service is called.
import { z } from "npm:zod@3";
import { admin } from "../_shared/auth.ts";
import { FEATURES, LABELS, LEARN_VERSION, PROPOSER_VERSION, WORLD_KINDS, features, guardSplits, memoryClassify, metrics, predict, propose, readiness, rulesClassify, splitFor, train, type Example, type PairLabel, type Weights } from "../_shared/sentiLearn.ts";

const id = z.string().uuid();
const label = z.enum(LABELS);
const ref = z.object({ source_id: id.optional(), title: z.string().max(200).optional(), date: z.string().max(80).optional() }).default({});
export const LearnBody = z.discriminatedUnion("op", [
  z.object({ op: z.literal("set_world_kind"), relation_id: id, world_kind: z.enum(WORLD_KINDS), from: z.string().max(40).optional(), to: z.string().max(40).optional(), note: z.string().max(300).optional() }),
  z.object({ op: z.literal("propose_hypotheses"), exploration_id: id }),
  z.object({ op: z.literal("decide_hypothesis"), hypothesis_id: id, decision: z.enum(["accepted", "rejected", "qualified", "needs_evaluation"]), note: z.string().trim().min(3).max(600) }),
  z.object({ op: z.literal("submit_feedback"), target_type: z.enum(["relation", "hypothesis", "prediction", "pair"]), target_id: id, kind: z.enum(["confirm", "reject", "entity_correction", "temporal_error", "add_evidence"]), rationale: z.string().trim().min(3).max(1000), evidence: z.array(z.string().max(300)).max(10).default([]) }),
  z.object({ op: z.literal("review_feedback"), feedback_id: id, approve: z.boolean(), pair: z.object({ a_text: z.string().trim().min(10).max(4000), b_text: z.string().trim().min(10).max(4000), label }).optional() }),
  z.object({ op: z.literal("add_pair"), a_text: z.string().trim().min(10).max(4000), b_text: z.string().trim().min(10).max(4000), a_ref: ref, b_ref: ref, origin: z.string().max(40).default("researcher") }),
  z.object({ op: z.literal("label_pair"), pair_id: id, label, evidence: z.string().trim().min(3).max(1000) }),
  z.object({ op: z.literal("learn_status") }),
  z.object({ op: z.literal("train_model"), epochs: z.number().int().min(50).max(2000).default(400), lr: z.number().min(0.01).max(2).default(0.5), l2: z.number().min(0).max(0.1).default(0.001), notes: z.string().max(600).optional() }),
  z.object({ op: z.literal("predict"), a_text: z.string().trim().min(10).max(4000), b_text: z.string().trim().min(10).max(4000) }),
  z.object({ op: z.literal("export_dataset") }),
]);
export const LEARN_OPS = new Set(LearnBody.options.map((o) => o.shape.op.value as string));
type B = z.infer<typeof LearnBody>;

const eventKeys = async () => ((await admin.from("senti_world_events").select("title").eq("verification", "approved").limit(2000)).data ?? []).map((e) => String(e.title).toLowerCase()).filter((t) => t.length >= 6);
const examples = async (): Promise<Example[]> => ((await admin.from("senti_pair_examples").select("id,a_text,b_text,label,split").not("label", "is", null).not("split", "is", null).limit(20000)).data ?? []).map((r) => ({ id: r.id, a: r.a_text, b: r.b_text, label: r.label as PairLabel, split: r.split as Example["split"] }));
const latestModel = async () => (await admin.from("senti_model_versions").select("*").eq("engine_version", LEARN_VERSION).neq("status", "retired").order("version", { ascending: false }).limit(1).maybeSingle()).data;

export async function handleLearn(b: B, uid: string, cors: Record<string, string>): Promise<Response> {
  const out = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  const now = () => new Date().toISOString();

  if (b.op === "set_world_kind") {
    const { data: r } = await admin.from("senti_relations").select("*").eq("id", b.relation_id).maybeSingle(); if (!r) return out({ error: "Relationship not found" }, 404);
    const { data: sess } = await admin.from("senti_sessions").select("owner_id").eq("id", r.session_id).eq("scope", "studio").maybeSingle();
    if (!sess) return out({ error: "Relationship not found" }, 404);
    if (sess.owner_id !== uid) {
      const { data: staff } = await admin.rpc("is_staff", { _user_id: uid });
      if (!staff) return out({ error: "Relationship not found" }, 404);
    }
    const { data: n, error } = await admin.from("senti_relations").update({ world_kind: b.world_kind, temporal_scope: b.from || b.to ? { from: b.from ?? null, to: b.to ?? null } : r.temporal_scope, version: r.version + 1, updated_at: now() }).eq("id", r.id).select("*").single();
    if (error) throw error;
    await admin.from("senti_relation_versions").insert({ relation_id: r.id, version: n.version, snapshot: n, reason: `world_kind:${b.world_kind}${b.note ? ` — ${b.note}` : ""}`, created_by: uid });
    return out({ relation: n });
  }
  if (b.op === "propose_hypotheses") {
    const { data: x } = await admin.from("senti_explorations").select("owner_id").eq("id", b.exploration_id).maybeSingle();
    if (!x) return out({ error: "Exploration not found" }, 404);
    if (x.owner_id !== uid) {
      const { data: staff } = await admin.rpc("is_staff", { _user_id: uid });
      if (!staff) return out({ error: "Exploration not found" }, 404);
    }
    const { data: src } = await admin.from("senti_sources").select("id,title,text").eq("exploration_id", b.exploration_id).limit(60);
    const props = propose((src ?? []).map((s) => ({ id: s.id, title: s.title, text: s.text ?? "" })), await eventKeys());
    let created = 0;
    for (const p of props) {
      const { data, error } = await admin.from("senti_hypotheses").insert({ ...p, exploration_id: b.exploration_id, method: PROPOSER_VERSION, created_by: uid }).select("*").maybeSingle();
      if (error) continue; created++; // duplicate statements are skipped
      await admin.from("senti_hypothesis_versions").insert({ hypothesis_id: data!.id, version: 1, decision: "proposed", snapshot: data, decided_by: uid });
    }
    return out({ proposed: props.length, created });
  }
  if (b.op === "decide_hypothesis") {
    const { data: h } = await admin.from("senti_hypotheses").select("*").eq("id", b.hypothesis_id).maybeSingle(); if (!h) return out({ error: "Hypothesis not found" }, 404);
    // Only the exploration's owner (or staff) decides its hypotheses.
    const { data: hx } = await admin.from("senti_explorations").select("owner_id").eq("id", h.exploration_id).maybeSingle();
    if (hx?.owner_id !== uid) {
      const { data: staff } = await admin.rpc("is_staff", { _user_id: uid });
      if (!staff) return out({ error: "Hypothesis not found" }, 404);
    }
    const { data: n } = await admin.from("senti_hypotheses").update({ status: b.decision, version: h.version + 1, updated_at: now() }).eq("id", h.id).select("*").single();
    await admin.from("senti_hypothesis_versions").insert({ hypothesis_id: h.id, version: n!.version, decision: b.decision, note: b.note, snapshot: n, decided_by: uid });
    return out({ hypothesis: n });
  }
  if (b.op === "submit_feedback") {
    const { data, error } = await admin.from("senti_feedback").insert({ target_type: b.target_type, target_id: b.target_id, kind: b.kind, rationale: b.rationale, evidence: b.evidence, created_by: uid }).select("*").single(); if (error) throw error;
    return out({ feedback: data });
  }
  if (b.op === "review_feedback") {
    const { data: f } = await admin.from("senti_feedback").select("*").eq("id", b.feedback_id).maybeSingle(); if (!f) return out({ error: "Feedback not found" }, 404);
    if (f.status !== "pending") return out({ error: "Feedback was already reviewed" }, 400);
    if (f.created_by === uid) return out({ error: "A different researcher must review this feedback" }, 403);
    await admin.from("senti_feedback").update({ status: b.approve ? "approved" : "declined", reviewed_by: uid, reviewed_at: now() }).eq("id", f.id);
    let pair = null;
    if (b.approve && b.pair) {
      const pid = crypto.randomUUID();
      pair = (await admin.from("senti_pair_examples").insert({ id: pid, a_text: b.pair.a_text, b_text: b.pair.b_text, label: b.pair.label, split: splitFor(pid), evidence: f.rationale, origin: "feedback", feedback_id: f.id, reviewed_by: uid, reviewed_at: now(), created_by: f.created_by }).select("*").single()).data;
    }
    return out({ ok: true, pair });
  }
  if (b.op === "add_pair") {
    const { data, error } = await admin.from("senti_pair_examples").insert({ a_text: b.a_text, b_text: b.b_text, a_ref: b.a_ref, b_ref: b.b_ref, origin: b.origin, created_by: uid }).select("*").single(); if (error) throw error;
    return out({ pair: data });
  }
  if (b.op === "label_pair") {
    const { data: p } = await admin.from("senti_pair_examples").select("*").eq("id", b.pair_id).maybeSingle(); if (!p) return out({ error: "Pair not found" }, 404);
    const { data, error } = await admin.from("senti_pair_examples").update({ label: b.label, evidence: b.evidence, split: p.split ?? splitFor(p.id), reviewed_by: uid, reviewed_at: now() }).eq("id", p.id).select("*").single(); if (error) throw error;
    return out({ pair: data });
  }
  if (b.op === "learn_status") return out({ readiness: readiness(await examples()), model: await latestModel(), python_service: Deno.env.get("SENTI_PYTHON_URL") ? "configured" : "not_configured" });
  if (b.op === "train_model") {
    const ex = await examples(); const r = readiness(ex);
    if (!r.ready) return out({ error: `Not enough reviewed pairs yet. Each label needs ${r.min} training pairs and the test set needs at least 4. Nothing was trained.`, readiness: r }, 400);
    const tr = ex.filter((e) => e.split === "train"); guardSplits(tr);
    const keys = await eventKeys(); const t0 = performance.now();
    const w = train(tr.map((e) => ({ x: features(e.a, e.b, keys), y: e.label })), { epochs: b.epochs, lr: b.lr, l2: b.l2 });
    const train_ms = Math.round(performance.now() - t0);
    const val = ex.filter((e) => e.split === "validation");
    const vm = val.length ? metrics(val.map((e) => e.label), val.map((e) => predict(w, features(e.a, e.b, keys)).label)) : null;
    const prev = await latestModel();
    const { data, error } = await admin.from("senti_model_versions").insert({ engine_version: LEARN_VERSION, version: (prev?.version ?? 0) + 1, algorithm: "multinomial-logistic-regression", features: [...FEATURES], weights: w,
      training_config: { epochs: b.epochs, lr: b.lr, l2: b.l2, notes: b.notes ?? null }, example_ids: { train: tr.map((e) => e.id), validation: val.map((e) => e.id) },
      metrics: { validation: vm }, train_ms, size_bytes: JSON.stringify(w).length, status: "trained",
      limitations: "Hand-built overlap/name/date/event features; English-only tokenization; scores are uncalibrated.", created_by: uid }).select("*").single();
    if (error) throw error;
    return out({ model: data });
  }
  if (b.op === "predict") {
    const keys = await eventKeys(); const m = await latestModel(); const t0 = performance.now();
    const x = features(b.a_text, b.b_text, keys);
    const res = m ? { method: "model", model_version: `${LEARN_VERSION} v${m.version}`, ...predict(m.weights as Weights, x), calibrated: false } : { method: "rules", model_version: null, label: rulesClassify(b.a_text, b.b_text, keys), calibrated: false };
    const evidence = Object.fromEntries(FEATURES.map((f, i) => [f, Math.round(x[i] * 1000) / 1000]));
    const ms = Math.round(performance.now() - t0);
    const { data } = await admin.from("senti_predictions").insert({ model_version_id: m?.id ?? null, method: res.method, input: { a: b.a_text.slice(0, 500), b: b.b_text.slice(0, 500) }, output: { ...res, evidence }, ms, created_by: uid }).select("id").single();
    return out({ prediction_id: data?.id, ...res, evidence, ms, note: "Scores are uncalibrated and describe only this model's features." });
  }
  if (b.op === "export_dataset") {
    const ex = await examples();
    return out({ format: "jsonl", schema: { id: "uuid", a: "text", b: "text", label: LABELS, split: ["train", "validation", "test"] }, contract: { train: "POST {SENTI_PYTHON_URL}/train {examples: train+validation}", predict: "POST {SENTI_PYTHON_URL}/predict {a,b} -> {label, scores, calibrated}" },
      lines: ex.map((e) => JSON.stringify({ id: e.id, a: e.a, b: e.b, label: e.label, split: e.split })).join("\n") });
  }
  return out({ error: "Unknown operation" }, 400);
}

/** SENTI-004: rules vs memory vs trained model on the same held-out test pairs. Only real measurements are recorded. */
export async function runSenti004(runId: string) {
  const ex = await examples(); const test = ex.filter((e) => e.split === "test"); const keys = await eventKeys();
  const truth = test.map((e) => e.label);
  const rows: Record<string, unknown>[] = [];
  const record = (baseline: string, m: ReturnType<typeof metrics> | null, ms: number) => {
    if (!m) { rows.push({ run_id: runId, category: "generalization", baseline, metric: "macro_f1", value: null, n: 0, status: "not_configured" }); return; }
    for (const [metric, value] of [["accuracy", m.accuracy], ["macro_f1", m.macro_f1], ["false_positive_rate", m.false_positive_rate], ["ms_per_pair", test.length ? ms / test.length : 0]] as const)
      rows.push({ run_id: runId, category: "generalization", baseline, metric, value, n: m.n, status: "measured" });
  };
  if (!test.length) return { rows: [], error: "No reviewed held-out test pairs yet. Label source pairs first; nothing was measured." };
  let t = performance.now(); const rm = metrics(truth, test.map((e) => rulesClassify(e.a, e.b, keys))); record("rules", rm, performance.now() - t);
  t = performance.now(); const mm = metrics(truth, test.map((e) => memoryClassify(e.a, e.b))); record("memory", mm, performance.now() - t);
  const m = await latestModel();
  if (m) {
    t = performance.now(); const tm = metrics(truth, test.map((e) => predict(m.weights as Weights, features(e.a, e.b, keys)).label)); record("model", tm, performance.now() - t);
    const passed = tm.macro_f1 > rm.macro_f1 && tm.false_positive_rate <= rm.false_positive_rate;
    await admin.from("senti_model_versions").update({ status: passed ? "evaluated" : "failed_evaluation", metrics: { ...(m.metrics as object), test: tm, rules_test: rm, memory_test: mm, passed } }).eq("id", m.id);
    if (passed) await admin.from("senti_engine_versions").update({ status: "operational", released_at: new Date().toISOString() }).eq("id", LEARN_VERSION);
  } else record("model", null, 0);
  return { rows };
}
