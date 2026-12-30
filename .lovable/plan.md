# Loumilab security assessment and remediation plan

December 30, 2026. Read-only assessment: no application, data, policy, infrastructure or dependency changes; no findings fixed or ignored.

## Executive assessment

No Critical vulnerability or successful cross-business breach was demonstrated. This is not a clean bill of health: three deep-scan warnings are supported by current database controls, dependency checks report 14 advisory rows, and payment failure recovery has a confirmed code defect.

Prioritize payment integrity and vulnerable dependencies, then staff write restrictions and browser protections. Sites isolation is supported by reviewed policies but cannot be certified without testing two separate business accounts directly against the APIs.

## Method and limitations

Frameworks: OWASP Top 10 **2025** and ASVS **5.0.0**; Level 2 is a target for business features, not a certification. Sources: [Top 10](https://owasp.org/projects/top-ten), [categories](https://devguide.owasp.org/en/07-training-education/05-top-ten/), [ASVS](https://asvs.owasp.org/).

Basic scan completed with no findings. The deep-scan tool reported an already completed scan for current code, about 21 minutes old when requested; its three warnings were reviewed, not a new scan. Inventoried **44 server entry points** and examined authentication patterns, selected sensitive handlers, live policies/functions/grants/triggers, storage, dependencies, accessible history and published responses. All **187 public tables have RLS enabled**; this is not proof every policy is correct.

Published checks covered `/`, `/sites`, `/spaces`, `/login` and HTTP redirection. Unsigned image-library, Senti Studio and IndexNow requests returned 401; Stripe without a signature returned 400; an unavailable Spaces app returned 404 without private data.

No customer records, secret values, real payments, uploads, deployments or destructive exploits were used. No new test accounts. Existing tests were located but **not run**. “Confirmed” means code, live metadata or HTTP evidence—not a demonstrated customer incident.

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

## Controls present and manual verification requirements

- **Sites isolation:** reviewed customer/order/invoice/job/design/media policies bind access to merchant ownership. Quote/job guards validate tenant relationships; media validates owned prefixes and published references. Test business A/B reads, writes, RPCs, parent moves, exports, pagination, saved versions and files. No blanket tenant-safety guarantee.
- **Auth/admin:** shared server auth verifies tokens with `getUser`; selected staff handlers use `getClaims` plus role checks. Role writes are protected by RLS, not menus alone. No MFA/assurance enforcement found in searched app code; provider MFA settings, session lifetimes, recovery and revocation are unverified.
- **Server APIs:** public submissions, secret-link payments/documents, published media and Senti tokens are intentional sign-in exceptions. Disabled gateway JWT checks are not inherently vulnerabilities. Verify every branch's independent authorization and privileged service-role operations.
- **Spaces:** expiring signed tokens, access epochs, view/manage checks and sandboxed `srcDoc` without `allow-same-origin`. Worker deployment uses a secret and validates paths. Actual bindings, revocation propagation and hostile-app isolation require controlled checks.
- **Senti:** hashed random public-session tokens with expiration; researcher gate on Studio. Staff/researcher access is deliberately broader than anonymous access. Confirm research sharing, source permissions and expired-data deletion.
- **Uploads/storage:** all eight inspected buckets are private. Sites validates signatures, size/dimensions and re-encodes rasters; reference deletion guards are restrictive policies. Some buckets lack MIME restrictions; KC/custom-project buckets lack bucket size limits. Verify every upload path, active-content delivery/malware handling. Signed-in image processing remains untested.
- **XSS/injection/redirects/CSRF:** article/newsletter sanitization, structured rich content, payment-origin allowlist and pinned scanner requests are present. Wildcard CORS exists but is not authentication bypass by itself. Verify all user links, cookie/session behavior and mutation paths.
- **Secrets/history:** separate configured secrets. Pattern scan of 3,839 accessible text blobs found private-key/Stripe matches in security-test fixtures, not confirmed live credentials; no service-role JWT match. 7,965 nontext/large objects skipped. Remote/inaccessible history and other credential types remain unchecked.
- **Operations/recovery:** ops brief and retry/purge schedules exist; payment/Senti logging exists. Alert delivery, redaction/retention and incident ownership are unverified. Cloud documents daily database snapshots, roughly 14-day retention, no point-in-time recovery and no storage-file coverage. Actual backup timestamps and storage recovery need manual evidence.

## Resource limits and database flags

Some handlers parse JSON/form data before field/file limits. Platform request ceilings/concurrency are unverified. Existing application limit calls often inspect a boolean without checking database errors; failure behavior needs controlled testing. Lovable Cloud has no standard backend rate-limiting primitive: a platform/resource limitation, not proven authorization bypass. No ad-hoc throttling or finding suppression is proposed; such tradeoffs need separate approval.

The linter reports 231 security/config flags: 7 RLS tables without policies, 2 mutable search paths, 76 anonymous-callable privileged functions and 146 signed-in-callable privileged functions. These are **not 231 confirmed vulnerabilities**. Private server-only tables/public RPCs explain some. The two search-path functions inspected perform simple operations without demonstrated privileged resolution. Classify RPC audiences/grants/internal checks before changing access.

## OWASP coverage and approval-gated remediation order

Top 10 mapping: A01 tenant/staff access; A02 headers/storage; A03 dependencies/history; A04 tokens/encryption; A05 content/inputs; A06 approval/checkout design; A07 sessions/MFA; A08 payment/file integrity; A09 logs/alerts; A10 retry/resource failures. ASVS requirement-by-requirement completion remains unverified.

1. Payment integrity: fix 1–2, assess 7; add replay/concurrency/failure tests without live charges.
2. Supply chain: remediate reachable advisories in 3; compatibility-check upgrades and re-scan.
3. Staff authority: implement 4–5 with immutable submitted/sent records and scoped review controls.
4. Browser defenses: stage 6, verify legitimate integrations, then enforce approved rules.
5. Assurance: approved isolated merchant A/B and staff fixtures; tenant/RPC/Spaces/upload checks; manually verify MFA, request ceilings, backups/storage recovery and alert delivery.
6. Closeout: basic/deep/dependency scans and regression evidence per finding; mark only verified fixes as fixed.

Approval starts a separate implementation phase. Nothing has been changed or certified secure.
