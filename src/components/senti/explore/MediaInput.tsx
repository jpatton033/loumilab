import { useRef, useState } from "react";
import { Film, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { studio } from "@/lib/senti/studio";
import { sha256 } from "@/lib/senti/extract";
import { inp, btn, ghost } from "@/components/senti/studio/StudioShell";
import { MEDIA_LIMITS, checkMedia, describeRange, mediaKind, parseDate, type MediaType } from "../../../../supabase/functions/_shared/sentiTime";

/** Date input that shows how Senti reads the wording and always allows "unknown". */
export function DateField({ label, value, onChange, unknown, onUnknown }: { label: string; value: string; onChange: (v: string) => void; unknown: boolean; onUnknown: (v: boolean) => void }) {
  const p = parseDate(value);
  return (
    <div className="mt-3 rounded-2xl border border-atmo-copper/25 bg-atmo-obsidian/40 p-3">
      <label className="block text-sm text-atmo-ivory">{label}</label>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <input className={cn(inp, "max-w-xs")} disabled={unknown} placeholder="e.g. April 1968, circa 1920, late 1960s" value={unknown ? "" : value} maxLength={80} onChange={(e) => onChange(e.target.value)} aria-label={label} />
        <label className="flex items-center gap-2 text-xs text-atmo-ivory/65"><input type="checkbox" checked={unknown} onChange={(e) => onUnknown(e.target.checked)} />I don't know</label>
      </div>
      <p className="mt-1.5 text-xs text-atmo-ivory/45" aria-live="polite">
        {unknown ? "Saved as unknown. You can add it later." : !value.trim() ? "Exact dates, months, years, decades and ranges all work. Senti keeps your wording." : p.precision === "unknown" ? "Senti can't read this wording as a date yet. It will be saved as unknown, with your wording kept." : `Senti reads this as ${describeRange(p)} (${p.precision}).`}
      </p>
    </div>
  );
}

const mb = (n: number) => `${Math.round(n / 1024 / 1024)} MB`;

/** One Add Source flow for audio, video and images. Stores privately; never claims to have analysed media. */
export default function MediaInput({ explorationId, onDone }: { explorationId?: string; onDone: (explorationId: string) => void }) {
  const [file, setFile] = useState<File | null>(null); const [kind, setKind] = useState<MediaType | null>(null);
  const [title, setTitle] = useState(""); const [duration, setDuration] = useState<number | null>(null);
  const [date, setDate] = useState(""); const [unknown, setUnknown] = useState(false); const [broadcast, setBroadcast] = useState("");
  const [meta, setMeta] = useState({ speaker: "", location: "", attribution: "", original_publication: "" });
  const [description, setDescription] = useState(""); const [perspective, setPerspective] = useState(""); const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null); const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  const pick = (f: File) => {
    setError(null);
    const e = checkMedia(f.name, f.size, f.type); if (e) return setError(e);
    const k = mediaKind(f.name, f.type)!; setFile(f); setKind(k); setTitle((t) => t || f.name.replace(/\.[^.]+$/, ""));
    if (k !== "image") { const el = document.createElement(k); el.preload = "metadata"; el.src = URL.createObjectURL(f); el.onloadedmetadata = () => { if (isFinite(el.duration)) setDuration(Math.round(el.duration * 1000)); URL.revokeObjectURL(el.src); }; }
  };
  const submit = async () => {
    if (!file || !kind) return;
    setError(null);
    try {
      setBusy("Checking the file");
      const hash = await sha256(await file.arrayBuffer());
      let eid = explorationId;
      if (!eid) eid = (await studio<{ exploration: { id: string } }>("create_exploration", { title: title.trim() || file.name })).exploration.id;
      setBusy("Saving privately");
      const { data: { user } } = await supabase.auth.getUser();
      const path = `${user!.id}/${eid}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_").slice(-80)}`;
      const up = await supabase.storage.from("senti-media").upload(path, file, { contentType: file.type || undefined });
      if (up.error) throw new Error("The file couldn't be saved. Please try again.");
      const dates = [{ kind: kind === "image" ? "created" : "recorded", text: unknown ? "unknown" : date.trim() }, ...(broadcast.trim() ? [{ kind: "broadcast", text: broadcast.trim() }] : [])].filter((d) => d.text);
      const r = await studio<{ duplicate?: { title: string } }>("add_media_source", { exploration_id: eid, title: title.trim() || file.name, media: kind, file_path: path, sha256: hash, mime: file.type || "application/octet-stream", bytes: file.size, duration_ms: duration, description: kind === "image" ? description : undefined, dates, perspective_note: perspective.trim() || undefined, metadata: Object.fromEntries(Object.entries(meta).filter(([, v]) => v.trim())), research_consent: consent });
      if (r.duplicate) { setBusy(null); return setError(`This exact file is already in your Library as “${r.duplicate.title}”, so it wasn't added again.`); }
      setBusy(null); setFile(null); setKind(null); setTitle(""); setDescription(""); onDone(eid);
    } catch (e) { setBusy(null); setError(e instanceof Error ? e.message : "Something went wrong."); }
  };

  if (!file) return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-atmo-ivory/20 px-6 py-10 text-center">
      <Film className="h-7 w-7 text-atmo-copper" aria-hidden />
      <p className="text-sm text-atmo-ivory/75">Radio broadcasts, speeches, interviews, footage, photographs, posters or scans.</p>
      <button type="button" className={ghost} onClick={() => ref.current?.click()}>Choose a file</button>
      <p className="text-xs text-atmo-ivory/45">Audio up to {mb(MEDIA_LIMITS.audio)} · video up to {mb(MEDIA_LIMITS.video)} · images up to {mb(MEDIA_LIMITS.image)}. Stored privately.</p>
      <input ref={ref} type="file" accept="audio/*,video/*,image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ""; }} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
  return (
    <div>
      <p className="mb-2 text-xs text-atmo-ivory/55"><span className="text-atmo-ivory">{file.name}</span> · {kind} · {mb(file.size) === "0 MB" ? "under 1 MB" : mb(file.size)}{duration ? ` · ${Math.round(duration / 1000)} s` : ""} <button className="underline" onClick={() => setFile(null)}>Remove</button></p>
      <input className={inp} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} aria-label="Title" />
      <DateField label={kind === "image" ? "When was this made or taken?" : "When was this recorded?"} value={date} onChange={setDate} unknown={unknown} onUnknown={setUnknown} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {kind !== "image" && <input className={inp} placeholder="Broadcast date (optional)" aria-label="Broadcast date" value={broadcast} maxLength={80} onChange={(e) => setBroadcast(e.target.value)} />}
        <input className={inp} placeholder={kind === "image" ? "Photographer or artist" : "Speaker"} aria-label="Speaker" value={meta.speaker} maxLength={120} onChange={(e) => setMeta({ ...meta, speaker: e.target.value })} />
        <input className={inp} placeholder="Location" aria-label="Location" value={meta.location} maxLength={120} onChange={(e) => setMeta({ ...meta, location: e.target.value })} />
        <input className={inp} placeholder="Original publication or station" aria-label="Original publication" value={meta.original_publication} maxLength={200} onChange={(e) => setMeta({ ...meta, original_publication: e.target.value })} />
        <input className={inp} placeholder="Source and attribution (archive, rights)" aria-label="Attribution" value={meta.attribution} maxLength={200} onChange={(e) => setMeta({ ...meta, attribution: e.target.value })} />
        <input className={cn(inp, "sm:col-span-2")} placeholder="Whose perspective is this? What's known about its origin? (optional)" aria-label="Perspective and provenance" value={perspective} maxLength={1000} onChange={(e) => setPerspective(e.target.value)} />
      </div>
      {kind === "image" ? <textarea className={cn(inp, "mt-3")} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={20000} placeholder="Describe what's in the image, or type any visible text. Senti doesn't read images itself, so it only uses what you write here." aria-label="Image description" />
        : <p className="mt-3 rounded-2xl border border-dashed border-atmo-ivory/15 p-3 text-xs text-atmo-ivory/60">Automatic transcription isn't set up yet. After saving, add a transcript you have (plain text, or .srt/.vtt captions with timestamps). Senti won't treat the recording as read until then.</p>}
      <label className="mt-3 flex items-start gap-2 text-xs text-atmo-ivory/55"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />Loumilab may use this source in Senti research. Leave unchecked to keep it private to you.</label>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex items-center gap-4"><button className={cn(btn, "px-6")} onClick={submit} disabled={!!busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}{explorationId ? "Add to exploration" : "Save and explore"}</button>{busy && <p aria-live="polite" className="text-sm text-atmo-copper">{busy}…</p>}</div>
    </div>
  );
}
