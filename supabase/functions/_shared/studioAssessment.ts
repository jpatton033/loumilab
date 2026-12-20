/**
 * Studio Project Assessment — the one rulebook shared by the public page,
 * the submission endpoint and the tests. Import-free on purpose.
 *
 * Question ids and option keys are stable: saved assessments reference them.
 */
export const ASSESSMENT_SCHEMA_VERSION = 1;

export interface Option { key: string; label: string }

export const ORG_SIZES: Option[] = [
  { key: "solo", label: "Individual / Independent professional" },
  { key: "2-10", label: "2–10 employees" },
  { key: "11-50", label: "11–50 employees" },
  { key: "51-200", label: "51–200 employees" },
  { key: "201-500", label: "201–500 employees" },
  { key: "501-1000", label: "501–1,000 employees" },
  { key: "1000+", label: "1,000+ employees" },
];

export const INDUSTRIES: string[] = [
  "Professional services", "Retail & e-commerce", "Food & hospitality", "Healthcare", "Finance & insurance",
  "Real estate & construction", "Manufacturing & logistics", "Education", "Nonprofit", "Technology & software",
  "Media & creative", "Government & public sector", "Other",
];

export type Track = "systems" | "build" | "ai" | "workflow" | "website" | "general";

export interface Goal extends Option { track: Track }

export const GOALS: Goal[] = [
  { key: "integrate", label: "Integrate existing systems with new technology", track: "systems" },
  { key: "custom_software", label: "Develop custom software or applications", track: "build" },
  { key: "automate", label: "Automate repetitive tasks", track: "systems" },
  { key: "workflows", label: "Improve business workflows and operations", track: "workflow" },
  { key: "ai", label: "Implement AI into existing processes", track: "ai" },
  { key: "modernize", label: "Modernize outdated technology", track: "systems" },
  { key: "website", label: "Develop or improve a website", track: "website" },
  { key: "saas", label: "Build a SaaS platform or digital product", track: "build" },
  { key: "data", label: "Improve data management and reporting", track: "general" },
  { key: "reduce_costs", label: "Reduce technology and software costs", track: "general" },
  { key: "consulting", label: "Explore technology consulting", track: "general" },
  { key: "not_sure", label: "I'm not sure where to start", track: "general" },
  { key: "other", label: "Other", track: "general" },
];

/** Shareable links: /studio/assessment?service=<key> preselects one goal. */
export const SERVICE_LINKS: Record<string, { goal: string; label: string }> = {
  integration: { goal: "integrate", label: "System integration" },
  automation: { goal: "automate", label: "Automation" },
  ai: { goal: "ai", label: "AI implementation" },
  software: { goal: "custom_software", label: "Custom software" },
  workflow: { goal: "workflows", label: "Workflow optimization" },
  website: { goal: "website", label: "Website development" },
  consulting: { goal: "consulting", label: "Technology consulting" },
};
export const goalForService = (param: string | null | undefined): string | null =>
  (param && Object.prototype.hasOwnProperty.call(SERVICE_LINKS, param.toLowerCase()) ? SERVICE_LINKS[param.toLowerCase()].goal : null);

export const PROCESS_CHOICES = [
  "Manual data entry", "Email", "Spreadsheets", "Existing software integrations", "Paper-based processes",
  "Custom internal software", "Other", "Unsure",
];

export interface DiscoveryQuestion {
  id: string;
  track: Track;
  label: string;
  kind: "text" | "single" | "multi";
  choices?: string[];
  /** Questions sharing a topic ask for the same information; only the first is shown. */
  topic?: string;
  placeholder?: string;
}

/** Listed per track in priority order. */
export const DISCOVERY_QUESTIONS: DiscoveryQuestion[] = [
  { id: "sys_current", track: "systems", topic: "systems", kind: "text", label: "What software, platforms, or systems do you currently use?", placeholder: "For example: QuickBooks, Salesforce, Google Sheets" },
  { id: "sys_connect", track: "systems", kind: "text", label: "Which systems or processes would you like to connect?" },
  { id: "sys_transfer", track: "systems", topic: "process", kind: "multi", choices: PROCESS_CHOICES, label: "How is information currently transferred between these systems?" },
  { id: "sys_automatic", track: "systems", kind: "text", label: "What would you like to happen automatically?" },
  { id: "sys_new", track: "systems", kind: "text", label: "What new technology are you considering?" },

  { id: "build_what", track: "build", kind: "text", label: "What would you like to build?" },
  { id: "build_users", track: "build", kind: "text", label: "Who will use the application?" },
  { id: "build_functions", track: "build", kind: "text", label: "What are the primary functions it needs to perform?" },
  { id: "build_existing", track: "build", kind: "single", choices: ["Yes, a live product", "Yes, a prototype", "Not yet"], label: "Do you have an existing product or prototype?" },

  { id: "ai_tasks", track: "ai", kind: "text", label: "What tasks or processes would you like AI to assist with?" },
  { id: "ai_tools", track: "ai", kind: "text", label: "Are you currently using any AI tools?" },
  { id: "ai_concerns", track: "ai", kind: "text", label: "What concerns do you have about implementing AI?" },

  { id: "wf_process", track: "workflow", topic: "process", kind: "text", label: "Describe your current process." },
  { id: "wf_time", track: "workflow", kind: "text", label: "Which tasks consume the most time?" },
  { id: "wf_issues", track: "workflow", kind: "text", label: "Where do delays, errors, or inefficiencies occur?" },
  { id: "wf_frequency", track: "workflow", kind: "single", choices: ["Several times a day", "Daily", "Weekly", "Monthly", "Occasionally"], label: "Approximately how frequently are these tasks performed?" },

  { id: "web_existing", track: "website", kind: "single", choices: ["Yes", "No", "In progress"], label: "Do you currently have a website?" },
  { id: "web_actions", track: "website", kind: "text", label: "What would you like visitors to be able to do?" },
  { id: "web_systems", track: "website", topic: "systems", kind: "text", label: "Are there existing business systems that need to connect to the website?" },

  { id: "general", track: "general", kind: "text", label: "Tell us a little about your current setup and what prompted you to look for help." },
];

export const MAX_DISCOVERY_QUESTIONS = 5;
const TRACK_ORDER: Track[] = ["systems", "build", "ai", "workflow", "website", "general"];

/**
 * The discovery questions for a set of selected goals: one pass across the
 * selected tracks at a time, so every track is represented before any track
 * gets a second question, overlapping topics asked once, never more than five.
 */
export function discoveryQuestions(goalKeys: string[]): DiscoveryQuestion[] {
  const tracks = TRACK_ORDER.filter((t) => GOALS.some((g) => g.track === t && goalKeys.includes(g.key)));
  if (tracks.length === 0) return [];
  const queues = tracks.map((t) => DISCOVERY_QUESTIONS.filter((q) => q.track === t));
  const out: DiscoveryQuestion[] = [];
  const topics = new Set<string>();
  let progressed = true;
  while (out.length < MAX_DISCOVERY_QUESTIONS && progressed) {
    progressed = false;
    for (const queue of queues) {
      if (out.length >= MAX_DISCOVERY_QUESTIONS) break;
      let q = queue.shift();
      while (q && q.topic && topics.has(q.topic)) q = queue.shift();
      if (!q) continue;
      if (q.topic) topics.add(q.topic);
      out.push(q);
      progressed = true;
    }
  }
  return out;
}

export const CHALLENGES: Option[] = [
  { key: "manual_work", label: "Too much manual work" },
  { key: "disconnected", label: "Disconnected software and systems" },
  { key: "costs", label: "High operating costs" },
  { key: "duplicate_entry", label: "Duplicate data entry" },
  { key: "reporting", label: "Limited reporting and visibility" },
  { key: "scaling", label: "Difficulty scaling operations" },
  { key: "outdated", label: "Outdated technology" },
  { key: "customer_experience", label: "Poor customer experience" },
  { key: "security", label: "Security or compliance concerns" },
  { key: "resources", label: "Limited internal technical resources" },
  { key: "other", label: "Other" },
];

export const TIMELINES: Option[] = [
  { key: "asap", label: "As soon as possible" },
  { key: "30_days", label: "Within 30 days" },
  { key: "1_3_months", label: "Within 1–3 months" },
  { key: "3_6_months", label: "Within 3–6 months" },
  { key: "6_plus_months", label: "More than 6 months" },
  { key: "exploring", label: "Just exploring options" },
];

/** Discovery ranges only. These are not Loumilab prices or minimums. */
export const BUDGETS: Option[] = [
  { key: "under_1k", label: "Under $1,000" },
  { key: "1k_2_5k", label: "$1,000–$2,500" },
  { key: "2_5k_5k", label: "$2,500–$5,000" },
  { key: "5k_10k", label: "$5,000–$10,000" },
  { key: "10k_25k", label: "$10,000–$25,000" },
  { key: "25k_50k", label: "$25,000–$50,000" },
  { key: "50k_plus", label: "$50,000+" },
  { key: "open", label: "Open to recommendations" },
  { key: "discuss", label: "Prefer to discuss" },
];

export const CONTACT_METHODS: Option[] = [
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "video", label: "Video consultation" },
];

export const STATUSES: Option[] = [
  { key: "new", label: "New" },
  { key: "under_review", label: "Under Review" },
  { key: "contacted", label: "Contacted" },
  { key: "consultation_scheduled", label: "Consultation Scheduled" },
  { key: "proposal_pending", label: "Proposal Pending" },
  { key: "proposal_sent", label: "Proposal Sent" },
  { key: "negotiating", label: "Negotiating" },
  { key: "converted", label: "Converted" },
  { key: "on_hold", label: "On Hold" },
  { key: "closed_lost", label: "Closed / Lost" },
];

export const labelOf = (options: Option[], key: string | null | undefined): string =>
  options.find((o) => o.key === key)?.label ?? (key ?? "");

export interface DiscoveryAnswer { text?: string; choices?: string[]; unsure?: boolean }

export interface AssessmentInput {
  name: string; business: string; email: string; phone: string; website: string;
  industry: string; industry_other: string; org_size: string;
  goals: string[]; goals_detail: string;
  discovery: Record<string, DiscoveryAnswer>;
  challenges: string[]; challenges_other: string; success: string; constraints: string;
  timeline: string; budget: string;
  notes: string; contact_method: string;
  privacy_ack: boolean; marketing_consent: boolean;
}

export const emptyAssessment = (): AssessmentInput => ({
  name: "", business: "", email: "", phone: "", website: "", industry: "", industry_other: "", org_size: "",
  goals: [], goals_detail: "", discovery: {}, challenges: [], challenges_other: "", success: "", constraints: "",
  timeline: "", budget: "", notes: "", contact_method: "email", privacy_ack: false, marketing_consent: false,
});

export const LIMITS = { short: 160, long: 2000 };
export const STEP_COUNT = 6;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\-.\s\d]{7,25}$/;

/** Trims, removes control characters and caps length. Line breaks survive in long answers. */
export function clean(value: unknown, max: number, multiline = false): string {
  if (typeof value !== "string") return "";
  const stripped = multiline
    // deno-lint-ignore no-control-regex
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    // deno-lint-ignore no-control-regex
    : value.replace(/[\u0000-\u001F\u007F]/g, " ");
  return stripped.trim().slice(0, max);
}

const keysIn = (options: Option[], values: unknown): string[] =>
  Array.isArray(values) ? options.map((o) => o.key).filter((k) => values.includes(k)) : [];

/** Normalises anything a browser sends into a safe, allow-listed assessment. */
export function normalizeAssessment(raw: unknown): AssessmentInput {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const goals = keysIn(GOALS, r.goals);
  const industry = INDUSTRIES.includes(r.industry as string) ? (r.industry as string) : "";
  const discovery: Record<string, DiscoveryAnswer> = {};
  const given = (r.discovery && typeof r.discovery === "object" ? r.discovery : {}) as Record<string, unknown>;
  for (const q of discoveryQuestions(goals)) {
    const a = (given[q.id] && typeof given[q.id] === "object" ? given[q.id] : {}) as Record<string, unknown>;
    const unsure = a.unsure === true;
    const text = unsure ? "" : clean(a.text, LIMITS.long, true);
    const choices = unsure || !q.choices || !Array.isArray(a.choices) ? [] : q.choices.filter((c) => (a.choices as unknown[]).includes(c));
    const kept = q.kind === "single" ? choices.slice(0, 1) : choices;
    if (unsure || text || kept.length) discovery[q.id] = { ...(text ? { text } : {}), ...(kept.length ? { choices: kept } : {}), ...(unsure ? { unsure: true } : {}) };
  }
  const challenges = keysIn(CHALLENGES, r.challenges);
  return {
    name: clean(r.name, 120), business: clean(r.business, LIMITS.short), email: clean(r.email, 254).toLowerCase(),
    phone: clean(r.phone, 30), website: clean(r.website, 200), industry,
    industry_other: industry === "Other" ? clean(r.industry_other, 80) : "",
    org_size: ORG_SIZES.some((o) => o.key === r.org_size) ? (r.org_size as string) : "",
    goals, goals_detail: clean(r.goals_detail, LIMITS.long, true), discovery,
    challenges, challenges_other: challenges.includes("other") ? clean(r.challenges_other, LIMITS.short) : "",
    success: clean(r.success, LIMITS.long, true), constraints: clean(r.constraints, LIMITS.long, true),
    timeline: TIMELINES.some((o) => o.key === r.timeline) ? (r.timeline as string) : "",
    budget: BUDGETS.some((o) => o.key === r.budget) ? (r.budget as string) : "",
    notes: clean(r.notes, LIMITS.long, true),
    contact_method: CONTACT_METHODS.some((o) => o.key === r.contact_method) ? (r.contact_method as string) : "email",
    privacy_ack: r.privacy_ack === true, marketing_consent: r.marketing_consent === true,
  };
}

export type Errors = Partial<Record<string, string>>;

/** Rules for one step (1–6) of the questionnaire. Step 3 has no required answers. */
export function validateStep(step: number, a: AssessmentInput): Errors {
  const e: Errors = {};
  if (step === 1) {
    if (a.name.length < 2) e.name = "Please enter your full name.";
    if (!EMAIL_RE.test(a.email)) e.email = "Please enter a valid email address.";
    if (a.phone && !PHONE_RE.test(a.phone)) e.phone = "Please enter a valid phone number, or leave it blank.";
  }
  if (step === 2 && a.goals.length === 0) e.goals = "Choose at least one option. \"I'm not sure where to start\" is a fine answer.";
  if (step === 5 && !a.timeline) e.timeline = "Choose the option closest to your timing.";
  if (step === 6) {
    if (a.contact_method === "phone" && !PHONE_RE.test(a.phone)) e.phone = "Add a phone number so we can call you, or choose another contact method.";
    if (!a.privacy_ack) e.privacy_ack = "Please confirm so we can contact you about your inquiry.";
  }
  return e;
}

/** Full validation, used by the endpoint and before the final submit. */
export function validateAssessment(a: AssessmentInput): Errors {
  let all: Errors = {};
  for (let s = 1; s <= STEP_COUNT; s++) all = { ...all, ...validateStep(s, a) };
  return all;
}

export const firstNameOf = (name: string): string => name.trim().split(/\s+/)[0] ?? "";

/** STU-2026-0001 style label. It identifies an assessment to people; it opens nothing. */
export const REFERENCE_RE = /^STU-\d{4}-\d{4,}$/;

export interface AnswerLine { label: string; value: string }
export interface AnswerSection { title: string; lines: AnswerLine[] }

export interface StoredAnswers {
  goals_detail?: string; discovery?: Record<string, DiscoveryAnswer>; challenges?: string[];
  challenges_other?: string; success?: string; constraints?: string; notes?: string; industry_other?: string;
}

export const discoveryAnswerText = (a: DiscoveryAnswer | undefined): string => {
  if (!a) return "";
  if (a.unsure) return "I'm not sure";
  return [a.choices?.join(", "), a.text].filter(Boolean).join(" — ");
};

/** One readable layout of an assessment, shared by the review step, emails, admin, CSV and PDF. */
export function describeAssessment(a: AssessmentInput): AnswerSection[] {
  const line = (label: string, value: string): AnswerLine[] => (value ? [{ label, value }] : []);
  const industry = a.industry === "Other" && a.industry_other ? `Other — ${a.industry_other}` : a.industry;
  return [
    { title: "Contact", lines: [
      ...line("Name", a.name), ...line("Email", a.email), ...line("Phone", a.phone),
      ...line("Preferred contact", labelOf(CONTACT_METHODS, a.contact_method)),
    ] },
    { title: "Business", lines: [
      ...line("Business or organization", a.business), ...line("Website", a.website), ...line("Industry", industry),
      ...line("Organization size", labelOf(ORG_SIZES, a.org_size)),
    ] },
    { title: "Selected services", lines: [
      ...line("Looking to", a.goals.map((g) => labelOf(GOALS, g)).join("; ")), ...line("More detail", a.goals_detail),
    ] },
    { title: "Current environment", lines: discoveryQuestions(a.goals).flatMap((q) => line(q.label, discoveryAnswerText(a.discovery[q.id]))) },
    { title: "Challenges and objectives", lines: [
      ...line("Challenges", a.challenges.map((c) => (c === "other" && a.challenges_other ? `Other — ${a.challenges_other}` : labelOf(CHALLENGES, c))).join("; ")),
      ...line("A successful solution", a.success), ...line("Requirements or limitations", a.constraints),
    ] },
    { title: "Timeline and investment", lines: [
      ...line("Ideal start", labelOf(TIMELINES, a.timeline)), ...line("Estimated budget", labelOf(BUDGETS, a.budget)),
    ] },
    { title: "Anything else", lines: line("Notes", a.notes) },
  ].filter((s) => s.lines.length > 0);
}

/** Rebuilds the questionnaire answers from a saved row. */
export function fromStored(row: {
  name: string; business: string | null; email: string; phone: string | null; website: string | null; industry: string | null;
  org_size: string | null; services: string[]; answers: unknown; timeline: string | null; budget_range: string | null;
  contact_method: string; marketing_consent: boolean;
}): AssessmentInput {
  const s = (row.answers && typeof row.answers === "object" ? row.answers : {}) as StoredAnswers;
  return {
    name: row.name, business: row.business ?? "", email: row.email, phone: row.phone ?? "", website: row.website ?? "",
    industry: row.industry ?? "", industry_other: s.industry_other ?? "", org_size: row.org_size ?? "",
    goals: row.services ?? [], goals_detail: s.goals_detail ?? "", discovery: s.discovery ?? {},
    challenges: s.challenges ?? [], challenges_other: s.challenges_other ?? "", success: s.success ?? "", constraints: s.constraints ?? "",
    timeline: row.timeline ?? "", budget: row.budget_range ?? "", notes: s.notes ?? "", contact_method: row.contact_method,
    privacy_ack: true, marketing_consent: row.marketing_consent,
  };
}

/** Analytics may carry only these keys, and only short labels or numbers. */
export const ANALYTICS_KEYS = ["step", "services", "service_count", "timeline", "budget", "entry", "status"] as const;
export function safeAnalyticsParams(params: Record<string, unknown>): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const k of ANALYTICS_KEYS) {
    const v = params[k];
    if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "string" && /^[a-z0-9_,+\-]{1,120}$/i.test(v)) out[k] = v;
  }
  return out;
}

export const ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
