# Spaces — Infrastructure Optimization and Public Beta Readiness

Goal: finish everything Spaces can do on today's services, test it for real, and end with an honest public beta readiness report. No paid services are turned on, no billing, no live GitHub connection. Work is incremental; nothing that works today is rebuilt.

## What already exists (confirmed in the code)
- Upload, check and host compiled apps; versions, rollback, export, sharing links.
- Public apps on their own address through the Cloudflare hosting worker; non-public apps open only through short-lived signed links inside a sandboxed frame.
- Package security check, deploy history, usage (last 30 days), retire/restore, ownership transfer.
- Personal / team / organization workspaces, four roles, optional deploy approval, append-only activity history.
- Source ZIP inspection and build plans; builds stop at "Waiting for build service"; GitHub import ready but not configured.
- Database records already exist for favorites, custom domains and official Loumilab designations, but are only partly used.

## Stage A — Audit (first, no changes)
Review every item in section 4 of the brief and classify it (operational and tested, needs testing, partial, prepared, depends on outside service, missing, redundant). Results go into a tracker in the roadmap and drive the stages below; anything found broken is fixed before new work.

## Stage B — Application management
- One app page with clear sections: Overview (name, description, icon, owner, source), Versions, Deploys, Builds, Configuration, Sharing & access, Docs, Domains, Usage, Security, Activity, Lifecycle. Advanced items tucked behind "Advanced".
- Version notes, author and "compare with previous" (files added/changed/removed, size, package changes).
- Builds that wait on the build service expire after a set time with a plain explanation and a link to the compiled-upload guide — never stuck forever, never faked.
- Lifecycle states shown and enforced: Draft, Pending approval, Published, Failed, Suspended, Archived, Retired. A failed upload never touches the live version.
- Private previews: each version gets a review link that uses the same signed, expiring access as private apps (not a public address). Promote to production from there.
- Configuration: public settings per app and per environment (production/preview), with descriptions, validation and change history, delivered to the app at runtime. Private secrets are not accepted: static apps cannot keep them safe without a server, and the page says so.
- Routing in spaces.json: single-page app fallback, redirects, rewrites, custom 404, safe headers and cache rules — limited to the app's own files.
- Spec gains documentation, permissions and resource fields; unused future fields are marked "reserved".

## Stage C — Product ecosystem
- Sharing levels: Private, Selected people, Workspace, Organization, Public — enforced on the server for every file and preview, with revoke and access history.
- Spaces Library: Personal (mine, favorites), Workspace, Organization and Public tiers; search, categories, tags, descriptions, icons, docs, publisher, version; publish to / remove from Library; report an app; "Use as template" only when the publisher allows copying (no secrets or data copied).
- Official Loumilab apps: a small set of working static demos (pricing calculator, expense calculator, project planner, workflow checklist), each stating that data stays in the visitor's browser.
- Organizations: profile and settings, several workspaces, invitations, org-wide app list, cross-workspace discovery, org dashboard with real numbers only (workspaces, apps, owners, members, pending approvals, recent publishes, activity).
- Offboarding: remove a member, keep organization apps and history, list apps needing a new owner, reassign them. Personal apps are never moved automatically.
- Governance levels 1–3 per app, plus org policies: approval rules, who may publish publicly, who may create workspaces, resource limits, who may retire apps. Labeled as guidance, not a security assessment.

## Stage D — Platform operations
- Loumilab admin console for Spaces (separate from customer org admin): users, orgs, workspaces, apps, storage, failed deploys, abuse reports, suspend/restore apps, restrict accounts, platform limits, feature switches, integration status, estimated costs. Every action audited; no browsing of private app contents.
- Notification center in the dashboard (deploys, approvals, invites, transfers, access changes, suspension, limit warnings) with preferences; important ones also by email through the existing email setup.
- Audit log filtering and CSV export for authorized roles.
- Metering: storage per app/workspace, deploy counts, failures; usage clearly labeled as measured, provider-reported or estimated. Limit warnings before hitting thresholds.
- Recovery: test restoring an archived app end to end and document what is and isn't backed up.

## Stage E — Future integrations (prepared, not turned on)
- One integration status list (Not configured → Operational / Failed) for GitHub, GitLab, Bitbucket, build runner, custom hostnames, serverless functions, SSO providers, billing.
- Custom domains: add a domain, show DNS steps, verify ownership by DNS record, prevent conflicts; status stays "Waiting for activation" until real routing and certificates exist.
- Plan allowances (apps, storage, bandwidth, builds, domains) stored as configurable limits, kept separate from permissions; everything free in beta, no per-seat pricing.

## Stage F — Website and onboarding
- Spaces page updated to show Personal, Teams, Enterprise and Library with honest Available / Beta / In development / Planned labels.
- Guided first-run: create workspace → try a demo app → upload your own → publish → share.
- Guides for exporting compiled apps from Lovable, Bolt, Cursor, Vite and plain HTML; FAQ; beta limits; plainer error messages.
- Check Terms, Privacy and Acceptable Use links, SEO and sharing previews, phone layouts and accessibility.
- Product events (visits, CTA, sign-up, workspace created, import started/completed/failed, first deploy, published, shared, Library viewed, template used, org created, return visits) through the existing tracking, never sending app content.

## Stage G — Testing
- Automated rule tests for permissions across roles and tenants, sharing levels, approvals, offboarding, Library copying, limits, routing rules and config validation.
- Malicious upload tests (path tricks, ZIP bombs, oversized files), direct file access to private apps, preview isolation, cookie and origin isolation.
- Browser checks of public pages and signed-out flows. Signed-in screens I can't open here are listed as "needs your manual check" — nothing reported as passed unless it ran.

## Stage H — Readiness report
A report in your Files with sections A–L from the brief, including capacity estimates for 25 / 100 / 500 / 1,000 / 5,000 users with stated assumptions, upgrade thresholds and costs, and a ready / ready-with-limits / not-ready verdict.

## What needs you
- Cloudflare Workers Paid (only for real source builds) — still optional for beta.
- GitHub App registration — optional.
- Confirming the Acceptable Use and Privacy wording before advertising.

## Technical details
- New tables (additive): app config entries + history, notifications + preferences, library listings (tier, category, tags, clone permission), abuse reports, app suspensions, org policies, plan limits, integration states, version diffs. All with row-level security through existing spaces_can_view_app / spaces_can_manage_app helpers; changes only through spaces-api or security-definer functions.
- Reuse spaces_favorites, spaces_custom_domains and spaces_official_designations instead of new ones.
- Previews and non-public sharing levels reuse spaces-serve signed tokens; the public worker keeps serving only public active apps.
- Public config served as /__spaces/config.json by the worker / serve function; validator refuses secret-looking values.
- Routing rules validated in _shared/spacesSpec.ts; build expiry via the existing daily job, not a new frequent schedule.
- Organization = existing workspace of kind organization plus a parent link for child workspaces (no separate account system).
- Work proceeds stage by stage with a tracker in roadmap.md so it can resume across sessions.
