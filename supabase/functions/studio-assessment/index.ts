import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { admin, requireUser } from "../_shared/auth.ts";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { sendManagedEmail } from "../_shared/managed-email.ts";
import {
  ASSESSMENT_SCHEMA_VERSION, ATTRIBUTION_KEYS, SERVICE_LINKS, clean, describeAssessment, firstNameOf, fromStored,
  normalizeAssessment, validateAssessment,
} from "../_shared/studioAssessment.ts";

/**
 * Studio Project Assessment.
 *
 * submit — public. Validates, stores the assessment, then sends both emails.
 *          The assessment is saved before any email is attempted.
 * resend — signed-in staff. Sends any email that has not gone out yet.
 * retry  — scheduled. Retries emails that failed or never left.
 *
 * Visitors can only add an assessment here. Nothing is ever read back by reference.
 */
const SITE = "https://loumilab.com";
const NOTIFY_TO = "jpatton@loumilab.com";
const MAX_ATTEMPTS = 6;
const MIN_FILL_MS = 4000;

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("submit"),
    submission_key: z.string().uuid(),
    assessment: z.record(z.unknown()),
    attribution: z.record(z.unknown()).optional(),
    elapsed_ms: z.number().int().min(0).max(86_400_000),
    /** Honeypot: real visitors never fill this in. */
    company_url: z.string().max(300).optional(),
  }),
  z.object({ action: z.literal("resend"), assessment_id: z.string().uuid() }),
  z.object({ action: z.literal("retry") }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const t = { charcoal: "#18181b", text: "#1c1c20", muted: "#63636e", accent: "#0d7ff2", border: "#e6e7eb", soft: "#f6f7f9", bg: "#ffffff", font: "Arial, Helvetica, sans-serif" };
const shell = (preview: string, heading: string, body: string) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:40px 0;background-color:${t.bg};font-family:${t.font};">
<div style="display:none;font-size:1px;color:${t.bg};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;border-collapse:separate;background-color:${t.bg};border:1px solid ${t.border};border-radius:14px;overflow:hidden;">
<tr><td style="background-color:${t.charcoal};padding:28px 32px;text-align:center;">
<p style="margin:0;color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.24em;font-family:${t.font};">LOUMILAB<span style="color:${t.accent};">.</span></p>
<p style="margin:8px 0 0;color:rgba(255,255,255,0.6);font-size:10px;letter-spacing:0.2em;text-transform:uppercase;">Design. Build. Innovate. Secure.</p></td></tr>
<tr><td style="padding:36px 32px;">${heading ? `<h1 style="margin:0 0 18px;font-size:22px;font-weight:600;color:${t.text};">${esc(heading)}</h1>` : ""}${body}</td></tr>
<tr><td style="padding:20px 32px;background-color:${t.soft};border-top:1px solid ${t.border};text-align:center;">
<p style="margin:0;font-size:11px;color:${t.muted};letter-spacing:0.04em;">&copy; Loumilab &middot; <a href="https://loumilab.com" style="color:${t.muted};text-decoration:none;">loumilab.com</a></p></td></tr>
</table></td></tr></table></body></html>`;
const para = (text: string) => `<p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:${t.text};">${text}</p>`;

interface Row {
  id: string; reference: string; name: string; business: string | null; email: string; phone: string | null; website: string | null;
  industry: string | null; org_size: string | null; services: string[]; answers: unknown; timeline: string | null;
  budget_range: string | null; contact_method: string; marketing_consent: boolean; created_at: string;
  notify_status: string; confirm_status: string; notify_attempts: number; confirm_attempts: number;
}
const ROW_COLUMNS = "id, reference, name, business, email, phone, website, industry, org_size, services, answers, timeline, budget_range, contact_method, marketing_consent, created_at, notify_status, confirm_status, notify_attempts, confirm_attempts";

function notificationHtml(row: Row): string {
  const sections = describeAssessment(fromStored(row));
  const submitted = new Date(row.created_at).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" });
  const blocks = sections.map((s) => `
    <p style="margin:22px 0 8px;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${t.muted};">${esc(s.title)}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">${s.lines.map((l) =>
      `<tr><td style="padding:6px 12px 6px 0;font-size:13px;color:${t.muted};width:170px;vertical-align:top;">${esc(l.label)}</td><td style="padding:6px 0;font-size:14px;color:${t.text};white-space:pre-wrap;vertical-align:top;">${esc(l.value)}</td></tr>`).join("")}</table>`).join("");
  return shell(`Assessment ${row.reference}`, "New Studio assessment",
    `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
      <tr><td style="padding:6px 12px 6px 0;font-size:13px;color:${t.muted};width:170px;">Reference</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:${t.text};">${esc(row.reference)}</td></tr>
      <tr><td style="padding:6px 12px 6px 0;font-size:13px;color:${t.muted};">Submitted</td><td style="padding:6px 0;font-size:14px;color:${t.text};">${esc(submitted)} ET</td></tr></table>
    ${blocks}
    <p style="margin:28px 0 0;"><a href="${SITE}/admin/studio/assessments?id=${row.id}" style="display:inline-block;background-color:${t.charcoal};color:#ffffff;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;">Open the full assessment</a></p>
    <p style="margin:14px 0 0;font-size:12px;color:${t.muted};">Admin sign-in is required to view it. Reply to this email to answer ${esc(firstNameOf(row.name) || "the sender")} directly.</p>`);
}

/** Only a plain given name is echoed back, so the confirmation can't carry someone else's message. */
const greetingName = (name: string) => {
  const first = firstNameOf(name);
  return /^[\p{L}][\p{L}'’-]{0,29}$/u.test(first) ? first : "";
};

function confirmationHtml(row: Row, responseTime: string | null): string {
  const first = greetingName(row.name);
  return shell("We've received your Loumilab Studio assessment.", "",
    para(first ? `Hi ${esc(first)},` : "Hi there,")
    + para("Thank you for taking the time to tell us about your project.")
    + para("We've received your assessment and will review your business needs, current technology, and objectives. We'll follow up to discuss potential approaches and determine how we can best support your goals.")
    + (responseTime ? para(esc(responseTime)) : "")
    + para(`Your reference number is <strong>${esc(row.reference)}</strong>.`)
    + para("We look forward to learning more about your business.")
    + `<p style="margin:26px 0 0;font-size:15px;line-height:1.65;color:${t.text};">James Patton<br />Founder, Loumilab<br /><a href="${SITE}" style="color:${t.text};">loumilab.com</a></p>`);
}

/** Sends whichever of the two emails has not gone out, and records the outcome on the assessment. */
async function deliver(row: Row): Promise<{ notify: string; confirm: string }> {
  const patch: Record<string, unknown> = {};
  let lastError: string | null = null;
  const outcome = { notify: row.notify_status, confirm: row.confirm_status };

  if (row.notify_status !== "sent" && row.notify_status !== "suppressed") {
    const r = await sendManagedEmail({
      to: NOTIFY_TO, replyTo: row.email, displayName: "Loumilab Studio", label: "studio-assessment-internal",
      subject: `New Studio Assessment — ${row.business || row.name}`,
      idempotencyKey: `studio-assessment-notify-${row.id}`, html: notificationHtml(row),
    });
    outcome.notify = r.ok ? "sent" : r.suppressed ? "suppressed" : "failed";
    patch.notify_status = outcome.notify; patch.notify_attempts = row.notify_attempts + 1;
    if (!r.ok && !r.suppressed) lastError = `notification: ${r.error ?? "unknown"}`;
  }
  if (row.confirm_status !== "sent" && row.confirm_status !== "suppressed") {
    const { data: settings } = await admin.from("studio_settings").select("response_time_text").maybeSingle();
    const r = await sendManagedEmail({
      to: row.email, displayName: "Loumilab", label: "studio-assessment-confirmation",
      subject: "We've received your Loumilab Studio assessment.",
      idempotencyKey: `studio-assessment-confirm-${row.id}`, html: confirmationHtml(row, settings?.response_time_text?.trim() || null),
    });
    outcome.confirm = r.ok ? "sent" : r.suppressed ? "suppressed" : "failed";
    patch.confirm_status = outcome.confirm; patch.confirm_attempts = row.confirm_attempts + 1;
    if (!r.ok && !r.suppressed) lastError = `${lastError ? `${lastError}; ` : ""}confirmation: ${r.error ?? "unknown"}`;
  }
  if (Object.keys(patch).length) {
    patch.email_last_error = lastError;
    const { error } = await admin.from("studio_assessments").update(patch).eq("id", row.id);
    if (error) console.error("Could not record email state", error.message);
  }
  return outcome;
}

const sha256 = async (text: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))).map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Please check the form and try again." }, 400);
    const input = parsed.data;

    if (input.action === "retry") {
      const denied = authenticateCronRequest(req);
      if (denied) return json({ error: "Unauthorized" }, 401);
      const { data: rows } = await admin.from("studio_assessments").select(ROW_COLUMNS)
        .or("notify_status.in.(pending,failed),confirm_status.in.(pending,failed)")
        .lt("created_at", new Date(Date.now() - 5 * 60_000).toISOString())
        .order("created_at", { ascending: true }).limit(20);
      let tried = 0;
      for (const row of (rows ?? []) as Row[]) {
        if (Math.max(row.notify_attempts, row.confirm_attempts) >= MAX_ATTEMPTS) continue;
        await deliver(row); tried++;
      }
      return json({ ok: true, tried });
    }

    if (input.action === "resend") {
      const user = await requireUser(req);
      if (!user) return json({ error: "Please sign in." }, 401);
      const { data: staff } = await admin.rpc("is_staff", { _user_id: user.id });
      if (staff !== true) return json({ error: "Not allowed." }, 403);
      const { data: row } = await admin.from("studio_assessments").select(ROW_COLUMNS).eq("id", input.assessment_id).maybeSingle();
      if (!row) return json({ error: "Assessment not found." }, 404);
      return json({ ok: true, ...(await deliver(row as Row)) });
    }

    // submit
    // Bots that fill the hidden field or finish instantly get a normal-looking answer and nothing is stored.
    if (input.company_url || input.elapsed_ms < MIN_FILL_MS) return json({ ok: true, reference: null });

    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const a = normalizeAssessment(input.assessment);
    const errors = validateAssessment(a);
    if (Object.keys(errors).length) return json({ error: "Some answers need another look.", fields: errors }, 400);

    const { data: settings } = await admin.from("studio_settings").select("response_time_text").maybeSingle();
    const responseTime = settings?.response_time_text?.trim() || null;

    // The same form sent twice (double click, retry, refresh) returns the first reference.
    const { data: same } = await admin.from("studio_assessments").select("reference").eq("submission_key", input.submission_key).maybeSingle();
    if (same) return json({ ok: true, reference: same.reference, response_time: responseTime, duplicate: true });

    const { privacy_ack: _p, marketing_consent: _m, ...content } = a;
    const contentHash = await sha256(JSON.stringify(content));
    const { data: repeat } = await admin.from("studio_assessments").select("reference")
      .eq("email", a.email).eq("content_hash", contentHash)
      .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString()).limit(1).maybeSingle();
    if (repeat) return json({ ok: true, reference: repeat.reference, response_time: responseTime, duplicate: true });

    const { data: limitedIp } = await admin.rpc("check_and_increment_rate_limit", { _key: `studio_assessment:ip:${ip}`, _max_count: 5, _window_seconds: 3600 });
    const { data: limitedEmail } = await admin.rpc("check_and_increment_rate_limit", { _key: `studio_assessment:email:${a.email}`, _max_count: 3, _window_seconds: 86400 });
    if (limitedIp === true || limitedEmail === true) return json({ error: "Too many submissions. Please try again later, or email hello@loumilab.com." }, 429);

    const given = (input.attribution ?? {}) as Record<string, unknown>;
    const attribution: Record<string, string> = {};
    for (const k of ATTRIBUTION_KEYS) { const v = clean(given[k], 120); if (v) attribution[k] = v; }
    const referrer = clean(given.referrer, 200); if (referrer) attribution.referrer = referrer;
    const service = clean(given.service_param, 30).toLowerCase();
    if (Object.prototype.hasOwnProperty.call(SERVICE_LINKS, service)) attribution.service_param = service;

    const { data: row, error } = await admin.from("studio_assessments").insert({
      reference: "pending", submission_key: input.submission_key, content_hash: contentHash, schema_version: ASSESSMENT_SCHEMA_VERSION,
      name: a.name, business: a.business || null, email: a.email, phone: a.phone || null, website: a.website || null,
      industry: a.industry || null, org_size: a.org_size || null, services: a.goals,
      answers: {
        goals_detail: a.goals_detail, discovery: a.discovery, challenges: a.challenges, challenges_other: a.challenges_other,
        success: a.success, constraints: a.constraints, notes: a.notes, industry_other: a.industry_other,
      },
      timeline: a.timeline || null, budget_range: a.budget || null, contact_method: a.contact_method,
      marketing_consent: a.marketing_consent, attribution,
    }).select(ROW_COLUMNS).single();

    if (error || !row) {
      // Two identical requests racing each other: the first one won, so answer with it.
      const { data: raced } = await admin.from("studio_assessments").select("reference").eq("submission_key", input.submission_key).maybeSingle();
      if (raced) return json({ ok: true, reference: raced.reference, response_time: responseTime, duplicate: true });
      console.error("Assessment not saved", error?.message);
      return json({ error: "We couldn't save your assessment. Please try again." }, 500);
    }

    // Saved. Email problems from here on are recorded and retried; they never lose the submission.
    try { await deliver(row as Row); } catch (e) { console.error("Assessment emails failed", e instanceof Error ? e.message : e); }
    return json({ ok: true, reference: (row as Row).reference, response_time: responseTime });
  } catch (e) {
    console.error("studio-assessment error", e instanceof Error ? e.message : e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
