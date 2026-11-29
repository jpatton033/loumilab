import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { studio } from "@/lib/senti/studio";
import { cn } from "@/lib/utils";
import { ghost, inp } from "@/components/senti/studio/StudioShell";
import { CATEGORY_NAMES, DATE_KINDS, LINK_WORDS, REASON_WORDS, SCOPES, WORLD_CATEGORIES, describeRange, type Candidate, type LinkType, type Reason } from "../../../../supabase/functions/_shared/sentiTime";

type SrcDate = { id: string; source_id: string; kind: string; original_text: string; earliest: string | null; latest: string | null; precision: any; superseded_by: string | null };
type WEvent = { id: string; title: string; description: string; date_text: string; earliest: string; latest: string; precision: any; place: string | null; scope: string; categories: string[]; claim_type: string; senti_world_event_refs?: { title: string; url: string | null; institution: string | null; rights: string | null }[] };
type LinkRow = { id: string; world_event_id: string; link_type: LinkType; decision: string; note: string | null; after_creation: boolean; version: number };
type Lens = { anchor: SrcDate | null; candidates: Candidate[]; events: WEvent[]; links: LinkRow[]; total_approved?: number; reason?: string };

const chip = (on: boolean) => cn("rounded-full border px-2.5 py-1 text-xs transition", on ? "border-atmo-copper/60 bg-atmo-copper/15 text-atmo-ivory" : "border-atmo-ivory/15 text-atmo-ivory/55 hover:text-atmo-ivory");
const yr = (d: string) => new Date(`${d}T00:00:00Z`).getTime();

export default function ContextLens({ explorationId, sources, dates }: { explorationId: string; sources: { id: string; title: string }[]; dates: SrcDate[] }) {
  const [sid, setSid] = useState(sources[0]?.id ?? "");
  const [win, setWin] = useState<number | "custom">(5); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [cats, setCats] = useState<string[]>([]); const [scopes, setScopes] = useState<string[]>([]);
  const [lens, setLens] = useState<Lens | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null); const [note, setNote] = useState(""); const [ltype, setLtype] = useState<LinkType>("temporal_overlap");

  const run = async () => {
    if (!sid) return; setBusy(true); setErr(null);
    try {
      setLens(await studio<Lens>("context_lens", { exploration_id: explorationId, source_id: sid, ...(win === "custom" ? { from: from || undefined, to: to || undefined } : { window_years: win }), categories: cats.length ? cats : undefined, scopes: scopes.length ? scopes : undefined }));
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  useEffect(() => { run(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [sid, win, cats.join(), scopes.join()]);

  const evById = useMemo(() => new Map((lens?.events ?? []).map((e) => [e.id, e])), [lens]);
  const linkBy = useMemo(() => new Map((lens?.links ?? []).map((l) => [l.world_event_id, l])), [lens]);
  const srcDates = dates.filter((d) => d.source_id === sid && !d.superseded_by && d.earliest);
  const cand = (lens?.candidates ?? []).filter((c) => linkBy.get(c.event_id)?.decision !== "rejected");
  const selEv = sel ? evById.get(sel) : null; const selC = lens?.candidates.find((c) => c.event_id === sel);

  // Timeline range: everything visible, padded a little.
  const pts = [...srcDates.flatMap((d) => [d.earliest!, d.latest!]), ...cand.flatMap((c) => { const e = evById.get(c.event_id); return e ? [e.earliest, e.latest ?? e.earliest] : []; })];
  const lo = pts.length ? Math.min(...pts.map(yr)) : 0, hi = pts.length ? Math.max(...pts.map(yr)) : 1, span = Math.max(hi - lo, 864e5 * 365);
  const pos = (d: string) => `${3 + ((yr(d) - lo) / span) * 94}%`;

  const decide = async (decision: "linked" | "rejected" | "qualified") => {
    if (!selC) return;
    try { await studio("decide_link", { exploration_id: explorationId, source_id: sid, world_event_id: selC.event_id, link_type: decision === "rejected" ? "temporal_overlap" : ltype, decision, reasons: selC.reasons, note: note.trim() || undefined }); setNote(""); run(); }
    catch (e) { setErr((e as Error).message); }
  };

  if (!sources.length) return <p className="text-sm text-atmo-ivory/50">Add a source first.</p>;
  return (
    <div>
      <p className="mb-4 rounded-2xl border border-atmo-ivory/10 p-4 text-sm text-atmo-ivory/65">Context Lens shows approved records from the Senti World Events Index around a source's date. Happening at the same time is not evidence that one thing influenced another — every suggestion says exactly why it appeared.</p>
      <div className="space-y-3">
        {sources.length > 1 && <select className={inp} value={sid} onChange={(e) => { setSid(e.target.value); setSel(null); }} aria-label="Source">{sources.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>}
        <div className="flex flex-wrap items-center gap-2 text-xs"><span className="text-atmo-ivory/45">Window</span>
          {[1, 5, 10].map((n) => <button key={n} className={chip(win === n)} onClick={() => setWin(n)}>±{n} yr{n > 1 ? "s" : ""}</button>)}
          <button className={chip(win === "custom")} onClick={() => setWin("custom")}>Custom</button>
          {win === "custom" && <><input type="date" className={cn(inp, "w-auto py-1")} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" /><input type="date" className={cn(inp, "w-auto py-1")} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" /><button className={ghost} onClick={run}>Apply</button></>}
        </div>
        <div className="flex flex-wrap gap-1.5">{WORLD_CATEGORIES.map((c) => <button key={c} className={chip(cats.includes(c))} onClick={() => setCats((x) => x.includes(c) ? x.filter((y) => y !== c) : [...x, c])}>{CATEGORY_NAMES[c]}</button>)}</div>
        <div className="flex flex-wrap gap-1.5">{SCOPES.map((s) => <button key={s} className={chip(scopes.includes(s))} onClick={() => setScopes((x) => x.includes(s) ? x.filter((y) => y !== s) : [...x, s])}><span className="capitalize">{s}</span></button>)}</div>
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-destructive">{err}</p>}
      {busy && !lens && <p className="mt-4 flex items-center gap-2 text-sm text-atmo-ivory/55"><Loader2 className="h-4 w-4 animate-spin" />Looking…</p>}
      {lens && !lens.anchor && <p className="mt-5 rounded-2xl border border-dashed border-atmo-ivory/15 p-4 text-sm text-atmo-ivory/60">This source has no known creation, recording, broadcast or publication date, so Context Lens can't place it in time. Add a date in the source panel — "circa 1920" or "late 1960s" is fine.</p>}
      {lens?.anchor && <>
        <p className="mt-5 text-xs text-atmo-ivory/50">Anchored on {DATE_KINDS[lens.anchor.kind as keyof typeof DATE_KINDS]?.toLowerCase()} date “{lens.anchor.original_text}” · {describeRange(lens.anchor)}</p>
        {/* Timeline */}
        <div className="relative mt-3 h-28 rounded-2xl border border-atmo-ivory/10 bg-atmo-obsidian/40" role="group" aria-label="Timeline">
          <div className="absolute inset-x-[3%] top-1/2 h-px bg-atmo-ivory/20" aria-hidden />
          {srcDates.map((d) => <div key={d.id} className="absolute top-2 -translate-x-1/2 text-center" style={{ left: pos(d.earliest!) }}>
            <span className="block whitespace-nowrap rounded-full bg-atmo-ivory px-2 py-0.5 text-[10px] font-medium text-atmo-obsidian">{DATE_KINDS[d.kind as keyof typeof DATE_KINDS]}</span>
            <span className="mx-auto mt-1 block h-6 w-px bg-atmo-ivory/60" /></div>)}
          {cand.map((c) => { const e = evById.get(c.event_id); if (!e) return null; return (
            <button key={c.event_id} onClick={() => setSel(c.event_id)} title={e.title} aria-label={`${e.title}, ${e.date_text}`}
              className={cn("absolute bottom-3 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 transition", sel === c.event_id ? "border-atmo-ivory bg-atmo-copper" : linkBy.get(c.event_id) ? "border-atmo-copper bg-atmo-copper/60" : "border-atmo-copper/70 bg-atmo-obsidian hover:bg-atmo-copper/40")} style={{ left: pos(e.earliest) }} />); })}
          {pts.length > 0 && <><span className="absolute bottom-0.5 left-[3%] text-[10px] text-atmo-ivory/35">{new Date(lo).getUTCFullYear()}</span><span className="absolute bottom-0.5 right-[3%] text-[10px] text-atmo-ivory/35">{new Date(lo + span).getUTCFullYear()}</span></>}
        </div>
        <p className="mt-1 text-[11px] text-atmo-ivory/40">Labels above the line: this source's dates. Dots below: world events (filled = you linked it).</p>

        {!cand.length ? <p className="mt-5 rounded-2xl border border-dashed border-atmo-ivory/15 p-4 text-sm text-atmo-ivory/60">No verified events in the index for this period{cats.length || scopes.length ? " and these filters" : ""}. Senti won't invent historical context.{lens.total_approved === 0 && " The index has no approved records yet — approve some in Library → World Events."}</p>
          : <ul className="mt-5 space-y-2">{cand.map((c) => { const e = evById.get(c.event_id)!; const l = linkBy.get(c.event_id); return (
            <li key={c.event_id}><button onClick={() => setSel(c.event_id)} className={cn("w-full rounded-2xl border p-3 text-left transition", sel === c.event_id ? "border-atmo-copper/60 bg-atmo-copper/10" : "border-atmo-ivory/10 hover:border-atmo-ivory/25")}>
              <span className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-sm text-atmo-ivory">{e.title}</span><span className="text-xs text-atmo-ivory/45">{e.date_text}{e.place ? ` · ${e.place}` : ""}</span></span>
              <span className="mt-1.5 flex flex-wrap gap-1.5">{c.reasons.map((r) => <span key={r} className={cn("rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider", r === "time_overlap" ? "border-atmo-ivory/15 text-atmo-ivory/50" : "border-atmo-copper/50 text-atmo-copper")}>{r === "time_overlap" && c.reasons.length > 1 ? "Time overlap" : REASON_WORDS[r as Reason]}</span>)}
                {c.after_creation && <span className="rounded-full border border-atmo-teal/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-atmo-ivory/75">After creation — may affect reception, not origin</span>}
                {l && <span className="rounded-full bg-atmo-ivory/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-atmo-ivory">{l.decision === "linked" ? `Linked · ${LINK_WORDS[l.link_type]}` : `Qualified · ${LINK_WORDS[l.link_type]}`}</span>}</span>
            </button></li>); })}</ul>}

        {selEv && selC && <div className="mt-4 rounded-2xl border border-atmo-copper/30 bg-atmo-charcoal/50 p-4 text-sm">
          <p className="font-medium">{selEv.title}</p>
          <p className="mt-1 text-xs text-atmo-ivory/50">{selEv.date_text} · {selEv.place ?? "place not recorded"} · {selEv.scope} · {selEv.categories.map((c) => CATEGORY_NAMES[c] ?? c).join(", ")} · recorded as {selEv.claim_type}</p>
          <p className="mt-2 text-atmo-ivory/75">{selEv.description}</p>
          {!!selEv.senti_world_event_refs?.length && <ul className="mt-2 space-y-1 text-xs">{selEv.senti_world_event_refs.map((r, i) => <li key={i}>{r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline">{r.title}</a> : r.title}{r.institution ? ` · ${r.institution}` : ""}</li>)}</ul>}
          <p className="mt-3 text-xs text-atmo-ivory/50">Why it surfaced: {selC.reasons.map((r) => REASON_WORDS[r]).join("; ")}.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <select className={inp} value={ltype} onChange={(e) => setLtype(e.target.value as LinkType)} aria-label="Kind of connection">{Object.entries(LINK_WORDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <input className={inp} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Your reasoning or evidence (optional)" aria-label="Note" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2"><button className={ghost} onClick={() => decide("linked")}>Link</button><button className={ghost} onClick={() => decide("qualified")}>Qualify</button><button className={ghost} onClick={() => decide("rejected")}>Not relevant</button></div>
          <p className="mt-2 text-[11px] text-atmo-ivory/40">Decisions are versioned; changing one keeps the earlier decision in history. Senti never labels a connection as a cause.</p>
        </div>}
      </>}
    </div>
  );
}
