# Sites Modules — Stage 2: Customer Management

One customer list per business, shared by every module. Builds on the customer list Sites already keeps, so nothing existing changes or disappears.

## What merchants get
- **Customers page** (Dashboard → Customers): search, filter by tag, sort by last activity or total spent.
- **Automatic records:** each new order, job request, estimate or invoice finds or creates the customer by email (or phone when there is no email). Past orders and jobs are matched once so the list starts full.
- **Customer profile:** contact details, tags, private notes with dates, and one timeline of orders, jobs, estimates, invoices and messages, with totals.
- **Import and export:** CSV import with a preview and column matching (skips rows without a name; flags likely duplicates). CSV export of the current filtered list.
- **Duplicate merging:** suggested pairs with the same email or phone; merging moves all history to one record and keeps a record of the merge. Nothing is lost.
- **Basic vs full module:** with the module off, customers are still saved automatically and appear on orders and jobs as today. Turning Customer Management on adds the Customers page, tags, notes, import/export and merging. Customer Management becomes **Available** in the Modules list.

## Privacy and access
- Only the business owner (and support staff with an active, time-bound grant, as today) can see a business's customers.
- Customers never see each other or the merchant's notes and tags.
- Deleting a customer hides them from the list; their past orders and invoices stay intact for the merchant's records.
- No marketing emails are sent from this stage; marketing consent comes with the Marketing stage.

## Not changing
No prices, fees, plans, checkout or payments. Spaces and Senti untouched.

## Technical details
- Additive columns on `merchant_customers`: `email_norm`, `phone_norm`, `tags text[]`, `source`, `archived_at`, `merged_into`, `last_activity_at`, `total_spent_cents`; partial unique index on (merchant_id, email_norm) where not archived/merged.
- New owner-scoped tables with GRANTs + RLS: `merchant_customer_notes`, `merchant_customer_merges` (append-only).
- Nullable `customer_id` on orders (jobs already link); security-definer `crm_upsert_customer` used by triggers on orders/jobs; one-time backfill.
- RPCs: `crm_customer_timeline`, `crm_import_customers` (batched, owner-checked), `crm_merge_customers`, `crm_duplicate_candidates`.
- Mark `crm` available in `sites_module_catalog`; dashboard nav gains `customers` tool under the module.
- Pure helpers (normalize email/phone, CSV mapping, duplicate detection) in `src/lib/sites/crm.ts` with tests.
