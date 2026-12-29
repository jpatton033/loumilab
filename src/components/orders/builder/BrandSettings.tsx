import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type Design } from "@/lib/orders/builder/schema";
import { resolveBrand } from "@/lib/orders/builder/personalization";
import MediaLibrary from "./MediaLibrary";
import { Field, Seg } from "./SettingsPanel";

export default function BrandSettings({ design, previewDesign, merchantId, store, onChange, onReset }: { design: Design; previewDesign: Design; merchantId: string; store: { name: string; logoUrl?: string | null }; onChange: (d: Design) => void; onReset: () => void }) {
  const [pick, setPick] = useState<"logo" | "favicon" | null>(null);
  const brand = resolveBrand(previewDesign, store);
  const set = (patch: Partial<NonNullable<Design["brand"]>>) => onChange({ ...design, brand: { ...design.brand, ...patch } });
  return <div className="mb-6 space-y-5 border-b border-border pb-6">
    <h2 className="font-hero text-lg font-semibold">Brand &amp; Appearance.</h2>
    <p className="text-xs text-muted-foreground">These changes stay in your draft until you publish. Your account business details stay unchanged.</p>
    <Field label="Website display name"><Input aria-label="Website display name" placeholder={store.name} value={design.brand?.name ?? store.name} maxLength={120} onChange={e => { if (e.target.value.trim()) set({ name: e.target.value }); }} /></Field>
    <Field label="Business logo">
      {brand.logoUrl ? <img src={brand.logoUrl} alt={`${brand.name} logo preview`} className="h-20 max-w-full object-contain" /> : <p className="text-sm">{brand.name}</p>}
      <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setPick("logo")}>{brand.logoUrl ? "Change logo" : "Choose logo"}</Button><Button size="sm" variant="ghost" onClick={() => set({ logo: null })}>Remove logo</Button><Button size="sm" variant="ghost" onClick={() => { const { logo, ...rest } = design.brand ?? {}; onChange({ ...design, brand: rest }); }}>Use original logo</Button></div>
    </Field>
    <Field label="Logo size"><input type="range" min={24} max={96} value={design.brand?.logoSize ?? 40} aria-label="Logo size" className="w-full" onChange={e => set({ logoSize: Number(e.target.value) })} /><p className="text-xs text-muted-foreground">{design.brand?.logoSize ?? 40}px high · Original proportions kept</p></Field>
    <Field label="Logo alignment"><Seg value={design.brand?.logoAlign ?? "left"} options={[["left", "Left"], ["center", "Center"]]} onChange={v => set({ logoAlign: v })} /></Field>
    <Field label="Browser icon"><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setPick("favicon")}>Choose browser icon</Button><Button size="sm" variant="ghost" onClick={() => set({ favicon: null })}>Remove browser icon</Button></div><p className="text-xs text-muted-foreground">Choose a square image for your website’s browser tab.</p></Field>
    <Button size="sm" variant="outline" onClick={() => { if (window.confirm("Restore your original logo, website name and default appearance? Your words, photos, products and pages stay. You can undo this.")) onReset(); }}>Restore default appearance</Button>
    <MediaLibrary merchantId={merchantId} open={!!pick} onOpenChange={v => !v && setPick(null)} onPick={a => { if (pick) set({ [pick]: a.url }); }} />
  </div>;
}