import { supabase } from "@/integrations/supabase/client";
import {
  ATTRIBUTION_KEYS, SERVICE_LINKS, emptyAssessment, goalForService, normalizeAssessment,
  type AssessmentInput, type Errors,
} from "../../../supabase/functions/_shared/studioAssessment";

export * from "../../../supabase/functions/_shared/studioAssessment";

const STORE_KEY = "studio.assessment.v1";

export interface Draft {
  data: AssessmentInput;
  /** 0 = introduction, 1–6 = questionnaire steps. */
  step: number;
  /** Sent with the submission so a repeated send returns the same reference. */
  key: string;
  startedAt: number | null;
  attribution: Record<string, string>;
}

/** Where the visitor came from. Campaign labels and the referring site only — nothing personal. */
export function captureAttribution(search: string, referrer: string, host: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const k of ATTRIBUTION_KEYS) { const v = params.get(k)?.trim().slice(0, 120); if (v) out[k] = v; }
  const service = params.get("service")?.toLowerCase();
  if (service && Object.prototype.hasOwnProperty.call(SERVICE_LINKS, service)) out.service_param = service;
  try {
    const ref = referrer ? new URL(referrer).hostname.replace(/^www\./, "") : "";
    if (ref && ref !== host.replace(/^www\./, "")) out.referrer = ref;
  } catch { /* not a usable address */ }
  return out;
}

export function newDraft(search: string): Draft {
  const data = emptyAssessment();
  const goal = goalForService(new URLSearchParams(search).get("service"));
  if (goal) data.goals = [goal];
  return {
    data, step: 0, key: crypto.randomUUID(), startedAt: null,
    attribution: typeof document === "undefined" ? {} : captureAttribution(search, document.referrer, location.hostname),
  };
}

/** Answers survive Back, Continue and a refresh in this tab; a service link adds its goal to them. */
export function loadDraft(search: string): Draft {
  const fresh = newDraft(search);
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (!raw) return fresh;
    const saved = JSON.parse(raw) as Partial<Draft>;
    if (!saved || typeof saved.key !== "string" || !saved.data) return fresh;
    const data = { ...emptyAssessment(), ...saved.data };
    for (const g of fresh.data.goals) if (!data.goals.includes(g)) data.goals = [...data.goals, g];
    return {
      data, key: saved.key, step: Math.min(Math.max(Number(saved.step) || 0, 0), 6),
      startedAt: typeof saved.startedAt === "number" ? saved.startedAt : null,
      attribution: { ...fresh.attribution, ...(saved.attribution ?? {}) },
    };
  } catch { return fresh; }
}

export const saveDraft = (draft: Draft) => { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(draft)); } catch { /* storage unavailable */ } };
export const clearDraft = () => { try { sessionStorage.removeItem(STORE_KEY); } catch { /* storage unavailable */ } };

export interface SubmitResult { reference?: string; responseTime?: string | null; error?: string; fields?: Errors }

export async function submitAssessment(draft: Draft, honeypot: string): Promise<SubmitResult> {
  const { data, error } = await supabase.functions.invoke("studio-assessment", {
    body: {
      action: "submit", submission_key: draft.key, assessment: normalizeAssessment(draft.data), attribution: draft.attribution,
      elapsed_ms: Math.min(Math.max(Date.now() - (draft.startedAt ?? Date.now()), 0), 86_400_000),
      ...(honeypot ? { company_url: honeypot.slice(0, 300) } : {}),
    },
  });
  if (error) {
    let body: { error?: string; fields?: Errors } | null = null;
    try { body = await (error as { context?: Response }).context?.json(); } catch { /* no readable body */ }
    return { error: body?.error ?? "We couldn't send your assessment. Please check your connection and try again.", fields: body?.fields };
  }
  if (!data?.reference) return { error: "We couldn't send your assessment. Please try again in a moment." };
  return { reference: data.reference as string, responseTime: (data.response_time as string | null) ?? null };
}

export const assessmentLink = (origin: string, service?: string) =>
  `${origin}/studio/assessment${service && Object.prototype.hasOwnProperty.call(SERVICE_LINKS, service) ? `?service=${service}` : ""}`;
