import { useRef, useState, type CSSProperties } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { recordFormStart, submitInquiry, validateInquiry, type InquiryField, type InquiryFormConfig } from "@/lib/orders/inquiries";
import type { RequestType } from "@/lib/orders/paymentsMode";
import { siteButtonStyle } from "@/components/orders/builder/SiteRenderer";
import { cn } from "@/lib/utils";

interface Props {
  form: InquiryFormConfig;
  requestType: RequestType;
  heading?: string;
  intro?: string;
  businessName?: string;
  /** Item the visitor asked about; filled in for them. */
  item?: { id?: string | null; name: string } | null;
  /** Live site: where to send it. Without these the form is a preview and sends nothing. */
  slug?: string;
  storefrontId?: string;
  /** Use the website's own colors, type and buttons. */
  themeVars?: CSSProperties;
  bare?: boolean;
}

/** The visitor's inquiry form: the owner's fields, checked by the same rules the server uses. */
const InquiryForm = ({ form, requestType, heading, intro, businessName, item, slug, storefrontId, themeVars, bare }: Props) => {
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [trap, setTrap] = useState("");
  const started = useRef(false);
  const themed = !!themeVars;
  const live = !!slug;
  const fields = form.fields.filter((f) => f.visible);
  const set = (key: string, v: string | boolean) => { setValues((p) => ({ ...p, [key]: v })); setErrors((p) => ({ ...p, [key]: "" })); };
  const input = themed ? "border-[color:var(--site-muted)] bg-[var(--site-surface)] text-[var(--site-text)] placeholder:text-[var(--site-muted)]" : "";
  const muted = themed ? "text-[var(--site-muted)]" : "text-muted-foreground";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFailed("");
    const all = item ? { ...values, item: item.name } : values;
    const checked = validateInquiry(form, all);
    if (checked.ok === false) { setErrors(checked.errors); return; }
    if (!live) { setDone("Preview only — nothing was sent."); return; }
    setBusy(true);
    try {
      const res = await submitInquiry({ slug: slug!, product_id: item?.id ?? null, request_type: requestType, values: all, website: trap });
      setDone(res.confirmation ?? form.confirmation);
      setValues({});
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "We couldn't send your request. Please try again.");
    } finally { setBusy(false); }
  };

  const control = (f: InquiryField) => {
    const id = `inq-${f.key}`;
    const common = { id, "aria-invalid": !!errors[f.key], "aria-describedby": errors[f.key] ? `${id}-err` : undefined, className: input };
    if (f.key === "item" && item) return <Input {...common} value={item.name} readOnly />;
    const v = (values[f.key] as string) ?? "";
    if (f.type === "textarea") return <Textarea {...common} rows={4} maxLength={4000} placeholder={f.placeholder} value={v} onChange={(e) => set(f.key, e.target.value)} />;
    if (f.type === "select") return (
      <Select value={v} onValueChange={(x) => set(f.key, x)}>
        <SelectTrigger {...common}><SelectValue placeholder={f.placeholder || "Choose…"} /></SelectTrigger>
        <SelectContent>{f.options?.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    );
    return <Input {...common} maxLength={300} placeholder={f.placeholder} value={v} onChange={(e) => set(f.key, e.target.value)}
      type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text"}
      min={f.key === "quantity" ? 1 : undefined} inputMode={f.type === "number" ? "numeric" : undefined}
      autoComplete={f.key === "name" ? "name" : f.key === "email" ? "email" : f.key === "phone" ? "tel" : f.key === "address" ? "street-address" : "off"} />;
  };

  return (
    <div style={themeVars} className={cn(!bare && "border p-6 sm:p-8", !bare && (themed ? "border-[color:var(--site-muted)]" : "rounded-3xl border-border bg-card shadow-[var(--shadow-soft)]"), themed && "text-[var(--site-text)]")}
      {...(themed && !bare ? { "data-themed": true } : {})}>
      {heading && <h3 className="text-lg font-semibold" style={themed ? { fontFamily: "var(--site-heading)" } : undefined}>{heading}</h3>}
      {intro && <p className={cn("mt-2 text-sm", muted)}>{intro}</p>}
      {done ? (
        <div role="status" className="mt-6 flex items-start gap-3 text-sm">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{done}</p>
            <button type="button" className="mt-3 text-sm underline underline-offset-4" onClick={() => setDone(null)}>Send another request</button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-6" onFocusCapture={() => {
          if (started.current || !storefrontId || !live) return;
          started.current = true; recordFormStart(storefrontId, item?.id);
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => f.type === "checkbox" ? (
              <div key={f.key} className="sm:col-span-2">
                <div className="flex items-start gap-3">
                  <Checkbox id={`inq-${f.key}`} checked={values[f.key] === true} onCheckedChange={(c) => set(f.key, c === true)} aria-invalid={!!errors[f.key]} />
                  <Label htmlFor={`inq-${f.key}`} className="leading-snug">{f.label}{f.required && <span aria-hidden="true"> *</span>}</Label>
                </div>
                {errors[f.key] && <p id={`inq-${f.key}-err`} role="alert" className="mt-1 text-xs text-destructive">{errors[f.key]}</p>}
              </div>
            ) : (
              <div key={f.key} className={cn("space-y-2", (f.type === "textarea" || f.key === "item" || f.key === "address") && "sm:col-span-2")}>
                <Label htmlFor={`inq-${f.key}`}>{f.label}{f.key === "item" && item ? null : f.required ? <span aria-hidden="true"> *</span> : <span className={cn("font-normal", muted)}> (optional)</span>}</Label>
                {control(f)}
                {errors[f.key] && <p id={`inq-${f.key}-err`} role="alert" className="text-xs text-destructive">{errors[f.key]}</p>}
              </div>
            ))}
          </div>
          {/* Hidden from people; bots that fill it in are ignored. */}
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
            <label>Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
          </div>
          {failed && <p role="alert" className="mt-4 text-sm text-destructive">{failed}</p>}
          <Button type="submit" disabled={busy} className="mt-6 rounded-full" style={themed ? siteButtonStyle : undefined}>
            {busy ? "Sending…" : form.submitLabel}
          </Button>
          <p className={cn("mt-4 text-xs", muted)}>
            Your details go only to {businessName || "this business"} so they can answer you. You won't be added to a mailing list.
          </p>
        </form>
      )}
    </div>
  );
};

export default InquiryForm;
