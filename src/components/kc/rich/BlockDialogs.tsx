import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHART_TYPES, parseDelimited, toEmbedUrl, validateChart, type ChartSpec, type ChartType, type SourceRef } from "@/lib/kc/richDoc";
import SourceFields from "./SourceFields";
import { ChartBlock } from "./Blocks";

type Base<T> = { open: boolean; onOpenChange: (o: boolean) => void; initial?: Partial<T>; onSave: (v: T) => void };

const Shell = ({ open, onOpenChange, title, children, onSave, canSave = true, wide }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: React.ReactNode; onSave: () => void; canSave?: boolean; wide?: boolean }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={wide ? "max-h-[92vh] max-w-4xl overflow-y-auto" : "max-h-[92vh] max-w-lg overflow-y-auto"}>
      <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
      <div className="space-y-3">{children}</div>
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button onClick={onSave} disabled={!canSave}>Save</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

const useInit = <T,>(open: boolean, initial: T) => {
  const [v, setV] = useState<T>(initial);
  useEffect(() => { if (open) setV(initial); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return [v, setV] as const;
};

// ---------- Chart builder ----------
const emptyChart: ChartSpec = { type: "bar", columns: ["Category", "Value"], rows: [["", ""], ["", ""], ["", ""]], legend: true };

export const ChartDialog = ({ open, onOpenChange, initial, onSave }: Base<ChartSpec>) => {
  const [spec, setSpec] = useInit<ChartSpec>(open, { ...emptyChart, ...(initial ?? {}) } as ChartSpec);
  const [paste, setPaste] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const v = validateChart(spec);
  const set = (p: Partial<ChartSpec>) => setSpec((s) => ({ ...s, ...p }));
  const setCell = (r: number, c: number, val: string) => setSpec((s) => ({ ...s, rows: s.rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? val : x)) : row)) }));
  const load = (text: string) => {
    const rows = parseDelimited(text);
    if (rows.length >= 2) set({ columns: rows[0], rows: rows.slice(1) });
  };
  return (
    <Shell open={open} onOpenChange={onOpenChange} title={initial?.columns ? "Edit chart" : "Insert chart"} onSave={() => v.ok && onSave(v.spec)} canSave={v.ok} wide>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Chart type</Label>
              <Select value={spec.type} onValueChange={(t) => set({ type: t as ChartType })}>
                <SelectTrigger aria-label="Chart type"><SelectValue /></SelectTrigger>
                <SelectContent>{CHART_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label htmlFor="ch-unit" className="text-xs">Unit</Label><Input id="ch-unit" value={spec.unit ?? ""} onChange={(e) => set({ unit: e.target.value || undefined })} placeholder="%, USD, users" /></div>
          </div>
          <div><Label htmlFor="ch-title" className="text-xs">Title</Label><Input id="ch-title" value={spec.title ?? ""} onChange={(e) => set({ title: e.target.value })} /></div>
          <div><Label htmlFor="ch-desc" className="text-xs">Description (also read by screen readers)</Label><Input id="ch-desc" value={spec.description ?? ""} onChange={(e) => set({ description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label htmlFor="ch-x" className="text-xs">X-axis label</Label><Input id="ch-x" value={spec.xLabel ?? ""} onChange={(e) => set({ xLabel: e.target.value })} /></div>
            <div><Label htmlFor="ch-y" className="text-xs">Y-axis label</Label><Input id="ch-y" value={spec.yLabel ?? ""} onChange={(e) => set({ yLabel: e.target.value })} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={spec.legend !== false} onCheckedChange={(c) => set({ legend: c })} /> Show legend</label>

          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">Data — first column is the label, each other column is a series</Label>
              <div className="flex gap-1">
                <Button type="button" size="sm" variant="ghost" onClick={() => file.current?.click()}><Upload className="h-3.5 w-3.5" /> CSV</Button>
                <input ref={file} type="file" accept=".csv,.tsv,text/csv,text/plain" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) load(await f.text()); e.target.value = ""; }} />
              </div>
            </div>
            <div className="mt-1 max-h-64 overflow-auto rounded-xl border border-border">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    {spec.columns.map((c, j) => (
                      <th key={j} className="p-1">
                        <div className="flex items-center gap-1">
                          <Input aria-label={`Column ${j + 1} name`} value={c} onChange={(e) => set({ columns: spec.columns.map((x, k) => (k === j ? e.target.value : x)) })} className="h-7 text-xs font-semibold" />
                          {j > 1 && <button type="button" aria-label={`Remove column ${c}`} onClick={() => set({ columns: spec.columns.filter((_, k) => k !== j), rows: spec.rows.map((r) => r.filter((_, k) => k !== j)) })}><Trash2 className="h-3 w-3" /></button>}
                        </div>
                      </th>
                    ))}
                    <th className="p-1"><button type="button" aria-label="Add series" onClick={() => set({ columns: [...spec.columns, `Series ${spec.columns.length}`], rows: spec.rows.map((r) => [...r, ""]) })}><Plus className="h-3.5 w-3.5" /></button></th>
                  </tr>
                </thead>
                <tbody>
                  {spec.rows.map((r, i) => (
                    <tr key={i}>
                      {spec.columns.map((_, j) => (
                        <td key={j} className="p-1"><Input aria-label={`Row ${i + 1} column ${j + 1}`} value={String(r[j] ?? "")} onChange={(e) => setCell(i, j, e.target.value)} className="h-7 text-xs" /></td>
                      ))}
                      <td className="p-1"><button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => set({ rows: spec.rows.filter((_, k) => k !== i) })}><Trash2 className="h-3 w-3" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button type="button" size="sm" variant="ghost" className="mt-1" onClick={() => set({ rows: [...spec.rows, spec.columns.map(() => "")] })}><Plus className="h-3.5 w-3.5" /> Row</Button>
          </div>
          <div>
            <Label htmlFor="ch-paste" className="text-xs">Or paste cells from a spreadsheet / CSV text</Label>
            <Textarea id="ch-paste" rows={3} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Year\tRevenue\n2025\t120"} />
            <Button type="button" size="sm" variant="outline" className="mt-1" disabled={!paste.trim()} onClick={() => { load(paste); setPaste(""); }}>Use pasted data</Button>
          </div>
          <div><Label htmlFor="ch-cap" className="text-xs">Caption</Label><Input id="ch-cap" value={spec.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} /></div>
          <SourceFields value={spec.source} onChange={(source) => set({ source })} prefix="ch" />
        </div>
        <div className="kc-light-surface rounded-2xl bg-[#f7f5f0] p-2 text-[#1a1a1a]">
          <p className="px-2 pt-1 text-xs font-semibold text-[#555]">Preview</p>
          {v.ok ? <ChartBlock spec={v.spec} /> : <p className="p-6 text-sm text-[#555]">{(v as { error: string }).error}</p>}
        </div>
      </div>
    </Shell>
  );
};

// ---------- Key statistic ----------
export interface StatAttrs { value: string; label?: string; context?: string; source?: SourceRef }
export const StatDialog = ({ open, onOpenChange, initial, onSave }: Base<StatAttrs>) => {
  const [v, setV] = useInit<StatAttrs>(open, { value: "", ...(initial ?? {}) } as StatAttrs);
  return (
    <Shell open={open} onOpenChange={onOpenChange} title="Key statistic" onSave={() => onSave(v)} canSave={!!v.value.trim()}>
      <div><Label htmlFor="st-v">Figure</Label><Input id="st-v" value={v.value} onChange={(e) => setV({ ...v, value: e.target.value })} placeholder="64%" /></div>
      <div><Label htmlFor="st-l">Label</Label><Input id="st-l" value={v.label ?? ""} onChange={(e) => setV({ ...v, label: e.target.value })} /></div>
      <div><Label htmlFor="st-c">Context</Label><Input id="st-c" value={v.context ?? ""} onChange={(e) => setV({ ...v, context: e.target.value })} /></div>
      <SourceFields value={v.source} onChange={(source) => setV({ ...v, source })} prefix="st" />
    </Shell>
  );
};

// ---------- Research reference ----------
export const ReferenceDialog = ({ open, onOpenChange, initial, onSave }: Base<{ source: SourceRef }>) => {
  const [v, setV] = useInit<SourceRef>(open, initial?.source ?? {});
  return (
    <Shell open={open} onOpenChange={onOpenChange} title="Research reference" onSave={() => onSave({ source: v })} canSave={!!(v.title || v.url)}>
      <SourceFields value={v} onChange={setV} prefix="ref" />
    </Shell>
  );
};

// ---------- Video embed ----------
export interface EmbedAttrs { url: string; title?: string; caption?: string }
export const EmbedDialog = ({ open, onOpenChange, initial, onSave }: Base<EmbedAttrs>) => {
  const [v, setV] = useInit<EmbedAttrs>(open, { url: "", ...(initial ?? {}) } as EmbedAttrs);
  const ok = !!toEmbedUrl(v.url);
  return (
    <Shell open={open} onOpenChange={onOpenChange} title="Video embed" onSave={() => onSave(v)} canSave={ok}>
      <div><Label htmlFor="em-u">YouTube or Vimeo link</Label><Input id="em-u" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" />
        {v.url && !ok && <p className="mt-1 text-xs text-destructive">Only YouTube and Vimeo links are allowed.</p>}</div>
      <div><Label htmlFor="em-t">Title (for screen readers)</Label><Input id="em-t" value={v.title ?? ""} onChange={(e) => setV({ ...v, title: e.target.value })} /></div>
      <div><Label htmlFor="em-c">Caption</Label><Input id="em-c" value={v.caption ?? ""} onChange={(e) => setV({ ...v, caption: e.target.value })} /></div>
    </Shell>
  );
};

// ---------- Image ----------
export interface FigureAttrs { src: string; alt?: string; caption?: string; width?: "small" | "standard" | "full"; align?: "left" | "center" | "right"; source?: SourceRef }
export const FigureDialog = ({ open, onOpenChange, initial, onSave, onReplace }: Base<FigureAttrs> & { onReplace: (f: File) => Promise<string> }) => {
  const [v, setV] = useInit<FigureAttrs>(open, { src: "", width: "standard", align: "center", ...(initial ?? {}) } as FigureAttrs);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  return (
    <Shell open={open} onOpenChange={onOpenChange} title="Image" onSave={() => onSave(v)} canSave={!!v.src && !busy}>
      {v.src && <img src={v.src} alt="" className="max-h-48 rounded-xl border border-border object-contain" />}
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => file.current?.click()}><Upload className="h-3.5 w-3.5" /> {busy ? "Uploading…" : v.src ? "Replace image" : "Upload image"}</Button>
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="hidden"
        onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); try { const src = await onReplace(f); setV((x) => ({ ...x, src })); } finally { setBusy(false); } }} />
      <div><Label htmlFor="fg-alt">Alternative text</Label><Input id="fg-alt" value={v.alt ?? ""} onChange={(e) => setV({ ...v, alt: e.target.value })} placeholder="Describe what the image shows" /></div>
      <div><Label htmlFor="fg-cap">Caption</Label><Input id="fg-cap" value={v.caption ?? ""} onChange={(e) => setV({ ...v, caption: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><Label className="text-xs">Width</Label>
          <Select value={v.width ?? "standard"} onValueChange={(w) => setV({ ...v, width: w as FigureAttrs["width"] })}><SelectTrigger aria-label="Image width"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="small">Small</SelectItem><SelectItem value="standard">Standard</SelectItem><SelectItem value="full">Full width</SelectItem></SelectContent></Select></div>
        <div><Label className="text-xs">Alignment</Label>
          <Select value={v.align ?? "center"} onValueChange={(a) => setV({ ...v, align: a as FigureAttrs["align"] })}><SelectTrigger aria-label="Image alignment"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="left">Left</SelectItem><SelectItem value="center">Center</SelectItem><SelectItem value="right">Right</SelectItem></SelectContent></Select></div>
      </div>
      <SourceFields value={v.source} onChange={(source) => setV({ ...v, source })} prefix="fg" />
    </Shell>
  );
};
