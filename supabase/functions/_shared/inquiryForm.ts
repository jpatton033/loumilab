/**
 * Inquiry form settings and validation. Import-free: the editor, the public
 * form and the server all use these functions, so a form that looks valid in
 * the browser is checked by the same rules before anything is stored.
 */
export type InquiryFieldType = "text" | "textarea" | "number" | "date" | "select" | "checkbox" | "email" | "tel";
export const CUSTOM_TYPES: InquiryFieldType[] = ["text", "textarea", "number", "date", "select", "checkbox"];

export interface InquiryField {
  key: string;
  label: string;
  placeholder?: string;
  type: InquiryFieldType;
  visible: boolean;
  required: boolean;
  options?: string[];
}
export interface InquiryFormConfig { fields: InquiryField[]; submitLabel: string; confirmation: string }

const B: Record<string, { label: string; type: InquiryFieldType; placeholder?: string }> = {
  name: { label: "Full name", type: "text" },
  email: { label: "Email address", type: "email" },
  phone: { label: "Phone number", type: "tel" },
  item: { label: "Product or service", type: "text" },
  quantity: { label: "Quantity", type: "number" },
  preferred_date: { label: "Preferred date", type: "date" },
  address: { label: "Address", type: "text" },
  message: { label: "Message", type: "textarea", placeholder: "Anything the business should know." },
};
export const BUILTIN_KEYS = Object.keys(B);
/** Needed to reply, so always shown and required. */
export const LOCKED_KEYS = ["name", "email"];
export const isBuiltin = (key: string) => key in B;
export const MAX_FIELDS = 20;
export const DEFAULT_SUBMIT = "Send request";
export const DEFAULT_CONFIRMATION = "Thanks — your request was sent. The business will get back to you.";

/** Starting fields by website type; owners can change all of it. */
export const defaultInquiryForm = (siteType?: string | null): InquiryFormConfig => {
  const t = siteType ?? "store";
  const on: Record<string, boolean> = {
    name: true, email: true, phone: true, item: true, message: true,
    quantity: t === "store" || t === "food",
    preferred_date: t !== "store",
    address: t === "business",
  };
  return {
    fields: BUILTIN_KEYS.map((key) => ({
      key, label: B[key].label, type: B[key].type, ...(B[key].placeholder ? { placeholder: B[key].placeholder } : {}),
      visible: !!on[key], required: key === "name" || key === "email" || key === "message",
    })),
    submitLabel: DEFAULT_SUBMIT,
    confirmation: DEFAULT_CONFIRMATION,
  };
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Cleans stored settings; anything unusable falls back to the defaults. */
export const normalizeInquiryForm = (raw: unknown, siteType?: string | null): InquiryFormConfig => {
  const base = defaultInquiryForm(siteType);
  const r = raw as { fields?: unknown; submitLabel?: unknown; confirmation?: unknown } | null;
  if (!r || typeof r !== "object" || !Array.isArray(r.fields)) return base;
  const seen = new Set<string>();
  const fields: InquiryField[] = [];
  for (const f of r.fields.slice(0, MAX_FIELDS) as Record<string, unknown>[]) {
    if (!f || typeof f !== "object") continue;
    const key = str(f.key, 32);
    const builtin = isBuiltin(key);
    if ((!builtin && !/^c_[a-z0-9]{1,24}$/.test(key)) || seen.has(key)) continue;
    const type = builtin ? B[key].type : (CUSTOM_TYPES.includes(f.type as InquiryFieldType) ? (f.type as InquiryFieldType) : null);
    const label = str(f.label, 60) || (builtin ? B[key].label : "");
    if (!type || !label) continue;
    const options = type === "select" && Array.isArray(f.options)
      ? [...new Set(f.options.map((o) => str(o, 60)).filter(Boolean))].slice(0, 20) : undefined;
    if (type === "select" && !options?.length) continue;
    const locked = LOCKED_KEYS.includes(key);
    const placeholder = str(f.placeholder, 80);
    seen.add(key);
    fields.push({
      key, label, type, visible: locked || f.visible !== false, required: locked || f.required === true,
      ...(placeholder ? { placeholder } : {}), ...(options ? { options } : {}),
    });
  }
  for (const d of base.fields) if (!seen.has(d.key)) fields.push(LOCKED_KEYS.includes(d.key) ? d : { ...d, visible: false, required: false });
  return {
    fields,
    submitLabel: str(r.submitLabel, 40) || DEFAULT_SUBMIT,
    confirmation: str(r.confirmation, 300) || DEFAULT_CONFIRMATION,
  };
};

export interface InquiryResponse { key: string; label: string; type: InquiryFieldType; value: string | boolean }
export interface CleanInquiry {
  name: string; email: string; phone: string | null; item: string | null; quantity: number | null;
  preferred_date: string | null; address: string | null; message: string | null;
  /** Answers to the owner's custom fields. */
  responses: InquiryResponse[];
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const validDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

/** Checks a visitor's answers against the form. Hidden fields are ignored. */
export const validateInquiry = (
  form: InquiryFormConfig, values: Record<string, unknown>,
): { ok: true; data: CleanInquiry } | { ok: false; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  const out: Record<string, string | number | null> = {};
  const responses: InquiryResponse[] = [];
  for (const f of form.fields) {
    if (!f.visible) continue;
    const raw = values?.[f.key];
    if (f.type === "checkbox") {
      const checked = raw === true;
      if (f.required && !checked) errors[f.key] = `${f.label} is required.`;
      else responses.push({ key: f.key, label: f.label, type: f.type, value: checked });
      continue;
    }
    const v = (typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw : "").trim();
    if (!v) { if (f.required) errors[f.key] = `${f.label} is required.`; continue; }
    let value: string | number = v;
    if (f.type === "textarea") { if (v.length > 4000) errors[f.key] = `${f.label} is too long.`; }
    else if (v.length > 300) errors[f.key] = `${f.label} is too long.`;
    if (f.type === "email" && (!EMAIL.test(v) || v.length > 255)) errors[f.key] = "Enter a valid email address.";
    if (f.type === "tel" && v.length > 40) errors[f.key] = "Enter a valid phone number.";
    if (f.type === "date" && !validDate(v)) errors[f.key] = "Enter a valid date.";
    if (f.type === "select" && !f.options?.includes(v)) errors[f.key] = `Choose an option for ${f.label}.`;
    if (f.type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n) || Math.abs(n) > 1e9) errors[f.key] = "Enter a number.";
      else if (f.key === "quantity" && (!Number.isInteger(n) || n < 1 || n > 100000)) errors[f.key] = "Enter a whole number of 1 or more.";
      else value = n;
    }
    if (errors[f.key]) continue;
    if (isBuiltin(f.key)) out[f.key] = f.key === "email" ? String(value).toLowerCase() : value;
    else responses.push({ key: f.key, label: f.label, type: f.type, value: String(value) });
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const s = (k: string) => (out[k] == null ? null : String(out[k]));
  return {
    ok: true,
    data: {
      name: s("name")!, email: s("email")!, phone: s("phone"), item: s("item"),
      quantity: typeof out.quantity === "number" ? out.quantity : null,
      preferred_date: s("preferred_date"), address: s("address"), message: s("message"), responses,
    },
  };
};

export const REQUEST_STATUSES = ["new", "in_progress", "awaiting_customer", "quote_sent", "accepted", "declined", "completed", "archived"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  new: "New", in_progress: "In progress", awaiting_customer: "Awaiting customer response", quote_sent: "Quote sent",
  accepted: "Accepted", declined: "Declined", completed: "Completed", archived: "Archived",
};
