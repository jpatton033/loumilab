# Activate all Sites add-ons with the new price list

## Where things stand
- Live and switchable today (no charge): Commerce, Food & Ordering, Customer Management, Appointments, Invoicing & Estimates, Analytics.
- Shown as "Coming soon", with no working features yet: Marketing, Workflow Automation, Documents, Cybersecurity.
- Advanced Commerce, Advanced CRM and Advanced Analytics exist only as price entries, not as separate add-ons.
- Plans (Free/Plus/Pro) are already charged monthly through Stripe; add-ons have no checkout yet.

## Price list (source of truth)
Basic Commerce Free · Food & Ordering Free · Basic Customer Management Free · Advanced Commerce $9 · CRM $9 · Appointments & Scheduling $9 · Invoicing & Estimates $7 · Marketing $15 · Workflow Automation $19 · Advanced Analytics $7 · Documents $9 · Cybersecurity from $19 · Business Email and Business Domains priced separately · Custom Software & Modules by quote. Pro keeps Advanced Commerce + Advanced Analytics included.

## Phase 1 — Pricing and add-on billing
- Update the shared price list and every place it shows (Module Center, pricing page, compare table, homepage).
- Charging starts at launch (decided). Add-on checkout: monthly Stripe add-on items on the merchant's existing plan subscription; turning a paid add-on on starts checkout, turning it off removes it at period end. Access is granted only from the payment confirmation, never from the browser.
- Existing merchants using Appointments or Invoicing pay like everyone (decided): they get an email and dashboard notice, then the add-on turns off until paid; their bookings, invoices and data are kept, never deleted.
- Billing page: current plan, add-ons, monthly total, cancel.

## Phase 2 — Split the "advanced" tiers
- Basic vs. Advanced Commerce (advanced: variants, inventory, discounts, shipping rules, preorders).
- Basic Customer Management vs. CRM (CRM: lead pipeline, staff assignment, advanced filters, up to 5,000 contacts).
- Analytics vs. Advanced Analytics (advanced: trends, conversion and product/service reports, exports).

## Phase 3 — Build the four missing add-ons (one at a time, each tested)
1. Marketing: signup forms with consent, email campaigns to opted-in customers, promotions.
2. Documents: upload, organize and share files with customers via expiring links.
3. Workflow Automation: "when X happens, do Y" rules (new order, booking, invoice paid → email, tag, task).
4. Cybersecurity: domain/email checks (SPF, DKIM, DMARC), SSL and header checks, staff access review, report.

## Phase 4 — Checks
- Tests for prices, add-on totals, Pro inclusions and access rules; a test purchase in Stripe test mode; homepage and Module Center reviewed on desktop and phone.

## Technical details
- Prices only in `_shared/sitesPlans.ts`, mirrored client-side; catalog status in `sites_module_catalog`; enabling paid modules re-checked in `sites_set_module` against an add-on subscription table written only by the Stripe webhook.
- New tables for marketing lists/campaigns, documents (private storage bucket), automation rules/runs and security scans, each owner-scoped with RLS.
