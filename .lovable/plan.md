# Spaces — Business model refinement and Phase 1 (source imports and builds)

Incremental: every existing upload, app, workspace, approval and version keeps working. Free beta stays; no new prices or charges. Nothing paid gets provisioned without your go-ahead.

## 1A — Positioning and the Spaces page
- New hero: "Innovation can originate anywhere." / "The freedom to build. The infrastructure to govern." with beta-appropriate buttons (Start free in beta, Read the specification).
- Sections in your order: people doing the work; Build anywhere. Operate in Spaces.; One infrastructure (Personal, Teams, Enterprise, Library); Innovation without losing control; From creation to utilization (lifecycle strip); Software should adapt to people.
- Every capability carries an honest label: Available, Beta, In development, Planned. Source builds and GitHub show "In development" until real builds run.
- Business description added to the about/spec area; page title, sharing text and structured data updated, including the pre-rendered page head and sitemap.
- Pricing page keeps "free during beta", adding a short note that future pricing will follow apps and usage, not per seat.

## 1B — Source code imports (works without any outside service)
- New import chooser in the dashboard: Compiled app (today's flow, unchanged), Source code ZIP, From GitHub.
- Archive inspection that never runs code: finds the app root and nested projects, reads package files, detects framework (static HTML, Vite with React, Vue, or vanilla), package manager and lockfile, build command, output folder, Node version, and public config names (VITE_*).
- Flags likely secrets (.env, private keys, credential-looking files) and excludes them; keeps the existing zip-bomb, path-traversal, symlink and file-count guards. Source limits get their own settings; compiled limits unchanged.
- spaces.json specification v1.1 (still reads 1.0): adds runtime, package manager, install/build commands, output folder, source type, public config list, deployment type and routing (SPA fallback). Generated automatically; users can review and edit under "Advanced". Rejects anything that looks like a secret value.
- Clear explanations for unsupported projects (server rendering, backends, Next.js server features), plus a note that an external backend like Supabase isn't set up by deploying the frontend.

## 1C — GitHub
- Built as a GitHub App with read-only repository contents and metadata, installed on chosen repositories only.
- Connect, pick repo, branch and folder, import a specific commit (recorded), view status, disconnect. Tokens stay on the server and are short-lived.
- Push-triggered deploys are prepared but left off this phase.
- Needs you: register the GitHub App (I'll give exact settings) and add its ID and private key as secrets. Until then the option shows "Connect GitHub — setup pending".

## 1D — Build orchestration
- Build records with the full status list (received → validating → awaiting configuration → queued → building → validating artifacts → completed → awaiting approval → ready → deployed / failed / cancelled), tied to app, workspace, user, source/commit, spec, provider, timestamps, usage, sanitized log and failure reason.
- Provider-independent interface; one concurrent build per app, per-workspace queue limits, duplicate protection, timeouts, cancel, limited retries.
- A finished build becomes a normal unpublished version and goes through the existing package check, approval and deploy path; failures never touch the live version.
- Builds tab in the app dashboard: source info, detected settings, spec, history, logs, cancel, submit for approval, publish.
- With no provider connected, builds stop at "Awaiting build service" and say so. Nothing is ever shown as succeeded without a real run.

## 1E — Build service recommendation
- Written comparison (security isolation, cost, idle cost, limits, network control, complexity, portability) of Cloudflare Containers/Sandbox, Fly Machines, AWS (Fargate / Firecracker-based), and GitHub Actions, checked against current provider docs.
- Recommendation with cost estimates labelled as estimates. Real execution only after you approve a provider and its credentials exist.

## Usage measurement
- Record archive and extracted sizes, build counts/failures/duration, artifact and deployment storage per app and workspace, alongside the existing visits and bandwidth. Each value marked measured, provider-reported or estimated.

## 1F — Verification
- Tests: archive inspection and secret detection, framework detection on sample projects (including a Lovable export), spec validation and backward compatibility, build state transitions, queue/duplicate limits, cross-workspace access, approval enforcement on built versions, compiled uploads unchanged.
- Browser check of the Spaces page and import chooser.
- Completion report saved to your Files, covering all 19 items in the brief, with what's live, partial, prepared or blocked.

## Blockers to expect
- GitHub import works only after you register the GitHub App.
- Real builds (and Phase 1 completion) wait on your chosen build service.

## Technical details
- New pure module `_shared/spacesSource.ts` (detection, root finding, secret patterns, source limits) and spec v1.1 in `spacesSpec.ts`; tests in `src/lib/spaces/`.
- New tables: `spaces_sources` (kind zip/github, repo, branch, root, commit), `spaces_github_installations` (server-only), `spaces_builds` (status enum, provider, timings, usage json, log path), `spaces_build_events` (append-only), `spaces_usage_records`. RLS via `spaces_can_view_app` / `spaces_can_manage_app`. Additive only.
- New `spaces-api` actions: inspect_source, save_build_settings, request_build, cancel_build, build_status; new `spaces-github` function (install callback, repo/branch listing, tarball fetch into the `source/` storage area) with state checks.
- `BuildProvider` interface with a `none` provider; a future provider callback endpoint verifies a signed, short-lived per-build token.
- Source stored in `source/`, artifacts in `sites/` via the existing deploy path; edge sync unchanged.
- Update `docs/spaces-architecture.md` (control plane vs execution plane) and AGENTS.md rules.
