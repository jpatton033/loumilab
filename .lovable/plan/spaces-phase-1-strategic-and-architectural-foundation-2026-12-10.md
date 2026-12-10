# Spaces — Phase 1: Strategic and architectural foundation

Scope is Phase 1 only. No pricing, billing, marketplace, governance features or new runtime work. Existing apps, members, deployments and the free beta stay as they are.

## What exists today (confirmed this turn)
- Pages: Spaces home, Dashboard, Pricing, Specification, Invite, Run.
- Data: 3 workspaces, 2 apps (both private), 3 members (all owners). Tables already cover workspace → members/invites → app → version, plus passport events, custom domains, favourites and Official designations.
- Deploy/serve run through the `spaces-api` and `spaces-serve` functions; static apps only.

## 1. Architecture review (written first)
A copy-ready report in your Files that rates every lifecycle step (import, validation, dependency detection, security evaluation, build, isolated deployment, sharing, monitoring, versions/rollback, transfer/export/retirement) as operational, partial, simulated or not built. It covers untrusted code, isolation, cross-tenant access, server-side checks, secrets, uploads, resource limits, network limits, ownership and deploy logging. It also lists the outside services secure builds need and recommends a route to them.

## 2. Website refresh (Spaces home)
Same black, cinematic Loumilab look; no italics, no generic AI imagery. Existing sections that describe real features (Deploy, Passport, export, Specification, Security) are kept and reworded where needed.
- Hero: "Innovation can originate anywhere." with the brief's supporting lines. The button goes to the current free beta sign-up.
- New sections: "The people doing the work should have the power to build the tools.", "Build anywhere. Operate in Spaces.", "One infrastructure. Different possibilities." (Personal, Teams, Enterprise, Library), "Innovation without losing control.", and a closing "Software should adapt to people."
- Each product card carries an honest label: Personal "Available in beta"; Teams "Partly available" (shared workspaces and invites exist today); Enterprise and Library "In development". No claims about enterprise readiness, certifications or compliance.
- Page title, description and the pre-rendered page head get the same updates.

## 3. Backward-compatible foundations (small, additive)
Only changes with a use right away; nothing is removed or renamed, and no ownership changes.
- Workspaces get a type: personal (the default, set on all existing rows), team or organization. The dashboard uses it to label workspaces. Personal users never have to create an organization.
- Apps keep "creator" (who made it) separate from "owner" (the workspace). This is written down as a rule, with no data moved.
- A short architecture note records Account → Workspace → Application → Version → Deployment, the five future roles (creator, owner, administrator, contributor, authorised user) and the three governance levels, all marked as future. Nothing about governance appears to users.

## 4. Checks and report
- Browser checks of the Spaces home at desktop, tablet and phone, plus a check that the dashboard still lists existing apps.
- Spaces tests still pass.
- Completion report covering what was reviewed, changed, prepared and left for later, with Phase 2 (secure builds) recommended next.

## Technical details
- Migration: `alter table spaces_workspaces add column kind text not null default 'personal'` plus a check-style validation trigger for the three values; only owners/staff can change it, through the existing workspace policies.
- Home page edits in `src/pages/spaces/Home.tsx` using the shared Flow/story components; meta in `scripts/prerender-heads.ts`.
- Architecture note at `docs/spaces-architecture.md`; AGENTS.md gets one rule for the workspace type and the creator/owner split.
- Update the Spaces memory with the new positioning and ecosystem names.

## Optional ideas
- An `app_contributors` table and an ownership-transfer action (Phase 3).
- A per-app governance level column (Phase 4).
