# Sites visual editor — Phase 1
- [x] Backward-compatible draft branding and image framing, with client/server validation.
- [x] Private reusable media library, validated uploads and reference-protected deletion.
- [x] Direct element editing and Brand & Appearance on all devices.
- [x] Serialized draft saving, manual Save and published appearance rendering.
- [x] 78 editor/commerce tests; temporary-account upload, reuse, publish/restore, isolation, touch and public-render checks.
- Verification limits: public visibility was network-stubbed to avoid exposing temporary test content; no real payment was charged. Existing customer websites were not edited.

# Sites conversion work (brief of 2026-12-23)
- [x] Landing page: sample designs first, clearer copy, "Create your free website" buttons, phone sticky button, plans, questions.
- [x] Creation path: plan, billing and design kept through sign-up; no step jump on save; Sites wording; preview without sample wording.
- [x] Free trial start fixed (was refused on every first attempt); checkout return messages; upgrade prompts with real plan names and prices.
- [x] Admin: website-creation and paid-customer funnels on the Experiments page.
- [ ] Waits on the owner: shorten the ten-step setup (changes how sites are saved).
- [ ] Waits on the owner: which plan removes Loumilab branding, and staff seats (2/5 or 3/10); wording disagrees between pricing page, plan settings and Sites page.
- [ ] Waits on Stripe mode being confirmed as test: paid checkout walk-through (phone checkout, activation, failed payment, plan change).
- [ ] Later: page and product limit prompts in the editor (editor page cap is not tied to plans).

# Spaces remaining work
- [x] Remove the three deleted validation accounts' nine workspaces and seven apps; count only distinct existing, non-deleted member accounts on Legal Agreements.
- [x] Restore original history protection after the narrowly scoped test cleanup.
- [x] Four customer-count regression tests passed; signed-in Legal Agreements screen shows 2 customers, and all 19 private test artifacts were removed. Verification used a temporary admin with no Spaces membership.
- [x] Audit and incremental static lifecycle hardening; revocable previews, public configuration, documentation, routing and version comparison.
- [x] Organization hierarchy, contributor approval/offboarding and workspace Library reuse exercised in temporary accounts.
- [x] Real public hosting/update/rollback/retire/restore/private-removal and private export/recovery exercised.
- [x] Guide, demos, eight registered product events and phone checks; 350 tests passed.
- [x] A–L readiness/capacity report delivered; no new paid service, live GitHub connection or customer billing.
- [ ] Launch gate: fresh saved-code security/dependency review; normal email registration/reset; full role/storage/admin acceptance and controlled load/backup testing.
- [ ] Operational policy: Loumilab's advertised limitations/legal approval, cohort cap and incident/backup owner.
- [ ] Later product work: broader admin resource/account controls, email/category notifications, measured metering and integration/entitlement controls.
- [ ] Scale gate: hostname architecture before 100 custom domains per zone; request review before 60–70k daily account requests.
- [ ] Optional external execution, repository providers, customer domains, SSO and billing await explicit activation authorization; not required for compiled static pilot.

# The Dot. website naming
- [x] Shorten public references, invitations, navigation, search and metadata to The Dot.; keep the approved homepage logo.
- [x] Verified homepage on desktop/phone, published issue, Knowledge Center invitation, footer/search and unsubscribe page; build check passed. No real subscriptions submitted. Existing homepage/search console warnings remain outside this copy-only request.

# Sites cinematic opening refinement
- [x] Review existing wide/portrait scenes and preserve original films and experiment wiring.
- [x] Update opening copy/buttons, warm scoped composition, and inclusive industry-balanced scene sequence.
- [x] Five-size browser checks, complete six-scene playback, pause/play, keyboard focus, both destinations, reduced-motion/data-saver/still/error fallbacks; build OK and 13 experiment tests passed.

# Sites all-video opening
- [x] Five guiding frames and five 4-second 1080p clips filmed within the approved ~10 credits; no retries needed.
- [x] Desktop and tall phone/tablet versions with first-frame posters; opening rebuilt as one cross-faded loop, still slides and image zoom removed, earlier media kept in storage.
- [x] Full loop, pause/play, buttons, no overflow and reduced-motion still checked on desktop, tablet and phone; experiment tests pass.

# Sites editorial refresh
- [x] Confirm hero experiment is draft; preserve five-scene films and add the approved supporting line.
- [x] Create original editorial portraits, optimize supplied inspiration, and separate concepts from real selectable Sites samples.
- [x] Refine larger sample previews, creation demonstrations, business outcomes and closing presentation without changing prices or functionality.
- [x] Five-size full-page layouts, loaded imagery, keyboard/anchor navigation, full film loop, pause/play, design handoff, customization and plan choices checked; 43 regression tests passed and build OK.
- [x] Featured Avara preview and store handoff checked; corrected fast-scroll phone-action edge case, preserving consent, keyboard and visible-action suppression.
- Verification limits: no real account, payment or customer draft changed; saved-draft precedence confirmed in the unchanged loader rather than exercised in a customer's account.

# Sites slideshow and editorial starting designs
- [x] Confirm draft experiment and retain cinematic opening.
- [x] Build Atelier, Bloom, FORM and Gather as additive editable designs.
- [x] Replace gallery with a slideshow; connect the editorial collection to Themes and previews.
- [x] Capture real previews and verify independent photography.
- [x] Five viewport checks, four public preview handoffs, existing theme handoff, reduced-motion navigation, and 293 regression checks passed; client validation passed and existing server publication rules reviewed.
- Verification limit: no live merchant publish or signed-in customer draft was exercised; saved-draft precedence remains intact in the loader.

# Approved security remediation — December 30
- [x] Terminal estimate approvals, serialized approval and invoice uniqueness; production SQL regressions passed in isolated PostgreSQL.
- [x] Recoverable Stripe event leases, error propagation, shared checkout reservations and invoice/session/account validation; deployed and regression-tested without real charges.
- [x] Immutable sent mail/files/references and original feature-request fields; three deep findings marked fixed.
- [x] Production dependencies patched; no known vulnerabilities in 92 production dependencies. Compatible development upgrades remove critical/high findings; two moderate upstream dev-only advisories remain documented.
- [x] 514 tests, desktop/phone routes and invalid-form handling passed; two temporary businesses checked for customer/image isolation; real private image upload/cleanup passed; all private test business/customer/media records removed.
- [ ] Browser response headers: await the owner's separate Cloudflare proxy-rollout choice. Current DNS is unproxied; no DNS, SSL or rules changed.
- [x] Fresh saved-code deep scan completed in Phase II (12 findings, below).
- [ ] Manual assurance: owner confirmation of backup timestamps/storage recovery, MFA/provider settings and incident/alert ownership; full payment-mode and every tenant-resource acceptance test remains unverified.

# Security assessment Phase II — December 30
- [x] Fresh advanced scan, all 234 database flags classified, visitor/no-role sweep of 187 tables, 97 privileged functions and 44 server functions, two-business isolation across 27 record types and file storage, staff-role check, server dependency audit, resource and rate-limit review; reports saved in Files. No fixes applied; test records removed.
- [x] S1 document share path binding (Critical) fixed at the owner's request; rule, share function and 3 checks in place.
- [x] Eleven selected scan warnings (opt-out reset, staff-trust items, setup email escaping, stale receipt link) fixed at the owner's request; 8 checks in src/test/staffTrustRules.test.ts.
- [x] Five further selected warnings (legal terms visible before effective date, journal authorship and history, setup note times, The Dot. publication dates) fixed at the owner's request; 5 checks in src/test/recordDateRules.test.ts. Look similar but left untouched: Knowledge Center article and Senti update publication dates, customer note times, Senti relation history.
- [ ] Waits on owner approval: P2-2 server library pinning/upgrade, P2-3 to P2-6 limits and upload sizes, P2-1 remaining staff least-privilege (other staff-editable settings, per-business fee discounts, authorship fields on other staff records), low items and optional permission tidy-ups.
- [ ] Waits on owner: payment verification route (isolated test key set, owner-run sandbox walk-through, or supervised live payment); Stripe is live-only today.
- [ ] Waits on owner: MFA, backup timestamp, stored-file copies, recovery test, alert ownership and retention periods (assessment section 7).
- [ ] Waits on owner: Cloudflare proxy plan stages (hosting currently kept unchanged by owner decision).

# The Dot. artistic editorial refinement
- [x] Confirm still photography, inspiration-only references and reflection/reveal.
- [x] Create three original photographs and validated issue presentation storage.
- [x] Magazine homepage and scoped identity.
- [x] Issue presentations, editor controls and reusable templates.
- [x] 552 regression checks, database validation/privacy checks, four screen sizes, keyboard reflection, real latest-issue navigation and all 12 layout/theme renderings.
- Verification limit: signed-in editor save/reload and template actions remain unexercised in the browser; the owner has no matching app account available to the sandbox. Presentation/template serialization is regression-tested. No real subscription, published issue or email send was changed.

# The Dot. editorial typography readability
- [x] Bodoni Moda 500 with optical sizing, moderated tracking, more open line heights and a 15–20% smaller phone opening headline.
- [x] Clear sans-serif body/control text, improved article spacing, theme contrast and a restrained photo-overlap text treatment.
- [x] 552 regression checks, five viewport widths, reflection/subscription controls, a published issue and all four theme contrast checks passed.
- Verification limit: no signed-in editor save, real subscription or email send was exercised; layouts, photography, palette, logos and publishing behavior were preserved.

# The Dot. richer contrast and clearer typography
- [x] Replace delicate display type with Libre Baskerville and retune headline/archive wrapping.
- [x] Add scoped pearl, blush and sage surfaces, retaining forest/burgundy and the approved imagery.
- [x] Four-size font-loaded homepage/archive/article checks, all four issue theme contrast checks, reflection reveal and subscription validation passed; 555 regression checks passed.
- Verification limit: no real subscription, signed-in editor save or email send was performed; no published issue data changed.

# Homepage refreshed website slideshow
- [x] Replace older examples with Avara, Atelier, Bloom, FORM and Gather from the shared Sites catalog.
- [x] All five images, captions, clean frames and existing links checked at 393/768/1280px; arrows, keyboard, swipe, pause/play, automatic advance and reduced motion passed. Shared design tests: 11 passed; build clean.

# The Dot. subject-choice readability
- [x] Explicit paired colors, larger semibold labels, 44px tap areas, wrapping, checkmarks and keyboard focus in the shared signup.
- [x] Four viewport widths (320/393/778/1280px), dark and light signup surfaces, all five topics, selection/deselection saves, keyboard focus, 44px targets and text contrast passed with mocked subscription/preferences. No real subscription or email sent; 25 relevant regression checks passed and build clean.

# Sites website example fitting
- [x] Measure all ten images and replace forced cropping with proportional, complete previews and image-fitted borders in Sites and Themes.
- [x] All ten slideshow and four Themes images retain their proportions at 320/393/768/1280px; image borders fit, links/arrows/swipe pass. All ten full previews have no page overflow at 393/1280px, and Use this design reaches the correct setup. Eleven regression checks, including automatic rotation and pause, pass; build clean.
