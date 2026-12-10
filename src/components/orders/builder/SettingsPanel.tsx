import { useRef, useState } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { uploadMerchantImage } from "@/lib/orders/media";
import { FONTS, HERO_LAYOUTS, SECTION_LABELS, type Design, type Section, type Theme } from "@/lib/orders/builder/schema";
import { FONT_PAIRS, HERO_LAYOUT_LABELS, PALETTES, STYLE_PRESETS, applyFontPair, applyPalette, applyStyle } from "@/lib/orders/builder/presets";
import { TEMPLATES } from "@/lib/orders/builder/templates";
import { SITE_THEMES, applySiteTheme } from "@/lib/orders/builder/themes";
import type { BuilderCaps } from "@/lib/orders/builder/gating";

const Seg = <T extends string>({ value, options, onChange, disabled }: { value: T; options: [T, string][]; onChange: (v: T) => void; disabled?: boolean }) => (
  <div className="flex rounded-full border border-border p-1">
    {options.map(([v, l]) => (
      <button key={v} type="button" disabled={disabled} onClick={() => onChange(v)}
        className={`min-h-9 flex-1 rounded-full px-2 text-xs font-medium transition disabled:opacity-40 ${value === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>
    ))}
  </div>
);

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-2" role="group" aria-label={label}><Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>{children}</div>
);

const ImagePick = ({ merchantId, value, onChange }: { merchantId: string; value?: string; onChange: (url: string) => void }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-3">
      {value ? <img src={value} alt="" className="h-14 w-20 rounded-lg object-cover" /> : <div className="h-14 w-20 rounded-lg bg-secondary" />}
      <Button type="button" size="sm" variant="outline" className="rounded-full" disabled={busy} onClick={() => ref.current?.click()}>
        <ImagePlus size={14} /> {busy ? "Uploading…" : value ? "Replace" : "Upload"}
      </Button>
      {value && <Button type="button" size="sm" variant="ghost" aria-label="Remove image" onClick={() => onChange("")}><X size={14} /></Button>}
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        setBusy(true);
        try { onChange((await uploadMerchantImage(merchantId, "hero", f)).url); }
        catch (err) { toast.error(err instanceof Error ? err.message : "Upload failed"); }
        finally { setBusy(false); }
      }} />
    </div>
  );
};

const HAS: Record<string, (keyof Section["props"])[]> = {
  hero: ["heading", "body", "cta", "image"], about: ["heading", "body", "image"], products: ["heading"],
  featured: ["heading", "count"], services: ["heading", "items"], gallery: ["heading", "images"], promo: ["body"],
  testimonials: ["heading", "items"], faq: ["heading", "items"], contact: ["heading", "body", "cta", "email", "phone"],
  hours: ["heading", "body"], footer: ["body"], header: [],
  announcement: ["body"], portfolio: ["heading", "images", "items"], steps: ["heading", "items"], countdown: ["heading", "body"],
};

const EYEBROW = ["hero", "about", "products", "featured", "services", "gallery", "portfolio", "contact"];
const LINKED = ["products", "featured", "services", "gallery", "portfolio"];

export { Seg, Field };

export const SectionSettings = ({ section, merchantId, caps, onChange }: { section: Section; merchantId: string; caps: BuilderCaps; onChange: (s: Section) => void }) => {
  const p = section.props;
  const set = (patch: Partial<Section["props"]>) => onChange({ ...section, props: { ...p, ...patch } });
  const style = (patch: Partial<Section["style"]>) => onChange({ ...section, style: { ...section.style, ...patch } });
  const fields = HAS[section.type];
  const itemLabel = section.type === "testimonials" ? ["Name", "Quote"] : section.type === "faq" ? ["Question", "Answer"] : section.type === "portfolio" ? ["Project name (matches photo order)", "Category"] : ["Title", "Description"];

  return (
    <div className="space-y-5">
      <p className="font-hero text-lg font-semibold">{SECTION_LABELS[section.type]}.</p>
      {fields.includes("heading") && <Field label="Heading"><Input aria-label="Heading" value={p.heading ?? ""} maxLength={140} onChange={(e) => set({ heading: e.target.value })} /></Field>}
      {fields.includes("body") && <Field label={section.type === "hours" ? "Hours" : section.type === "promo" || section.type === "announcement" ? "Message" : "Text"}><Textarea aria-label="Text" rows={4} value={p.body ?? ""} maxLength={2000} onChange={(e) => set({ body: e.target.value })} /></Field>}
      {section.type === "hero" && <Field label="Hero layout"><Seg value={p.layout ?? "split"} onChange={(v) => set({ layout: v })} options={HERO_LAYOUTS.map((l) => [l, HERO_LAYOUT_LABELS[l].split(" ")[0]] as [typeof l, string])} /></Field>}
      {section.type === "countdown" && <Field label="Date"><Input aria-label="Date" type="date" value={p.date ?? ""} onChange={(e) => set({ date: e.target.value || undefined })} /></Field>}
      {fields.includes("cta") && <Field label="Button text"><Input aria-label="Button text" value={p.cta ?? ""} maxLength={40} onChange={(e) => set({ cta: e.target.value })} /></Field>}
      {fields.includes("email") && <Field label="Email"><Input aria-label="Email" type="email" value={p.email ?? ""} maxLength={120} onChange={(e) => set({ email: e.target.value })} /></Field>}
      {fields.includes("phone") && <Field label="Phone"><Input aria-label="Phone" value={p.phone ?? ""} maxLength={40} onChange={(e) => set({ phone: e.target.value })} /></Field>}
      {fields.includes("count") && <Field label="How many to show"><Seg value={String(p.count ?? 3) as "3"} options={[["2", "2"], ["3", "3"], ["4", "4"], ["6", "6"]] as ["3", string][]} onChange={(v) => set({ count: Number(v) })} /></Field>}
      {fields.includes("image") && <Field label="Image"><ImagePick merchantId={merchantId} value={p.image} onChange={(url) => set({ image: url })} /></Field>}
      {fields.includes("images") && (
        <Field label="Photos">
          <div className="grid grid-cols-3 gap-2">
            {(p.images ?? []).map((src, i) => (
              <div key={i} className="relative"><img src={src} alt="" className="aspect-square w-full rounded-lg object-cover" />
                <button type="button" aria-label="Remove photo" className="absolute right-1 top-1 rounded-full bg-background p-1" onClick={() => set({ images: (p.images ?? []).filter((_, j) => j !== i) })}><X size={12} /></button></div>
            ))}
          </div>
          {(p.images?.length ?? 0) < 12 && <ImagePick merchantId={merchantId} onChange={(url) => url && set({ images: [...(p.images ?? []), url] })} />}
        </Field>
      )}
      {fields.includes("items") && (
        <Field label="Items">
          <div className="space-y-3">
            {(p.items ?? []).map((it, i) => (
              <div key={i} className="space-y-2 rounded-2xl border border-border p-3">
                <div className="flex gap-2">
                  <Input aria-label={itemLabel[0]} placeholder={itemLabel[0]} value={it.title} maxLength={120} onChange={(e) => set({ items: (p.items ?? []).map((x, j) => j === i ? { ...x, title: e.target.value } : x) })} />
                  <Button type="button" size="icon" variant="ghost" aria-label="Remove item" onClick={() => set({ items: (p.items ?? []).filter((_, j) => j !== i) })}><Trash2 size={14} /></Button>
                </div>
                <Textarea aria-label={itemLabel[1]} placeholder={itemLabel[1]} rows={2} value={it.text} maxLength={600} onChange={(e) => set({ items: (p.items ?? []).map((x, j) => j === i ? { ...x, text: e.target.value } : x) })} />
              </div>
            ))}
            {(p.items?.length ?? 0) < 24 && <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => set({ items: [...(p.items ?? []), { title: "", text: "" }] })}><Plus size={14} /> Add item</Button>}
          </div>
        </Field>
      )}
      <details className="rounded-2xl border border-border p-3 [&[open]>summary]:mb-4">
        <summary className="cursor-pointer text-sm font-medium">More options</summary>
        <div className="space-y-4">
          {section.type === "header" && <>
            <Field label="Line under your name"><Input aria-label="Line under your name" placeholder="Kitchen + Market" value={p.tagline ?? ""} maxLength={60} onChange={(e) => set({ tagline: e.target.value || undefined })} /></Field>
            <Field label="Header button"><Input aria-label="Header button" placeholder="Inquire" value={p.headerCta ?? ""} maxLength={30} onChange={(e) => set({ headerCta: e.target.value || undefined })} /></Field>
          </>}
          {EYEBROW.includes(section.type) && <Field label="Small label above the heading"><Input aria-label="Small label above the heading" placeholder="New collection" value={p.eyebrow ?? ""} maxLength={60} onChange={(e) => set({ eyebrow: e.target.value || undefined })} /></Field>}
          {LINKED.includes(section.type) && <Field label="Link beside the heading"><Input aria-label="Link beside the heading" placeholder="View all" value={p.linkLabel ?? ""} maxLength={40} onChange={(e) => set({ linkLabel: e.target.value || undefined })} /></Field>}
          {section.type === "hero" && <>
            <Field label="Second button"><Input aria-label="Second button" placeholder="Order for delivery" value={p.cta2 ?? ""} maxLength={40} onChange={(e) => set({ cta2: e.target.value || undefined })} /></Field>
            <Field label="Info line"><Input aria-label="Info line" placeholder="Open today 11am–9pm · 123 Main St" value={p.info ?? ""} maxLength={160} onChange={(e) => set({ info: e.target.value || undefined })} /></Field>
            <Field label="Photo focus"><Seg value={p.focus ?? "center"} onChange={(v) => set({ focus: v })} options={[["center", "Center"], ["left", "Left"], ["right", "Right"], ["top", "Top"], ["bottom", "Bottom"]]} /></Field>
            {(p.layout ?? "split") === "full" && <Field label="Darken photo behind text"><Seg value={String(p.overlay ?? "auto") as "auto"} onChange={(v) => set({ overlay: v === "auto" ? undefined : Number(v) })} options={[["auto", "Auto"], ["20", "Light"], ["45", "Medium"], ["65", "Strong"]] as ["auto", string][]} /></Field>}
          </>}
        </div>
      </details>
      <div className="space-y-4 border-t border-border pt-5">
        <Field label="Background"><Seg value={section.style.background} onChange={(v) => style({ background: v })} options={[["base", "Page"], ["surface", "Soft"], ["accent", "Accent"], ["inverse", "Dark"]]} /></Field>
        <Field label="Alignment"><Seg value={section.style.align} onChange={(v) => style({ align: v })} options={[["left", "Left"], ["center", "Center"]]} /></Field>
        <Field label={caps.advancedStyle ? "Spacing" : "Spacing · Business plan"}><Seg disabled={!caps.advancedStyle} value={section.style.spacing} onChange={(v) => style({ spacing: v })} options={[["compact", "Compact"], ["normal", "Normal"], ["airy", "Airy"]]} /></Field>
      </div>
    </div>
  );
};

const Color = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <label className="flex items-center justify-between gap-3 text-sm">
    <span>{label}</span>
    <span className="flex items-center gap-2">
      <span className="font-mono text-xs text-muted-foreground">{value}</span>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-9 cursor-pointer rounded-full border border-border bg-transparent" aria-label={label} />
    </span>
  </label>
);

export const ThemeSettings = ({ design, caps, onTheme, onTemplate, onDesign }: { design: Design; caps: BuilderCaps; onTheme: (t: Theme) => void; onTemplate: (key: string) => void; onDesign?: (d: Design) => void }) => {
  const t = design.theme;
  const set = (patch: Partial<Theme>) => onTheme({ ...t, ...patch });
  return (
    <div className="space-y-6">
      <p className="font-hero text-lg font-semibold">Site style.</p>
      <Field label="Starting design">
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((tp) => (
            <button key={tp.key} type="button" onClick={() => onTemplate(tp.key)}
              className={`overflow-hidden rounded-2xl border text-left text-xs transition ${design.template === tp.key ? "border-foreground" : "border-border hover:border-foreground/40"}`}>
              <img src={tp.image} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <span className="block p-2 font-medium">{tp.name}</span>
            </button>
          ))}
        </div>
      </Field>
      {onDesign && (
        <Field label="Theme">
          <div className="grid grid-cols-2 gap-2">
            {SITE_THEMES.map((th) => (
              <button key={th.key} type="button" onClick={() => onDesign(applySiteTheme(design, th.key))} title={th.summary}
                className={`flex min-h-11 items-center gap-2 rounded-xl border px-2 text-left text-xs font-medium ${(t.layout ?? "essential") === th.key ? "border-foreground" : "border-border hover:border-foreground/40"}`}>
                <span className="flex h-5 shrink-0 overflow-hidden rounded-full border border-border">{[th.theme.background, th.theme.accent].map((c) => <span key={c} className="h-full w-2.5" style={{ background: c }} />)}</span>
                {th.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Switching themes keeps your words, photos and products.</p>
        </Field>
      )}
      {onDesign && (
        <Field label="Style">
          <div className="grid grid-cols-3 gap-2">
            {STYLE_PRESETS.map((sp) => (
              <button key={sp.key} type="button" onClick={() => onDesign(applyStyle(design, sp))} title={sp.summary}
                className="min-h-11 rounded-xl border border-border px-2 text-xs font-medium hover:border-foreground/40">{sp.name}</button>
            ))}
          </div>
        </Field>
      )}
      {onDesign && (
        <Field label="Palettes">
          <div className="flex flex-wrap gap-2">
            {PALETTES.map((pl) => (
              <button key={pl.key} type="button" aria-label={pl.name} title={pl.name} onClick={() => onDesign(applyPalette(design, pl))}
                className={`flex h-9 overflow-hidden rounded-full border ${t.accent === pl.colors.accent && t.background === pl.colors.background ? "border-foreground" : "border-border"}`}>
                {[pl.colors.background, pl.colors.surface, pl.colors.accent].map((c) => <span key={c} className="h-full w-4" style={{ background: c }} />)}
              </button>
            ))}
          </div>
        </Field>
      )}
      {onDesign && (
        <Field label="Font pairing">
          <div className="grid grid-cols-2 gap-2">
            {FONT_PAIRS.map((f) => (
              <button key={f.key} type="button" onClick={() => onDesign(applyFontPair(design, f))}
                className={`min-h-11 rounded-xl border px-2 text-xs font-medium ${t.headingFont === f.heading && t.bodyFont === f.body ? "border-foreground" : "border-border hover:border-foreground/40"}`}>{f.name}</button>
            ))}
          </div>
        </Field>
      )}
      <Field label="Colors">
        <div className="space-y-2">
          <Color label="Background" value={t.background} onChange={(v) => set({ background: v })} />
          <Color label="Soft background" value={t.surface} onChange={(v) => set({ surface: v })} />
          <Color label="Text" value={t.text} onChange={(v) => set({ text: v })} />
          <Color label="Accent" value={t.accent} onChange={(v) => set({ accent: v })} />
          <Color label="Text on accent" value={t.accentText} onChange={(v) => set({ accentText: v })} />
        </div>
      </Field>
      {(["headingFont", "bodyFont"] as const).map((k) => (
        <Field key={k} label={k === "headingFont" ? "Heading font" : "Body font"}>
          <select aria-label={k === "headingFont" ? "Heading font" : "Body font"} value={t[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<Theme>)} className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm">
            {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </Field>
      ))}
      <Field label={caps.advancedStyle ? "Corners" : "Corners · Business plan"}><Seg disabled={!caps.advancedStyle} value={t.radius} onChange={(v) => set({ radius: v })} options={[["none", "Square"], ["soft", "Soft"], ["round", "Round"]]} /></Field>
      <Field label="Buttons"><Seg value={t.buttonStyle ?? "solid"} onChange={(v) => set({ buttonStyle: v })} options={[["solid", "Solid"], ["outline", "Outline"], ["pill", "Pill"]]} /></Field>
      <Field label="Content width"><Seg value={t.contentWidth ?? "normal"} onChange={(v) => set({ contentWidth: v })} options={[["narrow", "Narrow"], ["normal", "Normal"], ["wide", "Wide"]]} /></Field>
      <Field label={caps.advancedStyle ? "Heading size" : "Heading size · Business plan"}><Seg disabled={!caps.advancedStyle} value={t.headingScale} onChange={(v) => set({ headingScale: v })} options={[["sm", "Small"], ["md", "Medium"], ["lg", "Large"]]} /></Field>
    </div>
  );
};
