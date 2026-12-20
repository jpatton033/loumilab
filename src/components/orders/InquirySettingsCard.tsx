import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import InquiryForm from "@/components/orders/InquiryForm";
import { INQUIRY_CTAS, ITEM_ACTIONS } from "@/lib/orders/paymentsMode";
import {
  CUSTOM_TYPES, LOCKED_KEYS, MAX_FIELDS, isBuiltin, normalizeInquiryForm, useInquirySettings, useSaveInquirySettings,
  type InquiryField, type InquiryFieldType, type InquiryFormConfig,
} from "@/lib/orders/inquiries";
import { useUpdateStorefront } from "@/lib/orders/store-admin";
import { toast } from "sonner";
import type { CSSProperties } from "react";
import type { Json } from "@/integrations/supabase/types";

interface Props {
  merchantId: string;
  siteType?: string | null;
  store: { id: string; name: string; default_action?: string | null; inquiry_cta?: string; inquiry_form?: unknown };
  /** Preview with the website's own look (Site Studio). */
  themeVars?: CSSProperties;
}

const TYPE_LABELS: Record<string, string> = { text: "Short text", textarea: "Long text", number: "Number", date: "Date", select: "Dropdown", checkbox: "Checkbox" };
const fail = (err: unknown) => toast.error("Couldn't save", { description: err instanceof Error ? err.message : "Please try again." });

/** Owner settings for item buttons, the inquiry form, request emails and retention. */
const InquirySettingsCard = ({ merchantId, siteType, store, themeVars }: Props) => {
  const update = useUpdateStorefront(merchantId);
  const { data: settings } = useInquirySettings(merchantId);
  const saveSettings = useSaveInquirySettings(merchantId);
  const saved = useMemo(() => normalizeInquiryForm(store.inquiry_form, siteType), [store.inquiry_form, siteType]);
  const [form, setForm] = useState<InquiryFormConfig>(saved);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (!dirty) setForm(saved); }, [saved, dirty]);

  const edit = (next: InquiryFormConfig) => { setForm(next); setDirty(true); };
  const setField = (key: string, patch: Partial<InquiryField>) =>
    edit({ ...form, fields: form.fields.map((f) => (f.key === key ? { ...f, ...patch } : f)) });
  const addField = () => edit({ ...form, fields: [...form.fields, { key: `c_${Math.random().toString(36).slice(2, 10)}`, label: "New question", type: "text", visible: true, required: false }] });
  const save = () => {
    // Saved exactly as the server will read it, so the preview never differs from the live form.
    const clean = normalizeInquiryForm(form, siteType);
    update.mutate({ id: store.id, inquiry_form: clean as unknown as Json }, {
      onSuccess: () => { setDirty(false); setForm(clean); toast.success("Inquiry form saved"); },
      onError: fail,
    });
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8" aria-label="Buttons and inquiry form">
      <h2 className="font-display text-lg font-semibold">Buttons &amp; inquiry form</h2>
      <p className="mt-1 text-sm text-muted-foreground">Sell online, take requests, or both. Each item can also have its own button, set when you edit the item.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="inq-default-action">Default button for items</Label>
          <Select value={store.default_action ?? "auto"} onValueChange={(v) => update.mutate({ id: store.id, default_action: v === "auto" ? null : v }, { onError: fail })}>
            <SelectTrigger id="inq-default-action"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Automatic</SelectItem>
              {ITEM_ACTIONS.map((a) => <SelectItem key={a.key} value={a.key}>{a.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Connecting Stripe never changes a button you chose here or on an item.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="inq-fallback">If online payments are unavailable, show</Label>
          <Select value={store.inquiry_cta ?? "contact"} onValueChange={(v) => update.mutate({ id: store.id, inquiry_cta: v }, { onError: fail })}>
            <SelectTrigger id="inq-fallback"><SelectValue /></SelectTrigger>
            <SelectContent>{INQUIRY_CTAS.map((c) => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}</SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Used for Add to cart items until Stripe is connected.</p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <p className="font-display text-sm font-semibold">Form fields</p>
          <ul className="mt-3 space-y-3">
            {form.fields.map((f) => {
              const locked = LOCKED_KEYS.includes(f.key);
              const custom = !isBuiltin(f.key);
              return (
                <li key={f.key} className="rounded-2xl border border-border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Input aria-label={`Label for ${f.label}`} maxLength={60} value={f.label} onChange={(e) => setField(f.key, { label: e.target.value })} />
                    {custom && <Button type="button" size="icon" variant="ghost" aria-label={`Remove ${f.label}`} onClick={() => edit({ ...form, fields: form.fields.filter((x) => x.key !== f.key) })}><Trash2 size={16} /></Button>}
                  </div>
                  {f.visible && f.type !== "checkbox" && f.type !== "date" && (
                    <Input className="mt-2" aria-label={`Placeholder for ${f.label}`} placeholder="Placeholder (optional)" maxLength={80} value={f.placeholder ?? ""} onChange={(e) => setField(f.key, { placeholder: e.target.value })} />
                  )}
                  {custom && (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <Select value={f.type} onValueChange={(v) => setField(f.key, { type: v as InquiryFieldType, options: v === "select" ? (f.options?.length ? f.options : ["Option 1", "Option 2"]) : undefined })}>
                        <SelectTrigger aria-label={`Type of ${f.label}`}><SelectValue /></SelectTrigger>
                        <SelectContent>{CUSTOM_TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABELS[t]}</SelectItem>)}</SelectContent>
                      </Select>
                      {f.type === "select" && <Input aria-label={`Choices for ${f.label}`} placeholder="Choices, separated by commas" defaultValue={(f.options ?? []).join(", ")}
                        onBlur={(e) => setField(f.key, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })} />}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                    <label className="flex items-center gap-2"><Switch checked={f.visible} disabled={locked} onCheckedChange={(v) => setField(f.key, { visible: v, required: v ? f.required : false })} aria-label={`Show ${f.label}`} /> Shown</label>
                    <label className="flex items-center gap-2"><Switch checked={f.required} disabled={locked || !f.visible} onCheckedChange={(v) => setField(f.key, { required: v })} aria-label={`Require ${f.label}`} /> Required</label>
                    {locked && <span className="text-xs text-muted-foreground">Always asked, so you can reply.</span>}
                  </div>
                </li>
              );
            })}
          </ul>
          <Button type="button" variant="outline" size="sm" className="mt-3 rounded-full" disabled={form.fields.length >= MAX_FIELDS} onClick={addField}><Plus size={14} /> Add a question</Button>

          <div className="mt-6 space-y-4">
            <div className="space-y-2"><Label htmlFor="inq-submit">Send button text</Label><Input id="inq-submit" maxLength={40} value={form.submitLabel} onChange={(e) => edit({ ...form, submitLabel: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="inq-confirm">Message shown after sending</Label><Textarea id="inq-confirm" rows={2} maxLength={300} value={form.confirmation} onChange={(e) => edit({ ...form, confirmation: e.target.value })} /></div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Button type="button" className="rounded-full" disabled={!dirty || update.isPending} onClick={save}>{update.isPending ? "Saving…" : "Save form"}</Button>
            {dirty && <Button type="button" variant="ghost" className="rounded-full" onClick={() => { setForm(saved); setDirty(false); }}>Discard changes</Button>}
          </div>
        </div>

        <div>
          <p className="font-display text-sm font-semibold">Preview</p>
          <p className="mt-1 text-xs text-muted-foreground">What visitors see. Nothing is sent from here.</p>
          <div className="mt-3">
            <InquiryForm form={normalizeInquiryForm(form, siteType)} requestType="quote" heading="Request a quote" intro="Tell the business what you need and they'll reply with a quote."
              businessName={store.name} item={{ name: "Your item" }} themeVars={themeVars} />
          </div>
        </div>
      </div>

      {settings && (
        <div className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="inq-notify">Email me when a request arrives</Label>
              <Switch id="inq-notify" checked={settings.inquiry_notify} onCheckedChange={(v) => saveSettings.mutate({ inquiry_notify: v }, { onError: fail })} />
            </div>
            <Input aria-label="Send request emails to" type="email" maxLength={255} disabled={!settings.inquiry_notify} placeholder={settings.contact_email}
              defaultValue={settings.inquiry_notify_email ?? ""}
              onBlur={(e) => { const v = e.target.value.trim(); if (v !== (settings.inquiry_notify_email ?? "")) saveSettings.mutate({ inquiry_notify_email: v || null }, { onSuccess: () => toast.success("Saved"), onError: fail }); }} />
            <p className="text-xs text-muted-foreground">Leave empty to use your business email, {settings.contact_email}.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="inq-retention">Keep closed requests</Label>
            <Select value={String(settings.inquiry_retention_months ?? "keep")} onValueChange={(v) => saveSettings.mutate({ inquiry_retention_months: v === "keep" ? null : Number(v) }, { onSuccess: () => toast.success("Saved"), onError: fail })}>
              <SelectTrigger id="inq-retention"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="keep">Until I delete them</SelectItem>
                <SelectItem value="6">For 6 months</SelectItem>
                <SelectItem value="12">For 12 months</SelectItem>
                <SelectItem value="24">For 24 months</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Applies to completed, declined and archived requests. Requests with an invoice are kept.</p>
          </div>
        </div>
      )}
    </section>
  );
};

export default InquirySettingsCard;
