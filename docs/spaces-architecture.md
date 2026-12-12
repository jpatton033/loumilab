# Spaces architecture (Phase 1 foundation)

Model: Account → Workspace → Application → Version → Deployment.
- Account: auth user. Never required to create an organization.
- Workspace (`spaces_workspaces`, `kind` = personal | team | organization). Existing rows are personal.
- Application (`spaces_apps`): owned by its workspace; `created_by` is the creator. Creator ≠ owner; ownership is never moved automatically.
- Version (`spaces_versions`), Deployment (edge_* columns on apps; R2 + Worker).

Future roles (not built): creator, owner, administrator, contributor, authorised user. Today members are owner/editor/viewer via `spaces_members`.
Future governance levels (not built, not shown to users): 1 independent creation, 2 controlled collaboration, 3 authorised deployment; organizations will set their own policies.

## Control plane vs execution plane (Phase 1, 2026-12-12)

- **Control plane** (Lovable Cloud: `spaces-api`, `spaces-github`, database): accounts, workspaces, roles, apps, versions, approvals, build records (`spaces_builds`, append-only `spaces_build_events`), GitHub installation links (server-only `spaces_github_connections`), usage, audit.
- **Execution plane** (not provisioned): an external isolated runner that downloads one source ZIP via a short-lived signed URL, runs install/build with lockfiles, CPU/memory/disk/time limits and no access to control-plane credentials or cloud metadata, then uploads one artifact ZIP via a signed URL and reports back with a per-build signed token.
- A finished artifact re-enters the normal `deploy` path (package check, validation, approvals, edge sync). Failed builds never change `current_version_id`.
- Cloudflare Containers was approved on 2026-12-12. The account's Containers API refused access because Workers Paid must be enabled. No runner has been provisioned; requests stay at `awaiting_service` until real execution is deployed and tested. Approval alone does not switch execution on. Nothing is simulated.
- Source detection is deterministic (`_shared/spacesSource.ts`), never runs code, and drops credential-looking files.
