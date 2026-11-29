import { useState } from "react";
import { studio, fmtDate } from "@/lib/senti/studio";
import { cn } from "@/lib/utils";
import { ghost, inp } from "@/components/senti/studio/StudioShell";
import { DATE_KINDS, describeRange, parseDate, type DateKind } from "../../../../supabase/functions/_shared/sentiTime";

type SrcDate = { id: string; source_id: string; kind: string; original_text: string; earliest: string | null; latest: string | null; precision: any; verification: string; version: number; superseded_by: string | null; created_at: string; note: string | null };
type Src = { id: string; title: string; media_type?: string; processing_status?: string; perspective_note?: string | null; metadata: Record<string, string> };
const STATUS: Record<string, string> = { uploaded: "Uploaded", awaiting_transcript: "Awaiting transcript", processing: "Processing", completed: "Completed", failed: "Failed" };

export const playerId = (sourceId: string) => `senti-player-${sourceId}`;

/** Dates, perspective, media and transcript for one source. Every date change keeps the earlier value. */
export default function SourceDetails({ src, dates, mediaUrl, onChange }: { src: Src; dates: SrcDate[]; mediaUrl?: string; onChange: () => void }) {
  const mine = dates.filter((d) => d.source_id === src.id);
  const active = mine.filter((d) => !d.superseded_by);
  const [editing, setEditing] = useState(false); const [kind, setKind] = useState<DateKind>(src.media_type && src.media_type !== "document" && src.media_type !== "image" ? "recorded" : "created");
  const [text, setText] = useState(""); const [ver, setVer] = useState("unverified");
  const [persp, setPersp] = useState(src.perspective_note ?? ""); const [hist, setHist] = useState(false);
  const [tx, setTx] = useState(""); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null);
  const av = src.media_type === "audio" || src.media_type === "video";

  const saveDate = async () => { setBusy(true); try { await studio("set_date", { source_id: src.id, kind, text: text.trim() || "unknown", verification: ver }); setText(""); setEditing(false); onChange(); } catch (e) { setMsg((e as Error).message); } setBusy(false); };
  const savePersp = async () => { if ((src.perspective_note ?? "") === persp.trim()) return; try { await studio("set_perspective", { source_id: src.id, note: persp.trim() }); onChange(); } catch (e) { setMsg((e as Error).message); } };
  const saveTx = async () => { setBusy(true); setMsg(null); try { const r = await studio<{ segments: number; timed: boolean; version: number }>("attach_transcript", { source_id: src.id, transcript: tx }); setTx(""); setMsg(`Transcript version ${r.version} saved · ${r.segments} lines${r.timed ? " with timestamps" : ""}.`); onChange(); } catch (e) { setMsg((e as Error).message); } setBusy(false); };
  const p = parseDate(text);

  return (
    <div className="mb-3 space-y-3 rounded-2xl border border-atmo-ivory/10 bg-atmo-obsidian/40 p-3 text-sm">
      {mediaUrl && (src.media_type === "image" ? <img src={mediaUrl} alt={src.title} className="max-h-56 w-full rounded-xl object-contain" />
        : src.media_type === "video" ? <video id={playerId(src.id)} src={mediaUrl} controls preload="metadata" className="max-h-56 w-full rounded-xl" />
        : <audio id={playerId(src.id)} src={mediaUrl} controls preload="metadata" className="w-full" />)}
      {src.media_type && src.media_type !== "document" && <p className="text-xs text-atmo-ivory/55">Status: <span className="text-atmo-ivory">{STATUS[src.processing_status ?? "completed"]}</span></p>}

      <div>
        <div className="flex items-center justify-between gap-2"><p className="text-[11px] uppercase tracking-wider text-atmo-ivory/45">Dates</p><button className="text-xs underline text-atmo-ivory/60" onClick={() => setEditing((v) => !v)}>{editing ? "Cancel" : "Add or correct"}</button></div>
        {active.length ? <ul className="mt-1 space-y-1">{active.map((d) => <li key={d.id} className="flex flex-wrap justify-between gap-2"><span>{DATE_KINDS[d.kind as DateKind]}: <span className="text-atmo-ivory">“{d.original_text}”</span></span><span className="text-xs text-atmo-ivory/45">{describeRange(d)} · {d.verification}{d.version > 1 ? ` · v${d.version}` : ""}</span></li>)}</ul>
          : <p className="mt-1 text-xs text-atmo-ivory/45">No dates yet. Unknown is fine.</p>}
        {mine.length > active.length && <button className="mt-1 text-xs text-atmo-ivory/45 underline" onClick={() => setHist((v) => !v)}>{hist ? "Hide" : "Show"} earlier values ({mine.length - active.length})</button>}
        {hist && <ul className="mt-1 space-y-0.5 text-xs text-atmo-ivory/40">{mine.filter((d) => d.superseded_by).map((d) => <li key={d.id}>{DATE_KINDS[d.kind as DateKind]} v{d.version}: “{d.original_text}” · replaced {fmtDate(d.created_at)}</li>)}</ul>}
        {editing && <div className="mt-2 space-y-2">
          <div className="grid gap-2 sm:grid-cols-3">
            <select className={inp} value={kind} onChange={(e) => setKind(e.target.value as DateKind)} aria-label="Which date">{(["created", "published", "recorded", "broadcast", "described"] as DateKind[]).map((k) => <option key={k} value={k}>{DATE_KINDS[k]}</option>)}</select>
            <input className={inp} value={text} onChange={(e) => setText(e.target.value)} maxLength={80} placeholder="e.g. circa 1920, or unknown" aria-label="Date wording" />
            <select className={inp} value={ver} onChange={(e) => setVer(e.target.value)} aria-label="Verification"><option value="unverified">Unverified</option><option value="verified">Verified</option><option value="disputed">Disputed</option></select>
          </div>
          <p className="text-xs text-atmo-ivory/45">{!text.trim() ? "Leave empty to record it as unknown." : p.precision === "unknown" ? "Senti can't read this as a date; it will be stored as unknown with your wording." : `Read as ${describeRange(p)} (${p.precision}).`}</p>
          <button className={ghost} onClick={saveDate} disabled={busy}>Save date</button>
        </div>}
      </div>

      <div><p className="text-[11px] uppercase tracking-wider text-atmo-ivory/45">Perspective & provenance</p>
        <textarea className={cn(inp, "mt-1")} rows={2} value={persp} onChange={(e) => setPersp(e.target.value)} onBlur={savePersp} maxLength={1000} placeholder="Whose perspective does this represent? What is known about its origin? Senti never guesses this." aria-label="Perspective and provenance" /></div>

      {av && <div><p className="text-[11px] uppercase tracking-wider text-atmo-ivory/45">{src.processing_status === "awaiting_transcript" ? "Add a transcript" : "Correct the transcript"}</p>
        <p className="mt-1 text-xs text-atmo-ivory/45">Paste plain text or .srt/.vtt captions. Automatic transcription isn't configured. {src.processing_status !== "awaiting_transcript" && "A correction is saved as a new version and updates passage wording; earlier versions are kept."}</p>
        <textarea className={cn(inp, "mt-1 font-mono text-xs")} rows={4} value={tx} onChange={(e) => setTx(e.target.value)} maxLength={120000} aria-label="Transcript" placeholder={"1\n00:00:01,000 --> 00:00:04,000\nHost: Good evening."} />
        <div className="mt-2 flex flex-wrap items-center gap-2"><label className={cn(ghost, "cursor-pointer")}>Load .srt/.vtt/.txt<input type="file" accept=".srt,.vtt,.txt" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setTx(await f.text()); e.target.value = ""; }} /></label><button className={ghost} onClick={saveTx} disabled={busy || tx.trim().length < 2}>Save transcript</button></div>
      </div>}
      {msg && <p className="text-xs text-atmo-copper" aria-live="polite">{msg}</p>}
    </div>
  );
}
