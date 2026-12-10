# Spaces architecture (Phase 1 foundation)

Model: Account → Workspace → Application → Version → Deployment.
- Account: auth user. Never required to create an organization.
- Workspace (`spaces_workspaces`, `kind` = personal | team | organization). Existing rows are personal.
- Application (`spaces_apps`): owned by its workspace; `created_by` is the creator. Creator ≠ owner; ownership is never moved automatically.
- Version (`spaces_versions`), Deployment (edge_* columns on apps; R2 + Worker).

Future roles (not built): creator, owner, administrator, contributor, authorised user. Today members are owner/editor/viewer via `spaces_members`.
Future governance levels (not built, not shown to users): 1 independent creation, 2 controlled collaboration, 3 authorised deployment; organizations will set their own policies.
