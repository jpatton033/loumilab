import { beforeEach, describe, expect, it } from "vitest";
import {
  BUDGETS, DISCOVERY_QUESTIONS, GOALS, MAX_DISCOVERY_QUESTIONS, REFERENCE_RE, SERVICE_LINKS, describeAssessment, discoveryQuestions,
  emptyAssessment, goalForService, normalizeAssessment, safeAnalyticsParams, validateAssessment, validateStep,
} from "../../supabase/functions/_shared/studioAssessment";
import { assessmentLink, captureAttribution, loadDraft, saveDraft } from "@/lib/studio/assessment";
import { assessmentsToCsv, csvCell, type AssessmentRow } from "@/lib/studio/export";
import { trackStudio, writeConsent } from "@/lib/tracking";

const valid = () => ({ ...emptyAssessment(), name: "Ada Lovelace", email: "Ada@Example.com", goals: ["ai"], timeline: "exploring", privacy_ack: true });

describe("discovery questions", () => {
  it("gives every single goal between one and five questions from its own track", () => {
    for (const g of GOALS) {
      const qs = discoveryQuestions([g.key]);
      expect(qs.length).toBeGreaterThanOrEqual(1);
      expect(qs.length).toBeLessThanOrEqual(MAX_DISCOVERY_QUESTIONS);
      expect(qs.every((q) => q.track === g.track)).toBe(true);
    }
  });

  it("asks the five integration questions for system integration", () => {
    expect(discoveryQuestions(["integrate"]).map((q) => q.id).sort()).toEqual(["sys_automatic", "sys_connect", "sys_current", "sys_new", "sys_transfer"]);
  });

  it("never shows more than five questions, even with everything selected", () => {
    expect(discoveryQuestions(GOALS.map((g) => g.key))).toHaveLength(MAX_DISCOVERY_QUESTIONS);
  });

  it("represents each selected area before repeating one, without duplicates", () => {
    const qs = discoveryQuestions(["integrate", "custom_software", "ai", "workflows", "website"]);
    expect(new Set(qs.map((q) => q.track)).size).toBe(5);
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
  });

  it("asks about current systems only once when integration and website are both selected", () => {
    const ids = discoveryQuestions(["integrate", "website"]).map((q) => q.id);
    expect(ids).toContain("sys_current");
    expect(ids).not.toContain("web_systems");
  });

  it("shows nothing when no goal is selected, and a general question for the catch-all goals", () => {
    expect(discoveryQuestions([])).toEqual([]);
    expect(discoveryQuestions(["not_sure"]).map((q) => q.id)).toEqual(["general"]);
  });

  it("keeps question ids unique", () => {
    expect(new Set(DISCOVERY_QUESTIONS.map((q) => q.id)).size).toBe(DISCOVERY_QUESTIONS.length);
  });
});

describe("validation", () => {
  it("accepts a minimal assessment and lowercases the email", () => {
    const a = normalizeAssessment(valid());
    expect(validateAssessment(a)).toEqual({});
    expect(a.email).toBe("ada@example.com");
  });

  it("accepts personal email domains", () => {
    expect(validateStep(1, normalizeAssessment({ ...valid(), email: "someone@gmail.com" }))).toEqual({});
  });

  it("requires name, a valid email, a goal, a timeline and the privacy acknowledgment", () => {
    const errors = validateAssessment(normalizeAssessment({ ...emptyAssessment(), email: "not-an-email" }));
    expect(Object.keys(errors).sort()).toEqual(["email", "goals", "name", "privacy_ack", "timeline"]);
  });

  it("requires a phone number only when phone is the preferred contact method", () => {
    expect(validateStep(6, normalizeAssessment({ ...valid(), contact_method: "email" })).phone).toBeUndefined();
    expect(validateStep(6, normalizeAssessment({ ...valid(), contact_method: "video" })).phone).toBeUndefined();
    expect(validateStep(6, normalizeAssessment({ ...valid(), contact_method: "phone" })).phone).toBeTruthy();
    expect(validateStep(6, normalizeAssessment({ ...valid(), contact_method: "phone", phone: "+1 (555) 010-2030" })).phone).toBeUndefined();
  });

  it("never requires a budget or marketing consent", () => {
    const a = normalizeAssessment({ ...valid(), budget: "", marketing_consent: false });
    expect(validateAssessment(a)).toEqual({});
    expect(a.marketing_consent).toBe(false);
  });

  it("keeps every budget range valid, so no prospect is turned away by budget", () => {
    for (const b of BUDGETS) expect(validateAssessment(normalizeAssessment({ ...valid(), budget: b.key }))).toEqual({});
  });

  it("drops unknown options, answers to questions that were not asked, and control characters", () => {
    const a = normalizeAssessment({
      ...valid(), goals: ["ai", "made_up"], timeline: "whenever", budget: "a_million", org_size: "huge", industry: "Nope",
      name: "Ada\u0000 Lovelace\u0007", success: "line one\nline two\u0001",
      discovery: { ai_tasks: { text: " Drafting replies " }, build_what: { text: "not asked" }, ai_tools: { unsure: true, text: "ignored" } },
    });
    expect(a.goals).toEqual(["ai"]);
    expect([a.timeline, a.budget, a.org_size, a.industry]).toEqual(["", "", "", ""]);
    expect(a.name).toBe("Ada  Lovelace");
    expect(a.success).toBe("line one\nline two");
    expect(a.discovery).toEqual({ ai_tasks: { text: "Drafting replies" }, ai_tools: { unsure: true } });
  });

  it("caps long answers", () => {
    expect(normalizeAssessment({ ...valid(), notes: "x".repeat(5000) }).notes).toHaveLength(2000);
  });

  it("lays answers out in readable sections", () => {
    const sections = describeAssessment(normalizeAssessment({ ...valid(), business: "Analytical Engines", budget: "open", discovery: { ai_tasks: { text: "Support replies" } } }));
    expect(sections.map((s) => s.title)).toEqual(["Contact", "Business", "Selected services", "Current environment", "Timeline and investment"]);
    expect(sections[3].lines[0]).toEqual({ label: "What tasks or processes would you like AI to assist with?", value: "Support replies" });
  });
});

describe("service links and references", () => {
  it("maps each service link to a real goal", () => {
    expect(Object.keys(SERVICE_LINKS).sort()).toEqual(["ai", "automation", "consulting", "integration", "software", "website", "workflow"]);
    for (const key of Object.keys(SERVICE_LINKS)) expect(GOALS.some((g) => g.key === goalForService(key))).toBe(true);
    expect(goalForService("AI")).toBe("ai");
    expect(goalForService("constructor")).toBeNull();
    expect(goalForService(null)).toBeNull();
  });

  it("builds shareable links without anything personal", () => {
    expect(assessmentLink("https://loumilab.com", "automation")).toBe("https://loumilab.com/studio/assessment?service=automation");
    expect(assessmentLink("https://loumilab.com")).toBe("https://loumilab.com/studio/assessment");
    expect(assessmentLink("https://loumilab.com", "jane@example.com")).toBe("https://loumilab.com/studio/assessment");
  });

  it("recognises the reference format", () => {
    expect(REFERENCE_RE.test("STU-2026-0001")).toBe(true);
    expect(REFERENCE_RE.test("STU-26-1")).toBe(false);
  });

  it("captures campaign labels and the referring site only", () => {
    expect(captureAttribution("?service=ai&utm_source=linkedin&utm_campaign=q1&email=a@b.co", "https://www.google.com/search?q=secret", "loumilab.com"))
      .toEqual({ utm_source: "linkedin", utm_campaign: "q1", service_param: "ai", referrer: "google.com" });
    expect(captureAttribution("", "https://loumilab.com/services", "www.loumilab.com")).toEqual({});
  });
});

describe("draft", () => {
  beforeEach(() => sessionStorage.clear());

  it("preselects the linked service and lets saved answers survive a reload", () => {
    const first = loadDraft("?service=website");
    expect(first.data.goals).toEqual(["website"]);
    saveDraft({ ...first, step: 3, data: { ...first.data, name: "Ada", goals: ["ai"] } });
    const again = loadDraft("?service=website");
    expect(again.step).toBe(3);
    expect(again.data.name).toBe("Ada");
    expect(again.data.goals).toEqual(["ai", "website"]);
    expect(again.key).toBe(first.key);
  });
});

describe("analytics", () => {
  it("passes only allow-listed, label-shaped values", () => {
    expect(safeAnalyticsParams({ step: 2, services: "ai,website", timeline: "asap", name: "Ada Lovelace", email: "ada@example.com", budget: "I have about $5,000 to spend" }))
      .toEqual({ step: 2, services: "ai,website", timeline: "asap" });
  });

  it("sends events without personal details, and nothing when consent is denied", () => {
    localStorage.clear(); window.dataLayer = []; writeConsent("granted");
    trackStudio("studio_assessment_step_completed", { step: 1, email: "ada@example.com", name: "Ada" });
    expect((window.dataLayer ?? []).find((e) => (e as { event?: string }).event === "studio_assessment_step_completed")).toEqual({ event: "studio_assessment_step_completed", step: 1 });
    writeConsent("denied"); window.dataLayer = [];
    trackStudio("studio_assessment_submitted", { services: "ai" });
    expect((window.dataLayer ?? []).filter((e) => (e as { event?: string }).event === "studio_assessment_submitted")).toEqual([]);
  });
});

describe("CSV export", () => {
  const row = {
    id: "1", reference: "STU-2026-0007", submission_key: "k", content_hash: "h", schema_version: 1, name: 'Ada "Countess" Lovelace', business: "=HYPERLINK(1)",
    email: "ada@example.com", phone: null, website: null, industry: "Other", org_size: "2-10", services: ["ai", "website"],
    answers: { industry_other: "Mathematics", challenges: ["manual_work"], success: "Less typing,\nmore thinking", discovery: { ai_tasks: { text: "Replies" } } },
    timeline: "asap", budget_range: "5k_10k", contact_method: "email", privacy_ack_at: "2026-12-20T00:00:00Z", marketing_consent: false,
    attribution: { utm_source: "linkedin" }, status: "proposal_sent", internal_notes: "Call Tuesday", assigned_to: null, follow_up_at: "2026-12-28",
    estimated_value_cents: 750000, final_value_cents: null, archived_at: null, notify_status: "sent", confirm_status: "sent", notify_attempts: 1,
    confirm_attempts: 1, email_last_error: null, created_at: "2026-12-20T00:00:00Z", updated_at: "2026-12-20T00:00:00Z",
  } as unknown as AssessmentRow;

  it("writes one header row and one row per assessment with readable labels", () => {
    const [header, line, ...rest] = assessmentsToCsv([row]).split("\r\n");
    expect(rest).toEqual([]);
    expect(header.split(",")).toHaveLength(31);
    expect(line).toContain('"STU-2026-0007"');
    expect(line).toContain('"Proposal Sent"');
    expect(line).toContain('"Implement AI into existing processes; Develop or improve a website"');
    expect(line).toContain('"$5,000–$10,000"');
    expect(line).toContain('"Other — Mathematics"');
    expect(line).toContain('"7500"');
  });

  it("escapes quotes and defuses spreadsheet formulas", () => {
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(assessmentsToCsv([row])).toContain(`"'=HYPERLINK(1)"`);
  });
});
