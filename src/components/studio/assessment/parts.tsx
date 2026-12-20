import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Field styling for the black assessment surface. */
export const fieldClass = "border-border bg-card text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-foreground/60 focus-visible:ring-offset-background";

export const Progress = ({ step, total }: { step: number; total: number }) => (
  <div aria-label={`Step ${step} of ${total}`} role="group">
    <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground" aria-hidden>Step {step} of {total}</p>
    <div className="mt-3 h-px w-full bg-border" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label="Assessment progress">
      <div className="h-px bg-foreground transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${(step / total) * 100}%` }} />
    </div>
  </div>
);

export const FieldError = ({ id, message }: { id: string; message?: string }) =>
  message ? <p id={id} role="alert" className="mt-2 flex items-start gap-2 text-sm font-medium text-foreground"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />{message}</p> : null;

interface TextFieldProps {
  id: string; label: string; value: string; onChange: (v: string) => void; required?: boolean; optional?: boolean;
  type?: string; autoComplete?: string; error?: string; hint?: string; maxLength?: number; placeholder?: string; inputMode?: "text" | "tel" | "email" | "url";
}
export const TextField = ({ id, label, value, onChange, required, optional, type = "text", autoComplete, error, hint, maxLength = 160, placeholder, inputMode }: TextFieldProps) => (
  <div>
    <Label htmlFor={id} className="text-sm text-foreground">{label}{optional && <span className="ml-1.5 text-muted-foreground">(optional)</span>}</Label>
    <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} autoComplete={autoComplete}
      maxLength={maxLength} placeholder={placeholder} inputMode={inputMode} aria-invalid={!!error} aria-describedby={[error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined}
      className={cn("mt-2 h-12", fieldClass)} />
    {hint && !error && <p id={`${id}-hint`} className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    <FieldError id={`${id}-error`} message={error} />
  </div>
);

interface TextAreaProps { id: string; label: ReactNode; value: string; onChange: (v: string) => void; hint?: string; rows?: number; placeholder?: string; disabled?: boolean; optional?: boolean }
export const TextAreaField = ({ id, label, value, onChange, hint, rows = 4, placeholder, disabled, optional }: TextAreaProps) => (
  <div>
    <Label htmlFor={id} className="text-base font-medium leading-snug text-foreground">{label}{optional && <span className="ml-1.5 text-sm font-normal text-muted-foreground">(optional)</span>}</Label>
    {hint && <p id={`${id}-hint`} className="mt-2 text-sm leading-relaxed text-muted-foreground">{hint}</p>}
    <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} maxLength={2000} placeholder={placeholder} disabled={disabled}
      aria-describedby={hint ? `${id}-hint` : undefined} className={cn("mt-3 min-h-[7rem] resize-y text-base", fieldClass)} />
  </div>
);

interface ChoiceProps { name: string; type: "checkbox" | "radio"; label: string; checked: boolean; onChange: () => void; compact?: boolean; disabled?: boolean }
/** A real checkbox or radio drawn as a card, so keyboard and screen readers get native behaviour. */
export const Choice = ({ name, type, label, checked, onChange, compact, disabled }: ChoiceProps) => (
  <label className={cn("group relative block cursor-pointer", disabled && "cursor-not-allowed opacity-50")}>
    <input type={type} name={name} checked={checked} onChange={onChange} disabled={disabled} className="peer sr-only" />
    <span className={cn(
      "flex items-center justify-between gap-4 border border-border bg-card text-left text-foreground transition-colors duration-200 motion-reduce:transition-none",
      "group-hover:border-foreground/45 peer-checked:border-foreground peer-checked:bg-foreground/[0.07] peer-focus-visible:ring-2 peer-focus-visible:ring-foreground/70 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
      compact ? "min-h-11 rounded-full px-4 py-2 text-sm" : "min-h-[3.75rem] rounded-2xl px-5 py-4 text-base",
    )}>
      <span className="leading-snug">{label}</span>
      <span aria-hidden className={cn("flex h-5 w-5 shrink-0 items-center justify-center border border-border transition-colors", type === "radio" ? "rounded-full" : "rounded-md", checked && "border-foreground bg-foreground text-background")}>
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
    </span>
  </label>
);

export const ChoiceGroup = ({ legend, hint, error, errorId, children, columns = 2 }: { legend: ReactNode; hint?: string; error?: string; errorId?: string; children: ReactNode; columns?: 1 | 2 | "wrap" }) => (
  <fieldset aria-describedby={error && errorId ? errorId : undefined}>
    <legend className="text-base font-medium leading-snug text-foreground">{legend}</legend>
    {hint && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{hint}</p>}
    <div className={cn("mt-4", columns === "wrap" ? "flex flex-wrap gap-2.5" : "grid gap-3", columns === 2 && "sm:grid-cols-2")}>{children}</div>
    {errorId && <FieldError id={errorId} message={error} />}
  </fieldset>
);
