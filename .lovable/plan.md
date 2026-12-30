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

Evidence: live `merchant_quotes` owner policy and UPDATE grant permit edits. `guard_merchant_quote_response` blocks transitions into approved/declined and timestamp changes, not approved → sent/draft with timestamps unchanged. `respond_to_quote` then inserts another invoice. Its read lacks `FOR UPDATE`; invoice indexes lack quote/kind uniqueness.

Affected: `drizzle/migrations/0070_security_hardening_quotes_crm_spaces_marketing.sql`, those database functions, `merchant_quotes`, `merchant_invoices` and customer estimate flow.

Impact: duplicate payment requests for one estimate; concerns the owner's business, not demonstrated access to another tenant. Concurrent approval is an additional untested risk.

Remediation: terminal customer responses, explicit revisions, serialized approval and intended invoice uniqueness. Check existing duplicates before constraints.

Tests: reopening refused; repeat/parallel approval produces one intended invoice; valid revisions work; another merchant cannot read/edit.

### 2. Failed Stripe events are skipped on retry
**High — Confirmed code defect; actual missed payments unverified**

Evidence: `supabase/functions/stripe-connect-webhook/index.ts` inserts an event claim before processing. Any duplicate-key error returns 200. A handler failure leaves the claimed row and returns 500; retry sees the row and skips processing. Live `stripe_event_id` is unique.

Impact: payment/subscription/refund changes can remain unapplied after transient failure. Order reconciliation exists but does not establish recovery for every event type.

Remediation: distinguish processing/succeeded/retryable-failed events; atomic claim/lease with recovery; acknowledge only safely handled duplicates; check handler database errors.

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

Affected: `package.json`, `package-lock.json`, dependent application paths. SSR/server-WebSocket advisories are not automatically reachable in browser use.

Remediation: update declaring packages and permitted transitives, verify reachability and re-scan. Router 7/Zod 4 suggestions require compatibility assessment, not blind upgrades. This scan excludes development packages and Deno/URL imports.

Tests: sign-in/redirects, routing, checkout, forms, charts, editor, realtime and malformed inputs; inventory server imports separately.

### 4. Staff can replace/delete sent-email attachment files
**Medium — Confirmed excessive write authority**

Scan ID: `lov_finding_24f1371ddeeb8a4a`.

Evidence: live `storage.objects` policies permit any staff UPDATE/DELETE of `admin-email` files without message-state restrictions. `guard_admin_email_attachment` protects rows, not stored bytes. `supabase/functions/admin-email-send/index.ts` sends seven-day signed attachment links.

Impact: recipients may download changed content or dead links. Staff access is required; not anonymous access.

Remediation: immutable objects referenced by sent mail; scope draft changes and approve retention exceptions.

Tests: sent bytes cannot be overwritten/deleted; draft edits work; promised download lifetime preserved.

### 5. Staff can rewrite submitted feature-request identity/content
**Medium — Confirmed excessive write authority**

Scan ID: `lov_finding_e48cab3b062a0207`.

Evidence: current staff UPDATE policy checks staff status only; table UPDATE is granted. `feature_request_prepare` runs before INSERT only; current trigger inventory has no update guard for original identity/content.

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

## Controls and areas requiring manual verification

| Area | Evidence / remaining checks |
|---|---|
| Sites | Reviewed customer/order/invoice/job/design/media policies bind merchant ownership; relationship/path guards exist. Test two merchants against all reads/writes/RPCs, parent moves, exports, versions and files. |
| Auth/admin | Server `getUser` verification; selected staff handlers use `getClaims` plus role checks; role writes protected by RLS. MFA enforcement not found in searched code. Provider settings, recovery/session lifetimes and revocation unverified. |
| Public APIs | Submissions, secret-link payments/documents, published media and Senti tokens are intentional sign-in exceptions. Disabled gateway JWT checks alone are not defects. Verify every authorization branch/service-role operation. |
| Spaces | Signed expiring tokens, access epochs, view/manage checks, sandbox without `allow-same-origin`; secret-protected Worker deployment and path validation. Verify live bindings, hostile-app isolation and revocation propagation. |
| Senti | Hashed random session tokens/expiration; researcher-gated Studio. Verify intended shared research access, source permissions and expired-data deletion. |
| Storage | Eight private buckets; Sites signature/size/dimension checks, raster re-encoding and restrictive deletion guards. Some buckets lack MIME/size restrictions. Verify all upload paths, malware/active-content handling; signed-in image processing untested. |
| Content/API safety | Article/newsletter sanitization, structured rich content, payment-origin allowlist and pinned scanner requests. Wildcard CORS is not by itself auth bypass. Test redirects, mutation/session behavior and CSRF. |
| Secrets/history | 3,839 accessible text blobs scanned; private-key/Stripe matches were test fixtures, no confirmed live leak/service-role JWT. 7,965 nontext/large objects skipped; other credential patterns/remote history unchecked. |
| Operations | Ops brief/retry/purge schedules and payment/Senti logs exist. Alert delivery/redaction/retention/incident ownership unverified. Cloud documents daily database snapshots, roughly 14-day retention, no point-in-time recovery or storage-file coverage. Verify actual backup timestamps/storage recovery. |

## Resource limits and database flags

Some handlers parse bodies before field/file limits; platform request ceilings/concurrency are unverified. Existing limit calls often check only a boolean, not database errors. Test failure behavior without load-testing production. Cloud has no standard backend rate-limiting primitive; no ad-hoc limit or finding suppression proposed without separate approval.

Linter: 231 flags—7 RLS tables without policies, 2 mutable search paths, 76 anonymous-callable privileged functions, 146 signed-in-callable privileged functions. **Not 231 confirmed vulnerabilities**: private server-only tables/public RPCs explain some. Inspected search-path functions are simple, with no demonstrated privileged resolution. Review RPC audiences/grants/internal checks before changes.

## OWASP coverage and approval-gated remediation order

Top 10 mapping: A01 tenant/staff access; A02 headers/storage; A03 dependencies/history; A04 tokens/encryption; A05 content/inputs; A06 approval/checkout design; A07 sessions/MFA; A08 payment/file integrity; A09 logs/alerts; A10 retry/resource failures. ASVS requirement-by-requirement completion remains unverified.

1. Payment integrity: fix 1–2, assess 7; add replay/concurrency/failure tests without live charges.
2. Supply chain: remediate reachable advisories in 3; compatibility-check upgrades and re-scan.
3. Staff authority: implement 4–5 with immutable submitted/sent records and scoped review controls.
4. Browser defenses: stage 6, verify legitimate integrations, then enforce approved rules.
5. Assurance: approved isolated merchant A/B and staff fixtures; tenant/RPC/Spaces/upload checks; manually verify MFA, request ceilings, backups/storage recovery and alert delivery.
6. Closeout: basic/deep/dependency scans and regression evidence per finding; mark only verified fixes as fixed.

Approval starts a separate implementation phase. Nothing has been changed or certified secure.
