import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import StudioShell, { Card, Empty, Field, Pill, btn, ghost, inp } from "@/components/senti/studio/StudioShell";
import { fmtDate, studio, useResearcher } from "@/lib/senti/studio";

const LABELS: Record<string, string> = { documented: "Documented relationship", thematic: "Thematic relationship", temporal_only: "Same time/place only", none: "No supported relationship" };
const WORLD: Record<string, string> = { recorded: "Recorded statement", verified: "Verified historical", inferred: "Inferred", hypothesis: "Hypothesis", conflicting: "Conflicting evidence", unknown: "Unknown" };

export default function StudioAdaptive() {
  const { access, uid } = useResearcher();
  const [status, setStatus] = useState<any>(null);
  const [hyps, setHyps] = useState<any[]>([]);
  const [pairs, setPairs] = useState<any[]>([]);
  const [fb, setFb] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [rels, setRels] = useState<any[]>([]);
  const [explorations, setExplorations] = useState<any[]>([]);
  const [wk, setWk] = useState("");
  const [pair, setPair] = useState({ a: "", b: "" });
  const [pred, setPred] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [s, h, p, f, m, r, e] = await Promise.all([
      studio("learn_status").catch(() => null),
      supabase.from("senti_hypotheses").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("senti_pair_examples").select("id,a_text,b_text,label,split,origin,created_at").order("created_at", { ascending: false }).limit(50),
      supabase.from("senti_feedback").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("senti_model_versions").select("id,version,algorithm,status,metrics,train_ms,size_bytes,limitations,created_at").order("version", { ascending: false }),
      supabase.from("senti_relations").select("id,source_key,predicate,target_key,world_kind,support,contradict,updated_at").order("updated_at", { ascending: false }).limit(60),
      supabase.from("senti_explorations").select("id,title").order("created_at", { ascending: false }).limit(30),
    ]);
    setStatus(s); setHyps(h.data ?? []); setPairs(p.data ?? []); setFb(f.data ?? []); setModels(m.data ?? []); setRels(r.data ?? []); setExplorations(e.data ?? []);
  }, []);
  useEffect(() => { if (access === "ok") load(); }, [access, load]);
  const run = async (op: string, body: Record<string, unknown>, ok?: string) => {
    setBusy(true);
    try { const r = await studio(op, body); if (ok) toast.success(ok); await load(); return r; } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const ask = (q: string) => { const v = window.prompt(q); return v && v.trim().length >= 3 ? v.trim() : null; };
  const r = status?.readiness;
  const shownRels = wk ? rels.filter((x) => x.world_kind === wk) : rels;

  return (
    <StudioShell title="Learning">
      <p className="mb-6 max-w-3xl text-sm text-atmo-ivory/65">Observe → Connect → Hypothesize → Test → Learn → Revise. Saving a relationship is a <strong>knowledge update</strong>. Only a training run on reviewed pairs changes the model — that is <strong>model learning</strong>. Nothing here calls a paid AI service.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="World Model">
          <div className="mb-3 flex flex-wrap gap-2">{["", ...Object.keys(WORLD)].map((k) => <button key={k} className={ghost} aria-pressed={wk === k} onClick={() => setWk(k)}>{k ? WORLD[k] : "All"}</button>)}</div>
          {!shownRels.length ? <Empty>No relationships of this kind yet.</Empty> : <ul className="max-h-80 space-y-2 overflow-y-auto text-sm">{shownRels.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-atmo-ivory/5 pb-2">
              <span>{x.source_key} <span className="text-atmo-ivory/45">{x.predicate}</span> {x.target_key}</span>
              <select className={`${inp} w-auto py-1 text-xs`} value={x.world_kind} disabled={busy} onChange={(e) => run("set_world_kind", { relation_id: x.id, world_kind: e.target.value }, "Saved as a new version")}>{Object.entries(WORLD).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            </li>))}</ul>}
          <p className="mt-3 text-xs text-atmo-ivory/45">Closeness in time is never treated as a cause.</p>
        </Card>

        <Card title="Hypotheses" action={<select className={`${inp} w-auto py-1 text-xs`} defaultValue="" disabled={busy} onChange={async (e) => { if (!e.target.value) return; const res: any = await run("propose_hypotheses", { exploration_id: e.target.value }); if (res) toast.message(`${res.created} new proposal(s)`); e.target.value = ""; }}><option value="">Propose from an exploration…</option>{explorations.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>}>
          {!hyps.length ? <Empty>No hypotheses yet. Proposals appear only when sources share names or an approved World Event.</Empty> : <ul className="max-h-96 space-y-3 overflow-y-auto text-sm">{hyps.map((h) => (
            <li key={h.id} className="rounded-2xl border border-dashed border-atmo-ivory/20 p-3">
              <div className="flex items-start justify-between gap-2"><span className="font-medium">Hypothesis: {h.statement}</span><Pill s={h.status} /></div>
              <p className="mt-1 text-atmo-ivory/65">{h.rationale}</p>
              <p className="mt-1 text-xs text-atmo-ivory/50">Still needed: {h.missing_evidence}</p>
              <details className="mt-1 text-xs text-atmo-ivory/50"><summary>Other explanations</summary><ul className="ml-4 list-disc">{(h.alternatives ?? []).map((a: string) => <li key={a}>{a}</li>)}</ul></details>
              <div className="mt-2 flex flex-wrap gap-2">{[["accepted", "Accept"], ["rejected", "Reject"], ["qualified", "Qualify"], ["needs_evaluation", "Request evaluation"]].map(([d, l]) => <button key={d} className={ghost} disabled={busy} onClick={() => { const note = ask(`Reason to ${l.toLowerCase()}:`); if (note) run("decide_hypothesis", { hypothesis_id: h.id, decision: d, note }, "Decision saved"); }}>{l}</button>)}
                <button className={ghost} disabled={busy} onClick={() => { const rationale = ask("Your feedback:"); if (rationale) run("submit_feedback", { target_type: "hypothesis", target_id: h.id, kind: "add_evidence", rationale }, "Feedback sent for review"); }}>Feedback</button></div>
              <p className="mt-1 text-[11px] text-atmo-ivory/40">{h.method} · v{h.version}</p>
            </li>))}</ul>}
        </Card>

        <Card title="Reviewed source pairs">
          <div className="space-y-2">
            <Field label="Passage A"><textarea className={inp} rows={2} value={pair.a} onChange={(e) => setPair({ ...pair, a: e.target.value })} /></Field>
            <Field label="Passage B"><textarea className={inp} rows={2} value={pair.b} onChange={(e) => setPair({ ...pair, b: e.target.value })} /></Field>
            <div className="flex flex-wrap gap-2">
              <button className={btn} disabled={busy || pair.a.length < 10 || pair.b.length < 10} onClick={async () => { if (await run("add_pair", { a_text: pair.a, b_text: pair.b }, "Pair added — label it below")) setPair({ a: "", b: "" }); }}>Add pair</button>
              <button className={ghost} disabled={busy || pair.a.length < 10 || pair.b.length < 10} onClick={async () => setPred(await run("predict", { a_text: pair.a, b_text: pair.b }))}>Predict</button>
            </div>
            {pred && <div className="rounded-2xl border border-atmo-ivory/15 p-3 text-xs"><p className="text-sm">{LABELS[pred.label]} <span className="text-atmo-ivory/50">· {pred.method === "model" ? pred.model_version : "rules (no trained model yet)"} · {pred.ms} ms</span></p>
              {pred.scores && <p className="mt-1 text-atmo-ivory/55">Uncalibrated scores: {Object.entries(pred.scores).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>}
              <p className="mt-1 text-atmo-ivory/45">Evidence features: {Object.entries(pred.evidence).map(([k, v]) => `${k} ${v}`).join(" · ")}</p></div>}
          </div>
          <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto text-sm">{pairs.map((p) => (
            <li key={p.id} className="border-b border-atmo-ivory/5 pb-2"><p className="line-clamp-1 text-atmo-ivory/70">A: {p.a_text}</p><p className="line-clamp-1 text-atmo-ivory/70">B: {p.b_text}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">{p.split && <Pill s={p.split} label={`${p.split} set`} />}{p.label ? <Pill s="fact" label={LABELS[p.label]} /> :
                Object.entries(LABELS).map(([k, l]) => <button key={k} className={ghost} disabled={busy} onClick={() => { const evidence = ask(`Evidence for "${l}":`); if (evidence) run("label_pair", { pair_id: p.id, label: k, evidence }, "Labeled"); }}>{l}</button>)}</div></li>))}</ul>
        </Card>

        <Card title="Feedback review queue">
          {!fb.length ? <Empty>No feedback yet.</Empty> : <ul className="max-h-80 space-y-2 overflow-y-auto text-sm">{fb.map((f) => (
            <li key={f.id} className="border-b border-atmo-ivory/5 pb-2"><div className="flex justify-between gap-2"><span>{f.kind.replace(/_/g, " ")} · {f.target_type}</span><Pill s={f.status} /></div>
              <p className="text-atmo-ivory/60">{f.rationale}</p><p className="text-[11px] text-atmo-ivory/40">{fmtDate(f.created_at)}</p>
              {f.status === "pending" && (f.created_by === uid ? <p className="text-xs text-atmo-ivory/45">Waiting for another researcher to review.</p> :
                <div className="mt-1 flex gap-2"><button className={ghost} disabled={busy} onClick={() => run("review_feedback", { feedback_id: f.id, approve: true }, "Approved")}>Approve</button><button className={ghost} disabled={busy} onClick={() => run("review_feedback", { feedback_id: f.id, approve: false }, "Declined")}>Decline</button></div>)}
            </li>))}</ul>}
          <p className="mt-3 text-xs text-atmo-ivory/45">Approved feedback never retrains anything by itself.</p>
        </Card>

        <Card title="senti-learn-0.1 training" className="lg:col-span-2">
          {r && <p className="text-sm text-atmo-ivory/70">Training pairs per label (need {r.min} each): {Object.entries(r.counts).map(([k, v]) => `${LABELS[k]} ${v}`).join(" · ")} · Held-out test pairs: {r.test}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={btn} disabled={busy || !r?.ready} onClick={() => run("train_model", {}, "Trained a new model version")}>{r?.ready ? "Train new version" : "Insufficient reviewed data"}</button>
            <button className={ghost} disabled={busy} onClick={async () => { const x: any = await run("export_dataset", {}); if (x) { const u = URL.createObjectURL(new Blob([x.lines], { type: "application/jsonl" })); const a = document.createElement("a"); a.href = u; a.download = "senti-pairs.jsonl"; a.click(); URL.revokeObjectURL(u); } }}>Export pairs (JSONL)</button>
            <span className="self-center text-xs text-atmo-ivory/45">External Python service: {status?.python_service === "configured" ? "configured" : "not configured"}</span>
          </div>
          <h3 className="mt-5 text-sm font-semibold">Model learning history</h3>
          {!models.length ? <Empty>No trained versions yet. Nothing has been learned.</Empty> : <ul className="mt-2 space-y-2 text-sm">{models.map((m) => (
            <li key={m.id} className="border-b border-atmo-ivory/5 pb-2"><div className="flex flex-wrap justify-between gap-2"><span className="font-mono text-xs">senti-learn-0.1 v{m.version} · {m.algorithm} · {m.train_ms} ms · {m.size_bytes} bytes · {fmtDate(m.created_at)}</span><Pill s={m.status} /></div>
              {m.metrics?.test ? <p className="text-xs text-atmo-ivory/60">Held-out: macro-F1 {m.metrics.test.macro_f1} (rules {m.metrics.rules_test.macro_f1}) · unsupported-link rate {m.metrics.test.false_positive_rate} (rules {m.metrics.rules_test.false_positive_rate})</p> : <p className="text-xs text-atmo-ivory/45">Not yet tested on held-out pairs. Run SENTI-004 in Experiments.</p>}
              <p className="text-[11px] text-atmo-ivory/40">{m.limitations}</p></li>))}</ul>}
        </Card>
      </div>
    </StudioShell>
  );
}
