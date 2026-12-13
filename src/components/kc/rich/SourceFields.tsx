import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SOURCE_KIND_LABEL, type SourceKind, type SourceRef } from "@/lib/kc/richDoc";

const SourceFields = ({ value, onChange, prefix = "src" }: { value?: SourceRef; onChange: (s: SourceRef) => void; prefix?: string }) => {
  const v = value ?? {};
  const set = (k: keyof SourceRef, x: string) => onChange({ ...v, [k]: x || undefined });
  return (
    <fieldset className="space-y-2 rounded-xl border border-border p-3">
      <legend className="px-1 text-xs font-semibold text-muted-foreground">Source (optional)</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <div><Label htmlFor={`${prefix}-title`} className="text-xs">Title</Label><Input id={`${prefix}-title`} value={v.title ?? ""} onChange={(e) => set("title", e.target.value)} /></div>
        <div><Label htmlFor={`${prefix}-author`} className="text-xs">Author or institution</Label><Input id={`${prefix}-author`} value={v.author ?? ""} onChange={(e) => set("author", e.target.value)} /></div>
        <div><Label htmlFor={`${prefix}-date`} className="text-xs">Publication date</Label><Input id={`${prefix}-date`} value={v.date ?? ""} onChange={(e) => set("date", e.target.value)} placeholder="e.g. March 2026" /></div>
        <div><Label htmlFor={`${prefix}-url`} className="text-xs">Link</Label><Input id={`${prefix}-url`} value={v.url ?? ""} onChange={(e) => set("url", e.target.value)} placeholder="https://" /></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label className="text-xs">Type</Label>
          <Select value={v.kind ?? "none"} onValueChange={(k) => onChange({ ...v, kind: k === "none" ? undefined : (k as SourceKind) })}>
            <SelectTrigger aria-label="Source type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Not specified</SelectItem>
              {Object.entries(SOURCE_KIND_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div><Label htmlFor={`${prefix}-notes`} className="text-xs">Notes</Label><Input id={`${prefix}-notes`} value={v.notes ?? ""} onChange={(e) => set("notes", e.target.value)} /></div>
      </div>
    </fieldset>
  );
};

export default SourceFields;
