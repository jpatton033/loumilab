# Loumilab security assessment and remediation plan

Assessment date: December 30, 2026. Read-only assessment; no application, policy, infrastructure, dependency or customer-data changes were made. No findings were fixed or ignored.

## Executive assessment

No Critical vulnerability or successful cross-business data breach was demonstrated. This is not a clean bill of health: three deep-scan warnings are supported by current database controls, the dependency scan reports 14 advisory rows, and payment failure recovery has a confirmed logic defect.

Prioritize payment integrity and vulnerable dependencies, then staff write restrictions and browser protections. Sites isolation is supported by the policies reviewed, but cannot be certified without testing two separate business accounts directly against the APIs.

## Method, evidence and limitations

- Frameworks: OWASP Top 10 **2025** and ASVS **5.0.0**, using ASVS Level 2 as a target for authenticated business features, not a certification. Sources: [OWASP Top 10](https://owasp.org/projects/top-ten), [category list](https://devguide.owasp.org/en/07-training-education/05-top-ten/), [ASVS](https://asvs.owasp.org/).
- Basic security scan completed with no findings. The deep-scan tool reported an already completed scan for the current code, approximately 21 minutes old when requested; its three warnings were reviewed rather than claiming a new scan ran.
- Inventoried 44 server entry points and reviewed authentication patterns, selected sensitive handlers, database policies/functions/grants/triggers, storage settings, dependency results, accessible repository history and published HTTP responses.
- Live database metadata confirms all **187 public tables have row-level security enabled**. This proves configuration, not correct authorization for every operation.
- Published checks covered `/`, `/sites`, `/spaces`, `/login` and HTTP-to-HTTPS redirection. Unsigned requests to the image library, Senti Studio and IndexNow returned 401; Stripe without a signature returned 400. An unavailable Spaces app returned 404 without private data.
- No customer records, secret values, real payments, uploads, deployments or destructive operations were used. No new test accounts were created. Existing tests were located but **not run** during this assessment.
- Confirmed below means verified in code, current database metadata, or an HTTP response. It does not mean a destructive exploit was executed or an actual customer incident occurred.

## Findings

### 1. Accepted estimates can be reopened and generate another invoice
**High · Confirmed authorization/business-logic defect**

Deep-scan ID: `lov_finding_454d385db0d1f91e`.

Evidence: the current `merchant_quotes` owner policy and UPDATE grant permit owner edits. `guard_merchant_quote_response` blocks changing into approved/declined and altering response timestamps, but not moving an approved estimate back to sent/draft while leaving those timestamps unchanged. Current `respond_to_quote` accepts sent/draft and inserts another invoice. It reads without `FOR UPDATE`; invoice indexes have no unique quote/kind constraint.

Affected: `drizzle/migrations/0070_security_hardening_quotes_crm_spaces_marketing.sql`, database functions above, `merchant_quotes`, `merchant_invoices` and the customer estimate flow.

Impact: repeated approvals and duplicate payment requests for one estimate. This concerns a merchant's own estimates, not demonstrated access to another business. Concurrent approval is an additional risk, not separately reproduced.

Remediation: make completed responses terminal; use explicit estimate revisions for changes; serialize approval and enforce the intended invoice uniqueness rule. Review existing duplicates before introducing constraints.

Regression: reopening refused; repeat and concurrent approval return the existing result or reject safely; one expected invoice; legitimate revisions still work; another merchant cannot read or edit the estimate.

### 2. Failed Stripe events are treated as completed duplicates on retry
**High · Confirmed code defect; production impact unverified**

Evidence: `supabase/functions/stripe-connect-webhook/index.ts` inserts an event claim before processing. Any duplicate-key error returns 200 immediately. If a handler subsequently throws, the row remains with an error and the first request returns 500; the retry encounters the existing row and skips processing. The live database has a unique `stripe_event_id` index.

Impact: payment, subscription or refund changes can remain unapplied after a transient failure. No specific missed payment was established. Order reconciliation exists, but does not prove recovery for all event types.

Remediation: distinguish processing, succeeded and retryable-failed events; use an atomic claim/lease with recovery; acknowledge duplicates only when safely handled. Check database-operation errors in handlers rather than silently treating failed writes as success.

Regression: forced failure then retry succeeds; concurrent deliveries process safely; completed replay has no effects; retries do not duplicate emails, invoices, refunds or subscription changes.

### 3. Production dependency advisories
**High · Confirmed vulnerable versions; exploitability varies**

The production-lockfile scan checked 50 packages and returned **6 High and 8 Moderate advisory rows**, not 14 independent application exploits:

| Dependency chain | Reported risks |
|---|---|
| `@supabase/supabase-js` → `ws` | Fragment/pong memory exhaustion; uninitialized memory disclosure |
| `react-router-dom` → router packages | Redirect/XSS handling, route-matching denial of service, SSR error-deserialization advisory |
| `recharts` → `lodash` | Template code injection and prototype pollution |
| `zod` | Memory exhaustion on oversized constrained collections |

Affected: `package.json`, `package-lock.json`, and paths using those dependencies. Presence is confirmed; advisory-specific reachability is not. In particular, SSR and server-WebSocket advisories must not automatically be attributed to browser-only use.

Remediation: update declaring packages and permitted transitive versions, re-scan, and assess advisories that require major changes. Do not blindly apply the scan's Router 7 or Zod 4 suggestions to a Router 6/Zod 3 app. The production scan does not cover all development dependencies or Deno/URL imports.

Regression: sign-in/redirects, routes, checkout, forms, charts, editor, realtime and malformed collection inputs; scan both frontend and server dependency inventories.

### 4. Staff can replace or delete files attached to sent emails
**Medium · Confirmed excessive write authority**

Deep-scan ID: `lov_finding_24f1371ddeeb8a4a`.

Evidence: live `storage.objects` policies allow any staff member UPDATE/DELETE of `admin-email` files without message-state restrictions. `guard_admin_email_attachment` protects attachment rows, not stored bytes. `supabase/functions/admin-email-send/index.ts` sends seven-day signed attachment links.

Impact: a recipient may download different content, or a dead link, after sending. Requires staff access; not anonymous access.

Remediation: make objects referenced by sent messages immutable; scope draft changes and preserve sent-file integrity under an approved retention policy.

Regression: sent bytes cannot be overwritten/deleted by staff; draft editing works; recipient downloads remain valid for their stated lifetime.

### 5. Staff can rewrite the identity and content of feature requests
**Medium · Confirmed excessive write authority**

Deep-scan ID: `lov_finding_e48cab3b062a0207`.

Evidence: live staff UPDATE policy checks staff status only; table UPDATE is granted. `feature_request_prepare` runs before INSERT, not UPDATE. No update guard for submitted identity/content appears in the current trigger inventory.

Affected: `drizzle/migrations/0051_custom_solutions_context.sql`, `feature_requests`, its staff administration flow.

Impact: staff can change attribution, original problem text or creation history, undermining trustworthy customer submissions.

Remediation: allow staff updates only to review fields; preserve original identity, merchant, content and timestamps; audit review changes.

Regression: review status/notes editable; attribution/content/time immutable; merchants cannot update other submissions.

### 6. Missing browser defense-in-depth headers
**Medium · Confirmed configuration gap; attack unverified**

Published responses sampled lack CSP, CSP `frame-ancestors`, X-Frame-Options and Permissions-Policy. Homepage HTML has no CSP meta tag. HTTPS redirect, HSTS, `nosniff` and Referrer-Policy are present.

Impact: less containment if content injection occurs; no declared anti-framing protection on sampled pages. This is not proof of an XSS or clickjacking exploit.

Remediation: introduce report-only CSP, inventory legitimate media/Stripe/sign-in/analytics sources, then enforce; define anti-framing and permissions policies without breaking required embeds or Spaces execution.

Regression: direct and framed authenticated screens, payments, sign-in, video, article embeds and Spaces; verify actual published response headers.

### 7. Multiple checkout sessions can be created for one unpaid invoice
**Medium · Confirmed missing safeguard; duplicate charge unverified**

`supabase/functions/orders-invoice-checkout/index.ts` checks invoice state, then creates a new Stripe session without an idempotency key or atomic session reservation. Repeated requests can pass before the invoice becomes paid.

Impact: potentially multiple payable sessions for the same debt. Completion guards prevent some duplicate record effects but do not prove a second Stripe payment is prevented.

Remediation: reserve/reuse a session per invoice revision and expire superseded sessions; confirm amount, currency, merchant account and payment/session identity during completion.

Regression: rapid repeated requests, parallel requests and old-session payments; one intended charge and consistent records. Use Stripe test mode only.

## Controls verified and areas not yet certified

| Area | Evidence and remaining verification |
|---|---|
| Sites tenant isolation | Reviewed customer/order/invoice/job/design/media policies bind access to merchant ownership; quote/job guards reject cross-business relationships; media uses owned path prefixes and published-reference checks. Test every read/write/RPC/file operation using business A and B, including parent reassignment, pagination, exports and saved versions. |
| Administration/authentication | Shared server auth verifies tokens through `getUser`; selected staff functions use `getClaims` plus role checks. Role-table writes are subject to RLS, not merely client menus. No MFA/assurance-level enforcement was found in searched app code; provider MFA settings, session lifetimes and recovery configuration remain unverified. |
| Public server functions | Public submissions, secret-link payments/documents, published media and Senti tokens are intentional exceptions to account sign-in. Disabled gateway JWT checks are not inherently vulnerabilities. Verify every branch's independent authorization and all privileged service-role operations. |
| Spaces | Signed expiring serve tokens, access epochs, view/manage checks and sandboxed `srcDoc` without `allow-same-origin`; Worker deployment requires a secret and validates paths. Actual Worker bindings, removal/revocation propagation and hostile-app isolation need controlled verification. |
| Senti | Public sessions use hashed random tokens and expiration; research API requires researcher access. Staff/researcher access is intentionally broader than anonymous access. Verify the intended research-sharing model, source permissions and expired-data deletion. |
| Storage/uploads | All eight inspected buckets are private. Sites checks ownership, dimensions, file size, raster signatures and re-encodes uploads; destructive reference guards are restrictive policies. Some buckets have no MIME restrictions; `kc-media` and custom-project files have no bucket size limit. Verify each authorized upload path, active content delivery and malware handling. Actual signed-in image processing was not exercised. |
| XSS/injection/redirects/CSRF | Article and newsletter rendering uses sanitization; rich content is structured; payment return origins are allowlisted; scanner requests pin checked addresses. Wildcard CORS is present but is not authentication bypass by itself. Verify cookie/session behavior, all user-controlled links and mutation paths. |
| Credentials/history | Secret names are configured separately from code. A pattern scan of 3,839 accessible text blobs found private-key/Stripe-pattern matches in security-test fixtures, not confirmed live credentials; no service-role JWT match. 7,965 nontext/large objects were skipped. This is not a complete secret or remote-history audit. |
| Logging/recovery/retention | Ops brief and retry/purge schedules exist; payment and Senti logging exists. Alert delivery, log redaction/retention, incident ownership and recovery exercises were not verified. Cloud documents daily database snapshots, roughly 14-day retention, no point-in-time recovery, and no storage-file coverage. Actual backup inventory remains unverified. |

## Resource consumption and database linter

Several handlers parse JSON/form data before applying field/file limits. Platform request ceilings and concurrency controls were not verified. Existing application limits often inspect only a returned boolean and not a database error, so failure behavior deserves controlled testing.

Lovable Cloud has no standard backend rate-limiting primitive. Treat this as a platform/resource-control limitation, not a confirmed authorization bypass. No ad-hoc throttling change or finding suppression is proposed here; any such tradeoff needs separate approval.

The database linter reports 231 security/configuration flags: seven RLS-enabled tables without policies, two mutable search paths, 76 anonymous-callable privileged functions and 146 signed-in-callable privileged functions. These are **not 231 confirmed vulnerabilities**. Private server-only tables and intentionally public RPCs explain some flags. The two search-path functions inspected perform simple operations without demonstrated privileged object resolution. Classify each RPC by intended audience, grants and internal checks before changing access.

## OWASP/ASVS coverage and approval-gated work order

Top 10 coverage: A01 access control → tenant/staff policies; A02 configuration → headers/storage; A03 supply chain → dependency/history review; A04 cryptography → tokens/encryption; A05 injection → sanitized content/inputs; A06 design → approval/checkout rules; A07 authentication → sessions/MFA; A08 integrity → payment/file immutability; A09 logging → alerts/retention; A10 exceptions → webhook retries/resource failures. ASVS requirement-level completion remains a manual verification task.

1. **Payment integrity:** fix findings 1–2, assess 7, add failure/replay/concurrency tests. No real charges or production estimates for testing.
2. **Supply chain:** remediate reachable advisories in 3; compatibility-test upgrades and re-scan. Keep unresolved advisory risks explicit.
3. **Staff authority:** implement 4–5 with immutable submitted/sent records and scoped review controls.
4. **Browser protection:** stage and verify 6, then enforce the approved policies.
5. **Assurance:** create approved isolated merchant A/B and staff-role test fixtures; test all tenant boundaries, privileged RPCs, Spaces revocation and uploads. Check MFA settings, request ceilings, backup timestamps/storage recovery, restore procedures and alert delivery manually.
6. **Closeout:** repeat basic/deep/dependency scans, record evidence and regression results per finding, and mark only actually verified fixes as fixed.

Approval authorizes a separate implementation phase. This assessment has not changed the application or certified it as secure.