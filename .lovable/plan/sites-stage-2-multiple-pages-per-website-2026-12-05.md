# Sites — Stage 2: Multiple pages per website

The next stage from the approved modules plan. Later stages (Customer Management, Appointments, retail, invoicing upgrade, analytics, marketing/automation, documents/security, domains) still each get their own plan.

## What merchants get
- **Pages in Site Studio.** A Pages list beside the section editor: add, rename, reorder, hide and delete pages. Home is always first and can't be deleted.
- **Page starters.** About, Menu, Services, Contact, FAQ, Portfolio, plus policy templates (Privacy, Terms, Refund & Returns, Shipping). Each starts with sensible sections using the business's own name, phone and email; policy templates are clearly marked "Review before publishing — this is a starting template, not legal advice."
- **Navigation that builds itself.** Visible pages appear in the site header in page order; policy pages appear in the footer.
- **Page addresses.** Each page gets a short address (e.g. `/about`), checked for duplicates and reserved words. Customers reach it at `/orders/store/<name>/<page>` today, and `<name>.loumilab.com/<page>` once subdomains go live.
- **Per-page SEO.** Optional title and description per page, falling back to the site name.
- **Same themes, same rules.** All six themes and every section type work on every page. Theme switching keeps every page's content. Versions, undo/redo, autosave, publish and restore cover the whole site, all pages together.
- **Selling stays safe.** While Commerce or Food & Ordering is on, the Home page must keep a visible products section (unchanged rule). Cart and checkout keep working from any page.

## What stays the same
Existing sites keep working with no action: their current design becomes the Home page automatically. No price, fee, plan, payout or order changes. Spaces and Senti untouched. Homepage showcase and setup previews still use the same renderer.

## Technical details
- `schema.ts`: SCHEMA_VERSION 2 adds `pages: [{ id, slug, title, kind, hidden, seo?, sections }]` (max 20 pages, 40 sections each). `migrateDesign()` upgrades v1 (top-level sections → Home page) on load; validator accepts v1 and v2. Slug regex `^[a-z0-9-]{1,40}$`, reserved list (cart, checkout, receipt, quote, invoice, api…).
- Header/footer sections become site-wide (stored once, rendered on every page).
- `SiteRenderer` takes `pageSlug`; `Storefront.tsx` gets `/orders/store/:slug/:page` route; unknown or hidden page → store 404 state.
- Server: update the design validation function and publish/restore RPCs to accept v2 with the same limits and the products-on-Home rule when selling modules are on.
- New `src/lib/sites/pageTemplates.ts` for starters; `siteAddress.ts` gains page paths; prerender/sitemap unchanged (stores are not prerendered).
- Tests: v1→v2 migration, slug rules/duplicates/reserved, products-on-Home rule with sells on/off, page templates produce valid designs.
- Roadmap: mark Phase 3b / Modules Pages done when complete.
