import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, FileText, Home, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Design, PageKind, SitePage } from "@/lib/orders/builder/schema";
import { canAddPage, createPage, isPolicy, PAGE_STARTERS, pageSlugProblem, POLICY_NOTE, slugify, type PageBusiness } from "@/lib/sites/pageTemplates";

interface Props {
  design: Design;
  pageId: string | null;
  business: PageBusiness;
  onSelect: (id: string | null) => void;
  onChange: (d: Design) => void;
}

/** Site Studio page list: add, rename, reorder, hide and delete pages. Home is fixed first. */
const PagesPanel = ({ design, pageId, business, onSelect, onChange }: Props) => {
  const pages = design.pages ?? [];
  const [adding, setAdding] = useState(false);
  const [slugDraft, setSlugDraft] = useState<Record<string, string>>({});
  const setPages = (next: SitePage[]) => onChange({ ...design, pages: next });
  const update = (p: SitePage) => setPages(pages.map((x) => (x.id === p.id ? p : x)));
  const move = (i: number, dir: -1 | 1) => { const j = i + dir; if (j < 0 || j >= pages.length) return; const n = [...pages]; [n[i], n[j]] = [n[j], n[i]]; setPages(n); };
  const add = (kind: PageKind) => { const p = createPage(kind, design, business); setPages([...pages, p]); onSelect(p.id); setAdding(false); };
  const current = pages.find((p) => p.id === pageId) ?? null;
  const slugValue = current ? (slugDraft[current.id] ?? current.slug) : "";
  const slugError = current ? pageSlugProblem(slugValue, design, current.id) : null;

  const row = "flex min-h-11 items-center gap-1 rounded-xl border px-2 text-sm";
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pages</p>
      <ul className="space-y-2">
        <li className={`${row} ${pageId === null ? "border-foreground" : "border-border"}`}>
          <button type="button" onClick={() => onSelect(null)} className="flex min-h-11 flex-1 items-center gap-2 px-1 text-left"><Home size={14} className="text-muted-foreground" /> Home</button>
        </li>
        {pages.map((p, i) => (
          <li key={p.id} className={`${row} ${pageId === p.id ? "border-foreground" : "border-border"} ${p.hidden ? "opacity-60" : ""}`}>
            <button type="button" onClick={() => onSelect(p.id)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-1 text-left">
              <FileText size={14} className="shrink-0 text-muted-foreground" /><span className="truncate">{p.title}</span>
            </button>
            <button type="button" aria-label={`Move ${p.title} up`} disabled={i === 0} onClick={() => move(i, -1)} className="p-1.5 text-muted-foreground disabled:opacity-30"><ArrowUp size={14} /></button>
            <button type="button" aria-label={`Move ${p.title} down`} disabled={i === pages.length - 1} onClick={() => move(i, 1)} className="p-1.5 text-muted-foreground disabled:opacity-30"><ArrowDown size={14} /></button>
            <button type="button" aria-label={p.hidden ? `Show ${p.title}` : `Hide ${p.title}`} onClick={() => update({ ...p, hidden: !p.hidden })} className="p-1.5 text-muted-foreground">{p.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
            <button type="button" aria-label={`Delete ${p.title}`} onClick={() => { if (window.confirm(`Delete the ${p.title} page? You can undo this.`)) { setPages(pages.filter((x) => x.id !== p.id)); if (pageId === p.id) onSelect(null); } }} className="p-1.5 text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>

      {canAddPage(design) ? (adding ? (
        <div className="grid grid-cols-2 gap-2">
          {PAGE_STARTERS.map((s) => (
            <button key={s.kind} type="button" onClick={() => add(s.kind)} className="flex min-h-11 items-center rounded-xl border border-border px-3 text-left text-sm hover:border-foreground/50">{s.title}</button>
          ))}
          <button type="button" onClick={() => setAdding(false)} className="col-span-2 min-h-10 text-xs text-muted-foreground">Cancel</button>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-dashed border-border px-3 text-sm hover:border-foreground/50"><Plus size={14} /> Add a page</button>
      )) : <p className="text-xs text-muted-foreground">You've reached the 20-page limit.</p>}

      {current && (
        <div className="space-y-3 rounded-2xl border border-border p-3">
          {isPolicy(current) && <p className="rounded-lg bg-secondary p-2 text-xs">{POLICY_NOTE}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="page-title">Page name</Label>
            <Input id="page-title" value={current.title} maxLength={60} onChange={(e) => update({ ...current, title: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="page-slug">Page address</Label>
            <div className="flex items-center gap-1 text-sm"><span className="text-muted-foreground">/</span>
              <Input id="page-slug" value={slugValue} maxLength={40} aria-invalid={!!slugError}
                onChange={(e) => { const v = slugify(e.target.value.replace(/\s/g, "-")) || e.target.value.toLowerCase(); setSlugDraft((d) => ({ ...d, [current.id]: v })); if (!pageSlugProblem(v, design, current.id)) update({ ...current, slug: v }); }} />
            </div>
            {slugError && <p className="text-xs text-destructive">{slugError}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="page-seo-title">Search title <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="page-seo-title" value={current.seoTitle ?? ""} maxLength={70} placeholder={`${current.title} — ${business.name}`} onChange={(e) => update({ ...current, seoTitle: e.target.value || undefined })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="page-seo-desc">Search description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="page-seo-desc" value={current.seoDescription ?? ""} maxLength={160} rows={2} onChange={(e) => update({ ...current, seoDescription: e.target.value || undefined })} />
          </div>
        </div>
      )}
    </div>
  );
};

export default PagesPanel;
