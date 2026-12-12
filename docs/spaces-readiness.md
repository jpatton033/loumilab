# Spaces assessment — 12 December 2026

## Audit evidence
- Live database: two private, active apps; neither has a current version; the artifact bucket is private.
- Existing UI: workspace app search/favorites, member invites/roles, app history/usage/domains/settings, source inspection and builds.
- Existing server: compiled deploys, approval, rollback, retirement/restore, export; public hosting copies immutable artifacts before changing the pointer.
- Source execution: no runner dispatch exists. The provider environment variable alone does not activate builds.
- Library discovery and organizational hierarchy are not yet implemented in the audited version. Existing favorites and domain records should be reused.

## Confirmed gaps
1. Signed private links checked expiry but not subsequent membership, visibility or suspension changes. Fix every file request, not only the entry page.
2. Malformed percent encoding caused unhandled serving errors.
3. Pending build-service records could wait indefinitely.
4. Approvals changed approval state before checking retirement; failed operations could leave inconsistent state.
5. Public-to-private visibility changes were saved before best-effort edge removal; a stale public pointer is a launch blocker unless offline removal is confirmed.
6. Export enumerates only 1,000 items per directory; pagination needed to match 3,000-file support.
7. Concurrent version numbering can conflict; database uniqueness prevents overwrites, but a failed caller needs an actionable response.

## Classification
| Capability | Evidence / classification |
|---|---|
| Compiled ZIP validation | Implemented; existing rule tests, requires live end-to-end hosting validation |
| Static public hosting | Implemented; no live apps in current database, requires real deploy/rollback/recovery validation |
| Roles / approvals / transfers | Implemented; needs fresh multi-account checks |
| Private artifact delivery | Partially implemented; revocation fix required |
| Source inspection | Implemented; pure tests available |
| Automated source builds | External execution unavailable; no success may be claimed |
| GitHub import | Prepared; no live connection is required for beta |
| Workspace Library / favorites | Implemented basic owned-app list; discovery/template publication missing |
| Organization administration | Workspace kind exists; hierarchy and cross-workspace discovery missing |
| Domains | Records/instructions prepared; routing and certificate activation unverified |
| Notifications / platform abuse controls | Missing in audited UI |
| Governance / acceptable use | Versioned agreements prepared; published/effective policy requires verification |
| Commercial billing | Not activated, deliberately outside beta |

## Security and launch policy
Do not advertise private access or organizational capabilities until fresh cross-tenant and file-level tests pass. No custom ad-hoc API throttling added; the platform has no standard backend rate-limiting primitive. Capacity limits are not a replacement for abuse controls.

## Completed validation, 12 December 2026
Compiled private and actual public lifecycles passed: update, rollback, retirement, restoration, export, token revocation and confirmed private/public removal. Organization contributor approval/offboarding and workspace Library template copying passed in temporary accounts. 350 tests passed; current build OK. A fresh security/dependency review, normal registration/reset, full permission/storage/admin matrix and controlled capacity/backup checks remain advertising gates. One public custom domain per app is limited by Cloudflare's documented 100-custom-domains-per-zone ceiling, independent of request capacity. Full A–L report is in the user's Files; no paid upgrade or billing activated.
