# Loumilab security assessment and remediation plan

December 30, 2026. Read-only assessment: no application, data, policy, infrastructure or dependency changes; no findings fixed or ignored.

## Executive assessment

No Critical vulnerability or successful cross-business breach was demonstrated. This is not a clean bill of health: three deep-scan warnings are supported by current database controls, dependency checks report 14 advisory rows, and payment failure recovery has a confirmed code defect.

Prioritize payments/dependencies, then staff restrictions/browser protections. Sites isolation requires two-business API testing before certification.

## Method and limitations

Frameworks: OWASP Top 10 **2025**, ASVS **5.0.0**; Level 2 is a target, not certification. Sources: [Top 10](https://owasp.org/projects/top-ten), [categories](https://devguide.owasp.org/en/07-training-education/05-top-ten/), [ASVS](https://asvs.owasp.org/).

Basic scan: no findings. Deep scan: tool returned an existing current-code scan, about 21 minutes old, not a new scan. Inventoried **44 server entries**; reviewed selected handlers, live policies/functions/grants/triggers, storage, dependencies, history and published responses. All **187 public tables enable RLS**, not proof of policy correctness.

Published headers checked on `/`, `/sites`, `/spaces`, `/login`. Unsigned media/Senti Studio/IndexNow → 401; unsigned Stripe → 400; unavailable Spaces app → 404. No real payments, uploads, deployments, customer records or new accounts used. Tests located, **not run**. “Confirmed” means code/live metadata/HTTP evidence, not a destructive exploit or customer incident.

## Findings and required regression checks

### 1. Accepted estimates can be reopened and generate another invoice
**High — Confirmed authorization/business-logic defect**

Scan ID: `lov_finding_454d385db0d1f91e`.

Evidence: live owner UPDATE access plus `guard_merchant_quote_response` allow approved → sent/draft without timestamp changes. `respond_to_quote` inserts another invoice, lacks `FOR UPDATE`; invoice indexes lack quote/kind uniqueness.

Affected: `drizzle/migrations/0070_security_hardening_quotes_crm_spaces_marketing.sql`, quote/response functions, quote/invoice tables.

Impact: duplicate invoices in the owner's business, not cross-tenant access. Concurrent approval risk untested.

Remediation: terminal customer responses, explicit revisions, serialized approval and intended invoice uniqueness. Check existing duplicates before constraints.

Tests: reopening refused; repeat/parallel approval produces one intended invoice; valid revisions work; another merchant cannot read/edit.

### 2. Failed Stripe events are skipped on retry
**High — Confirmed code defect; actual missed payments unverified**

Evidence: `supabase/functions/stripe-connect-webhook/index.ts` claims events before processing. Failure leaves the claim; retry returns 200 on the unique event key, skipping processing.

Impact: payment/subscription/refund updates can remain unapplied. Order reconciliation does not cover proven recovery for every event.

Remediation: recoverable atomic event claims; distinguish success/failure; check database errors.

Tests: forced failure then successful retry, concurrent delivery, completed replay, and no duplicated emails/financial effects.

### 3. Vulnerable production dependency versions
**High — Installed versions confirmed; exploitability varies**

Lockfile scan: 50 packages checked, **6 High and 8 Moderate advisory rows**, not 14 independent exploits.

| Chain | Reported risks |
|---|---|
| `@supabase/supabase-js` → `ws` | Fragment/pong memory exhaustion; uninitialized-memory disclosure |
| `react-router-dom` → router packages | Redirect/XSS handling, route-matching denial of service, SSR deserialization |
| `recharts` → `lodash` | Template code injection; prototype pollution |
| `zod` | Memory exhaustion validating oversized collections |

Affected: package manifest/production lockfile and dependent paths. SSR/server-WebSocket reachability unverified.

Remediation: compatible upgrades and re-scan; assess Router/Zod major upgrades. Dev and Deno/URL imports need separate scans.

Tests: sign-in/redirects, routing, checkout, forms, charts, editor, realtime and malformed inputs; inventory server imports separately.

### 4. Staff can replace/delete sent-email attachment files
**Medium — Confirmed excessive write authority**

Scan ID: `lov_finding_24f1371ddeeb8a4a`.

Evidence: live storage policies permit staff UPDATE/DELETE of `admin-email` bytes. Attachment row guards do not protect bytes; `supabase/functions/admin-email-send/index.ts` sends seven-day signed links.

Impact: recipients may download changed content or dead links. Staff access is required; not anonymous access.

Remediation: immutable objects referenced by sent mail; scope draft changes and approve retention exceptions.

Tests: sent bytes cannot be overwritten/deleted; draft edits work; promised download lifetime preserved.

### 5. Staff can rewrite submitted feature-request identity/content
**Medium — Confirmed excessive write authority**

Scan ID: `lov_finding_e48cab3b062a0207`.

Evidence: staff UPDATE grant/policy checks staff status only. `feature_request_prepare` is INSERT-only; no original-content update guard in live triggers.

Affected: `drizzle/migrations/0051_custom_solutions_context.sql`, `feature_requests`, staff review flow.

Impact: altered customer attribution, problem text or creation history undermines trustworthy submissions.

Remediation: allow review-field updates only; preserve submitted identity, merchant, content and timestamps; audit review edits.

Tests: status/notes editable; attribution/content/time immutable; merchants cannot edit other submissions.

### 6. Missing browser defense-in-depth headers
**Medium — Confirmed configuration gap; exploit unverified**

Sampled published responses lack CSP, `frame-ancestors`, X-Frame-Options and Permissions-Policy. Homepage has no CSP meta tag. HTTPS redirect, HSTS, `nosniff` and Referrer-Policy are present.

Impact: less injection containment and no declared anti-framing protection on sampled pages; not proof of XSS/clickjacking.

Remediation: report-only CSP followed by enforcement; anti-framing/permissions rules compatible with Stripe, sign-in, embeds and Spaces.

Tests: actual published headers; framed authenticated screens; sign-in, checkout, video, articles and Spaces.

### 7. Multiple payable sessions may exist for an unpaid invoice
**Medium — Missing safeguard confirmed; duplicate charge unverified**

`supabase/functions/orders-invoice-checkout/index.ts` checks state then creates a new Stripe session without an idempotency key/atomic reservation. Repeated requests can pass before paid state is recorded. Completion guards do not establish prevention of a second Stripe charge.

Remediation: reserve/reuse sessions per invoice revision, expire superseded sessions and verify completion against amount/currency/account/session identity.

Tests: rapid/parallel checkout and old-session payments; one intended charge. Stripe test mode only.

## Controls and manual verification

- **Sites:** reviewed ownership policies and relationship/media-path guards support isolation. Test business A/B across reads/writes/RPCs, parent moves, exports, versions and files.
- **Auth/admin/APIs:** server token/role checks exist; public submissions, secret links and media are intentional exceptions. Disabled gateway JWT checks alone are not defects. MFA not found in searched code; verify provider settings, sessions, recovery and every privileged branch.
- **Spaces/Senti:** signed expiring Spaces tokens, access epochs, view/manage checks and sandbox without same-origin permission; secret-protected Worker deployment. Senti has hashed session tokens and researcher gating. Verify live isolation/revocation, research sharing/source permissions and expired-data deletion.
- **Storage/content:** eight private buckets; Sites raster validation/re-encoding and restrictive deletion guards; article/newsletter sanitization, allowlisted payment origins and pinned scanner requests. Verify MIME/size gaps, malware/active content, redirects/CSRF and signed-in image processing. Wildcard CORS alone is not auth bypass.
- **Secrets:** 3,839 accessible text blobs scanned; matches were test fixtures, no confirmed live leak/service-role JWT. 7,965 nontext/large objects skipped; remote history/other credential patterns unchecked.
- **Operations:** ops brief/retry/purge schedules and payment/Senti logs exist. Verify alerts/redaction/retention/incident ownership. Cloud documents daily database snapshots, roughly 14-day retention, no point-in-time recovery/storage-file coverage; actual backup timestamps/storage recovery unverified.

## Resource limits and database flags

Some handlers parse bodies before field/file limits; platform request ceilings/concurrency are unverified. Existing limit calls often check only a boolean, not database errors. Test failure behavior without load-testing production. Cloud has no standard backend rate-limiting primitive; no ad-hoc limit or finding suppression proposed without separate approval.

Linter: 231 flags—7 RLS tables without policies, 2 mutable search paths, 76 anonymous-callable privileged functions, 146 signed-in-callable privileged functions. **Not 231 confirmed vulnerabilities**: private server-only tables/public RPCs explain some. Inspected search-path functions are simple, with no demonstrated privileged resolution. Review RPC audiences/grants/internal checks before changes.

## OWASP coverage and approval-gated remediation order

Top 10 mapping: A01 access; A02 configuration; A03 dependencies; A04 tokens; A05 injection; A06 business logic; A07 auth; A08 integrity; A09 alerts; A10 failures. ASVS requirement-level completion remains unverified.

1. Payment integrity: fix 1–2, assess 7; add replay/concurrency/failure tests without live charges.
2. Supply chain: remediate reachable advisories in 3; compatibility-check upgrades and re-scan.
3. Staff authority: implement 4–5 with immutable submitted/sent records and scoped review controls.
4. Browser defenses: stage 6, verify legitimate integrations, then enforce approved rules.
5. Assurance: approved isolated merchant A/B and staff fixtures; tenant/RPC/Spaces/upload checks; manually verify MFA, request ceilings, backups/storage recovery and alert delivery.
6. Closeout: basic/deep/dependency scans and regression evidence per finding; mark only verified fixes as fixed.

Approval starts a separate implementation phase. Nothing has been changed or certified secure.
