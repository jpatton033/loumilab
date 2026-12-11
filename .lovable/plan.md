# Spaces: finish static hosting, then teams and organizations

Builds from source code, server apps, pricing and a marketplace stay out of scope. Spaces stays free during the beta.

## Phase A — Finish static hosting

1. **Dependency check on every upload.** Read the app's package list (package.json and lock files) and check each package against the public OSV vulnerability database. Show "No known issues", "Warnings" or "Blocked" on the version. Critical issues block deploying until the owner confirms. Results are saved with the version.
2. **Deploy history.** Each deploy, rollback, visibility change and edge sync gets a row with who did it, when, the result and a short log. A "History" tab on each app shows these rows.
3. **Usage stats.** The hosting Worker counts daily visits and bandwidth per app (no IP addresses or identity). A daily job copies the totals in. The app page shows the last 30 days.
4. **Retire an app.** Owners can retire an app: it goes offline, its address is held for 30 days, and its versions and export stay available. Restore is possible within 30 days.
5. **Transfer ownership.** An owner moves an app to another workspace they manage. The receiving workspace's owner must accept. Old links keep working, and the move is recorded in the app's Passport.

## Phase B — Teams and organizations

1. **Team and organization workspaces.** Create a team or organization workspace from the Dashboard, rename it, and switch between workspaces. Personal workspaces stay as they are.
2. **Roles.** Owner, administrator, contributor and viewer. Each workspace has exactly one owner, and the last owner can't leave. Existing editors become contributors. Every permission is re-checked on the server.
3. **Approvals (optional per workspace).** When turned on, a contributor's deploy waits as "Pending approval" until an owner or administrator approves it or turns it down. Off by default.
4. **Activity history.** A workspace-wide history of member, role, app, deploy and approval events. Entries can't be edited. Owners and administrators can read it.
5. **Spaces page copy.** Update the status labels for Teams and Enterprise so they match only what is actually live.

## Verification

Tests for the dependency check outcomes, retire/restore timing, ownership-transfer acceptance, role permissions and approval gating. Browser checks of upload → scan → deploy → history, the usage panel, transfer, and a contributor deploy waiting for approval.

## Technical details

- New tables: `spaces_dependency_reports` (version_id, findings jsonb, verdict), `spaces_deploy_events` (append-only, trigger blocks update/delete), `spaces_usage_daily` (app_id, day, requests, bytes), `spaces_app_transfers` (from/to workspace, status, decided_by), `spaces_activity` (append-only), and `spaces_workspaces.require_approval` (default false). `spaces_apps` gets `retired_at` and `purge_after`.
- `spaces_members.role` adds `administrator` and `contributor` through a validation trigger. Backfill editor→contributor. `spaces_can_manage_app` is extended, and a new `spaces_can_deploy_app` handles approvals.
- OSV lookups run in `spaces-api` through `_shared/spacesDeps.ts` (pure parsing plus verdict rules, tested). Customer code is never run.
- Usage: the `loumilab-spaces` Worker writes counters to Workers Analytics Engine. A daily pg_cron job (1 run/day) calls `spaces-api` `usage_pull`.
- Retirement purge: a daily pg_cron job (1 run/day) removes R2 objects after `purge_after` while keeping source and exports.
- All writes go through `spaces-api` or security-definer RPCs, with rules recorded in `supabase/functions/_shared/AGENTS.md`.
