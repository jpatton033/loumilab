import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import StudioShell, { Card, Empty, Field, Pill, btn, ghost, inp } from "@/components/senti/studio/StudioShell";
import { studio, fmtDate, useResearcher } from "@/lib/senti/studio";
import { cn } from "@/lib/utils";
import { CATEGORY_NAMES, SCOPES, WORLD_CATEGORIES, describeRange, parseDate } from "../../../../supabase/functions/_shared/sentiTime";

type Ref = { title: string; url: string | null; institution: string | null; rights: string | null };
type Ev = { id: string; title: string; description: string; date_text: string; earliest: string; latest: string; precision: any; place: string | null; scope: string; categories: string[]; entities: string[]; claim_type: string; verification: string; version: number; updated_at: string; senti_world_event_refs: Ref[] };
const blank = { title: "", description: "", date_text: "", place: "", scope: "national", categories: [] as string[], entities: "", claim_type: "fact", ref_title: "", ref_url: "", ref_institution: "", ref_rights: "" };

export default function WorldEvents() {
  const { access } = useResearcher();
  const [rows, setRows] = useState<Ev[] | null>(null); const [f, setF] = useState(blank); const [edit, setEdit] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "draft" | "approved" | "rejected">("all"); const [hist, setHist] = useState<Record<string, any[]>>({});
  const load = useCallback(async () => { const { data } = await supabase.from("senti_world_events").select("*, senti_world_event_refs(title, url, institution, rights)").order("earliest"); setRows((data ?? []) as Ev[]); }, []);
  useEffect(() => { if (access === "ok") load(); }, [access, load]);

  const save = async () => {
    try {
      await studio("world_event_save", { id: edit ?? undefined, event: { title: f.title, description: f.description, date_text: f.date_text, place: f.place || null, scope: f.scope, categories: f.categories, entities: f.entities.split(",").map((x) => x.trim()).filter(Boolean), claim_type: f.claim_type,
        refs: f.ref_title.trim() ? [{ title: f.ref_title.trim(), url: f.ref_url.trim() || null, institution: f.ref_institution.trim() || null, rights: f.ref_rights.trim() || null }] : [] } });
      toast.success(edit ? "Saved — needs approval again" : "Saved as draft"); setF(blank); setEdit(null); load();
    } catch (e) { toast.error((e as Error).message); }
  };
  const decide = async (id: string, verification: string) => { try { await studio("world_event_decide", { id, verification }); load(); } catch (e) { toast.error((e as Error).message); } };
  const history = async (id: string) => { if (hist[id]) return setHist(({ [id]: _, ...r }) => r); const { data } = await supabase.from("senti_world_event_versions").select("version, reason, created_at").eq("event_id", id).order("version"); setHist((h) => ({ ...h, [id]: data ?? [] })); };
  const seed = async () => { try { const r = await studio<{ created: number }>("seed_world_events"); toast.success(`${r.created} starter records added as drafts`); load(); } catch (e) { toast.error((e as Error).message); } };
  const p = parseDate(f.date_text);
  const shown = (rows ?? []).filter((r) => filter === "all" || r.verification === filter);

  return (
    <StudioShell title="World Events Index">
      <p className="mb-6 max-w-3xl text-sm text-atmo-ivory/65">Shared historical records that Context Lens can show next to any source. Only approved records are used. Each keeps its sources, rights notes and full edit history. Nothing is imported or written automatically.</p>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title={edit ? "Edit record" : "New record"} className="lg:col-span-2">
          <div className="space-y-3">
            <Field label="Title"><input className={inp} value={f.title} maxLength={160} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Date or range"><input className={inp} value={f.date_text} maxLength={80} placeholder="1968-04-04, March 1968, between 1935 and 1940" onChange={(e) => setF({ ...f, date_text: e.target.value })} /></Field>
            {f.date_text && <p className="-mt-2 text-xs text-atmo-ivory/45">{p.precision === "unknown" ? "Senti can't read this date yet." : `Read as ${describeRange(p)} (${p.precision}).`}</p>}
            <Field label="Factual description"><textarea className={inp} rows={3} value={f.description} maxLength={2000} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Place"><input className={inp} value={f.place} maxLength={120} onChange={(e) => setF({ ...f, place: e.target.value })} /></Field>
              <Field label="Scope"><select className={inp} value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value })}>{SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}</select></Field>
            </div>
            <Field label="Categories"><div className="flex flex-wrap gap-1.5">{WORLD_CATEGORIES.map((c) => <button key={c} type="button" onClick={() => setF({ ...f, categories: f.categories.includes(c) ? f.categories.filter((x) => x !== c) : [...f.categories, c] })} className={cn("rounded-full border px-2.5 py-1 text-xs", f.categories.includes(c) ? "border-atmo-copper/60 bg-atmo-copper/15" : "border-atmo-ivory/15 text-atmo-ivory/55")}>{CATEGORY_NAMES[c]}</button>)}</div></Field>
            <Field label="People, organizations, names (comma separated)"><input className={inp} value={f.entities} onChange={(e) => setF({ ...f, entities: e.target.value })} /></Field>
            <Field label="This record is"><select className={inp} value={f.claim_type} onChange={(e) => setF({ ...f, claim_type: e.target.value })}><option value="fact">A documented fact</option><option value="interpretation">An interpretation</option><option value="disputed">Disputed</option><option value="incomplete">Incomplete</option></select></Field>
            <Field label="Supporting reference"><div className="grid gap-2"><input className={inp} placeholder="Title" value={f.ref_title} onChange={(e) => setF({ ...f, ref_title: e.target.value })} /><input className={inp} placeholder="https://…" value={f.ref_url} onChange={(e) => setF({ ...f, ref_url: e.target.value })} /><div className="grid gap-2 sm:grid-cols-2"><input className={inp} placeholder="Institution" value={f.ref_institution} onChange={(e) => setF({ ...f, ref_institution: e.target.value })} /><input className={inp} placeholder="Rights" value={f.ref_rights} onChange={(e) => setF({ ...f, ref_rights: e.target.value })} /></div></div></Field>
            <div className="flex gap-2"><button className={btn} onClick={save} disabled={f.title.trim().length < 3 || !f.categories.length || p.precision === "unknown"}>{edit ? "Save" : "Save draft"}</button>{edit && <button className={ghost} onClick={() => { setEdit(null); setF(blank); }}>Cancel</button>}</div>
          </div>
        </Card>
        <div className="space-y-3 lg:col-span-3">
          <div className="flex flex-wrap gap-2">{(["all", "draft", "approved", "rejected"] as const).map((k) => <button key={k} onClick={() => setFilter(k)} className={cn(ghost, filter === k && "bg-atmo-ivory/15")}><span className="capitalize">{k}</span></button>)}</div>
          {rows === null ? <Empty>Loading…</Empty> : !rows.length ? <Card><p className="text-sm text-atmo-ivory/65">The index is empty. You can add records, or load 13 well-documented US events of the 1960s (each with a Library of Congress or National Archives link) as drafts to review.</p><button className={cn(ghost, "mt-3")} onClick={seed}>Load starter drafts</button></Card>
            : !shown.length ? <Empty>Nothing here.</Empty> : shown.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{r.title}</h3><p className="text-xs text-atmo-ivory/50">{r.date_text} · {r.place ?? "no place"} · {r.scope} · {r.categories.map((c) => CATEGORY_NAMES[c] ?? c).join(", ")} · {r.claim_type} · v{r.version}</p></div><Pill s={r.verification === "approved" ? "completed" : r.verification === "rejected" ? "failed" : "draft"} label={r.verification} /></div>
              <p className="mt-2 text-sm text-atmo-ivory/70">{r.description}</p>
              {r.senti_world_event_refs.map((x, i) => <p key={i} className="mt-1 text-xs">{x.url ? <a className="underline" href={x.url} target="_blank" rel="noreferrer">{x.title}</a> : x.title}{x.institution ? ` · ${x.institution}` : ""}{x.rights ? ` · ${x.rights}` : ""}</p>)}
              <div className="mt-3 flex flex-wrap gap-2">
                {r.verification !== "approved" && <button className={ghost} onClick={() => decide(r.id, "approved")}>Approve</button>}
                {r.verification !== "rejected" && <button className={ghost} onClick={() => decide(r.id, "rejected")}>Reject</button>}
                <button className={ghost} onClick={() => { setEdit(r.id); const x = r.senti_world_event_refs[0]; setF({ title: r.title, description: r.description, date_text: r.date_text, place: r.place ?? "", scope: r.scope, categories: r.categories, entities: r.entities.join(", "), claim_type: r.claim_type, ref_title: x?.title ?? "", ref_url: x?.url ?? "", ref_institution: x?.institution ?? "", ref_rights: x?.rights ?? "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                <button className={ghost} onClick={() => history(r.id)}>{hist[r.id] ? "Hide history" : "History"}</button>
              </div>
              {hist[r.id] && <ul className="mt-2 space-y-0.5 text-xs text-atmo-ivory/50">{hist[r.id].map((h) => <li key={h.version}>v{h.version} · {h.reason} · {fmtDate(h.created_at)}</li>)}</ul>}
            </Card>))}
        </div>
      </div>
    </StudioShell>
  );
}
