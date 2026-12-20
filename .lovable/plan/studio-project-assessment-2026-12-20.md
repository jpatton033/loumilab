# Studio Project Assessment

A guided questionnaire at `/studio/assessment` that turns a visitor's project into a structured lead, emails both sides, and gives the admin a place to manage every assessment. No account, payment or third-party service needed.

## What visitors get

**Entry points**
- New page `/studio/assessment`, open to everyone and shareable.
- "Start a Project Assessment" (primary) and "Tell us about your project" (secondary) placed on the Solutions page (`/services`) and the Technology Studio service pages (Website Development, Custom Software, AI & Automation, Workflow Optimization, Cybersecurity). Understated, in the existing button styles.
- A link in the Solutions menu and the footer.
- The current `/custom` request form and its admin inbox stay as they are.

**Look and feel**
- Existing black foundation, ivory text, gray supporting text, Satoshi headlines, no imagery, no italics, calm transitions that respect reduced motion.
- One question group per screen, thin progress line with "Step 2 of 6", Back and Continue, large selection cards, full keyboard support and screen-reader labels.
- Answers are kept in the browser tab while the visitor moves back and forth, and cleared after submission.

**Flow**
1. Intro: "Let's understand what you're building." with the supplied copy, the three reassurances and Get Started.
2. About you: name (required), business, email (required, any domain), phone, website, industry (with Other), organization size.
3. How can we help: the 13 goals as multi-select cards, with an "explain" box where it helps (Other, not sure).
4. Your current environment: questions chosen from the goals picked. Overlapping questions are merged, at most five are shown, each can be skipped or answered "I'm not sure". Includes the optional "current processes" choices for integration, modernization and automation.
5. Challenges and objectives: 11 challenge cards, "What would a successful solution look like?", and requirements or limitations, with a note not to share passwords or confidential records.
6. Timeline and investment: start timing, optional budget range with the supplied explanation. Budget never blocks or filters anyone.
7. Final details and review: anything else, preferred contact (phone becomes required only if Phone is chosen), a review of all answers with Edit links, required privacy acknowledgment linking to the Privacy Policy, separate optional marketing consent, Submit Assessment.
8. Confirmation: "Thank you for sharing your project.", the reference number (for example STU-2026-0001), Return to Loumilab and Explore Studio (to `/services`). No response time is shown unless an admin sets one.

**Service links**
`?service=integration|automation|ai|software|workflow|website|consulting` preselects the matching goal; the visitor can change it. Nothing personal ever goes in the address.

## Emails

- To jpatton@loumilab.com: "New Studio Assessment — [Business or Contact Name]" with reference, contact and business details, services, current systems, challenges, objectives, timeline, budget, contact preference, date, and a link to the assessment in the admin (sign-in required).
- To the visitor: "We've received your Loumilab Studio assessment." with the supplied wording, signed James Patton, in the existing branded email layout.
- The assessment is saved first; emails are sent afterwards. Each send is recorded on the assessment (sent, failed, attempts). Failed sends are retried automatically, and the admin shows the delivery state with a "Resend" button. A failed email never loses a submission.

## Admin: Studio → Project Assessments

A new "Studio" group in the existing admin sidebar, using the existing admin sign-in.

- Summary tiles from real data: total, new, pending follow-ups, scheduled consultations, proposals sent, converted, conversion rate.
- List with search (name, business, email, reference), filters (service, budget, timeline, status), sort by date, archived view.
- Detail view: every answer grouped by step, status (New, Under Review, Contacted, Consultation Scheduled, Proposal Pending, Proposal Sent, Negotiating, Converted, On Hold, Closed / Lost), private notes, assigned team member (chosen from existing admin staff), follow-up date, estimated and final project value (kept apart from the visitor's budget range), email delivery state, activity history.
- Export all or filtered assessments as CSV; download one assessment as a formatted PDF.
- Archive, and delete with confirmation (delete limited to super admins, like Custom Projects).
- "Copy Assessment Link": pick a service, copy the matching address.
- Optional setting: response-time sentence shown on the confirmation screen and email (blank by default).

## Analytics

Through the existing consent-gated tracking only: `studio_assessment_viewed`, `_started`, `_step_completed` (step number), `_submitted`, `_abandoned` (left after starting without submitting), `_converted` (when an admin marks Converted). Only step numbers, selected service keys and timeline/budget buckets are sent, never names, contact details or written answers. Referrer and UTM source, medium, campaign, term and content are stored on the assessment itself for the admin.

## Build order

1. Database: assessments table, reference numbering, access rules, activity history.
2. Shared question definitions and the submission endpoint with emails.
3. Public assessment page and confirmation.
4. CTAs, menu links, SEO entry.
5. Admin section, CSV and PDF.
6. Analytics events.
7. Tests and full browser checks on desktop and phone.

## Technical details

**Database (one additive migration)**
- `studio_assessments`: id, `reference` (unique), `submission_key` (unique, client-generated UUID for duplicate prevention), contact columns (name, business, email, phone, website, industry, org_size), `services text[]`, `answers jsonb` (discovery, challenges, objectives, constraints, notes, keyed by stable question ids), timeline, budget_range, contact_method, privacy_ack_at, marketing_consent, attribution (referrer, utm_*, service_param), `status` (enum of the ten statuses), internal_notes, assigned_to, follow_up_at, estimated_value_cents, final_value_cents, archived_at, email state (`notify_status`, `confirm_status`, attempts, last error), `schema_version`, timestamps.
- `studio_assessment_events`: append-only history (actor, action, old/new) written by trigger on admin changes, plus entries in the existing `audit_logs` for deletes.
- `studio_assessment_counters` (year, last number) used inside a security-definer function to issue `STU-YYYY-NNNN` atomically. The reference is only a label; nothing can be looked up by it publicly.
- `studio_settings` single row for the optional response-time text.
- RLS: no anon or public policies at all (no insert, no select). Staff (`is_staff`) select/update; super admins delete. Inserts happen only through the endpoint with the service role.
- Indexes on created_at, status, follow_up_at, lower(email).

**Shared rules** `supabase/functions/_shared/studioAssessment.ts` (import-free, used by page, endpoint and tests): option lists, service-key mapping, `discoveryQuestions(selectedGoals)` (merge, dedupe, cap at five), `validateAssessment()` (lengths, required fields, phone-if-phone, email format, option allowlists, strips control characters).

**Endpoint** new public function `studio-assessment` (`verify_jwt = false`):
- `submit`: IP rate limit via `check_and_increment_rate_limit`, honeypot field and minimum fill time, server validation, duplicate guard (same `submission_key` returns the existing reference; same email with identical content inside 10 minutes is treated as a repeat), insert, then both emails through `sendManagedEmail` with idempotency keys per assessment; all values escaped.
- `resend` (staff only) and a retry pass for rows whose email state is failed, run by an hourly database job (24 runs/day; it only does work when something failed).
- Admin link in the email points to `/admin/studio/assessments?id=…`, which requires staff sign-in.

**Frontend**
- `src/pages/studio/Assessment.tsx` with step components under `src/components/studio/assessment/`, opening with the shared PageHero; `src/lib/studio/assessment.ts` for state, session persistence and attribution capture.
- Route `/studio/assessment` in `App.tsx`; entry in `seoRoutes.ts`; links in `navigation.ts`; CTA component reused on `/services` and `ServiceDetail` (via `src/data/services.ts`).
- Admin: `src/pages/admin/StudioAssessments.tsx`, route `/admin/studio/assessments`, registered in `adminNav.ts` under a new Studio group; staff list for assignment from the existing staff-gated directory RPC.
- CSV built in the browser; PDF with jsPDF (free, client-side, added as a dependency).
- `trackStudio()` added to `src/lib/tracking`, with an allowlist of safe parameters.

**Future-ready, not activated**: versioned `answers` JSON, stable question ids, value fields, assignee and event history leave room for summaries, proposals, scheduling, agreements and invoicing without restructuring. No AI, scheduling or paid service is switched on.

**Tests**
- Unit: question selection for every goal and for combinations (cap of five, no duplicates), validation rules, reference format, service-link mapping, analytics parameter allowlist, CSV output.
- Live checks: submit, duplicate, rate limit, honeypot, anonymous read refused, non-staff read refused, both emails in the send log.
- Browser at desktop and 390px: each path, back navigation keeping answers, phone-required rule, review and edit, confirmation, service links, keyboard-only run, admin list, status change, notes, CSV and PDF, and a pass over existing pages.

## Not included

File uploads, AI summaries, scheduling, proposals, client portal, CRM sync, payments. Changes to the existing `/custom` form or its inbox.

## Assumption to confirm

There is no page called "Studio" today; the Technology Studio lives under Solutions (`/services`). The plan treats `/services` and its Technology Studio service pages as "the Studio page", and "Explore Studio" goes to `/services`.
