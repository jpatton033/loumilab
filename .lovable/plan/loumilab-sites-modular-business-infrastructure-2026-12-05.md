# Loumilab Sites — Modular Business Infrastructure

"Start with what you need. Add what you need next." The full brief is large, so it is built in stages. Each stage keeps every existing store, order, payout, plan and fee working. The four website experiences (Online Store, Food & Ordering, Business Website, Creative Website) stay as they are.

## Stage 1 (this build): the module system and the website-only core
- **Module registry.** One list of Loumilab modules, each with a name, a description, a status (Available, Coming soon), any modules it depends on, and the plans that include it. Modules: Commerce, Food & Ordering, Customer Management, Appointments, Invoicing & Estimates, Marketing, Workflow Automation, Analytics, Documents and Cybersecurity. Only modules that already work today show as Available (Commerce, Food & Ordering, Invoicing & Estimates and basic Analytics). The rest show as Coming soon and can't be turned on.
- **Turning modules on and off.** A new Dashboard → Modules page shows the modules with clear on/off controls. It explains dependencies (for example, Food & Ordering uses Commerce's payments) and plan requirements. Turning a module off hides it and leaves its data untouched. Turning it back on restores everything.
- **Starting modules by website type.** Online Store starts with Commerce on. Food & Ordering starts with Commerce and Food & Ordering on. Business and Creative websites start with no selling modules. Existing stores are set up from what they already use, so nothing disappears for current merchants.
- **A dashboard menu that adapts.** The dashboard shows only the tools of the modules that are on. Core items (Website, Site Studio, Themes, Media, Settings, Modules) are always there.
- **A website without selling.** When neither Commerce nor Food & Ordering is on, a site can be published without a products section and without connecting payments. A payment connection is still required before any module that takes money can accept orders.
- **Admin controls.** A new Admin → Sites · Modules page can mark a module Available or Coming soon platform-wide, see how many businesses use each module, and turn a module off for one business with a recorded reason.
- **Audit log.** Every activation, deactivation and admin change records who made it and when. Merchants see their own history on the Modules page, and staff names are not shown.

## Later stages (each gets its own plan and approval)
1. **Pages:** multiple pages per site (About, Menu, Services, Contact, FAQ, policy templates).
2. **Customer Management:** one customer record shared by every module, with notes, tags, history, import/export and duplicate merging. Basic customer records keep working without the full module.
3. **Appointments:** appointment types, availability, booking with no double booking, time zones, reminders, optional deposits, and a booking section for websites.
4. **Commerce retail:** product options and variants, stock, collections, shipping, discounts, preorders, scheduled releases and refunds. These changes touch checkout.
5. **Invoicing & Estimates upgrade:** estimate-to-invoice conversion, partial payments, reminders and downloadable invoices, built on today's invoices and quotes.
6. **Analytics:** reports that adapt to the modules a business uses, with measured and estimated numbers labeled.
7. **Marketing and Workflow Automation:** consent and unsubscribe first, then limits and cost monitoring for anything usage-based such as SMS, and protection against duplicate runs and loops.
8. **Documents and Cybersecurity:** an evaluation first. Vurtti is not connected without your approval.
9. **Domains:** connecting a domain a business already owns.

## Not changing
No new prices or fees. No data deleted. No separate apps, logins or databases per module. Spaces and Senti are not touched.

## Technical details
- `src/lib/sites/modules.ts`: a typed registry (key, deps, entitlement key, nav items, status), plus pure helpers `canActivate`, `activeNav` and `defaultsForSiteType`, with unit tests.
- New table `merchant_modules` (merchant_id, module_key, enabled, settings jsonb, updated_by, updated_at; unique per merchant and module). Owners can read their own rows. All writes go only through security-definer RPCs `sites_set_module` (checks ownership, dependencies, plan entitlement and platform availability) and `sites_admin_set_module` (staff only).
- `sites_module_catalog` (staff-editable availability) and `sites_module_events` (an append-only audit log, so rows are never updated or deleted).
- The backfill sets modules from `site_type` and existing usage (products, orders, invoices).
- `validate_storefront_design` requires a products section only when Commerce or Food & Ordering is on. Publishing a site checks the payout gate only when a selling module is on. The existing `enforce_accepting_orders_payout_gate` stays.
- Dashboard navigation is read from the registry, so no hard-coded menu remains. Entitlement keys reuse `entitlements.ts`.
- Tests: dependency rules, the type defaults, that the backfill keeps every current merchant's tools, that the products section is required only when a selling module is on, and that no fee or plan values changed.
