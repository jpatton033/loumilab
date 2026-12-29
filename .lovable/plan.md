# Upgrade the Daily Brief with Growth, Sign-up, and Newsletter Numbers

## Goal
Bring the visitor, conversion, Sites sign-up, newsletter subscriber, and inbound request numbers front and center in the Daily Operations Brief so you can see every morning what is working and decide what ads, newsletters, and articles to run next.

## What You Will See in Each Daily Brief

### 1. Top Executive Summary (at a glance)
Add key growth metrics to the top grid and opening summary sentence so you do not have to scroll to the bottom to see them:
- **Website visits** (with day-over-day change)
- **New Sites sign-ups** (replacing the "New merchants" label for clarity)
- **New newsletter subscribers** (with total active subscribers in the Newsletter section)
- **Inbound requests** (combined count of website inquiries, custom project requests, project assessments, and business email requests)
- Keep existing live Sites, paid orders, gross sales, article views, and items requiring attention.
- Surface new newsletter subscribers, new Sites sign-ups, new Spaces apps, and all inbound requests in **What Changed** whenever any arrive.

### 2. Website & Growth (Traffic, Sources, and Daily Funnels)
Make the traffic section directly useful for ad and content decisions every day, not just on Mondays:
- **Source breakdown with engagement**: show top traffic sources with both visit counts and single-page (bounce) rate so you can compare ad traffic against direct and search visitors.
- **Accurate Instagram vs. Facebook attribution**: update first-party visit tracking so Instagram ad clicks with `fbclid` are recorded as `instagram` (or their `utm_source`) instead of being grouped under `facebook`.
- **Daily conversion funnels** (every day, plus 7-day totals on Mondays):
  - **Sites**: visits to `/sites` (and legacy `/orders`) -> opened Get Started (`/sites/get-started` or `/orders/get-started`) -> new Sites sign-ups
  - **Business Email**: visits to `/services/business-email` -> opened Start (`/services/business-email/start`) -> new requests
  - **Studio Assessment**: visits to `/studio/assessment` -> completed assessments
  - **Spaces**: visits to `/spaces` -> new Spaces apps created
- **The Dot. Newsletter readership**: keep daily and 7-day hub vs. issue views and top issues read, using the "The Dot. Newsletter" name.

### 3. Sites Sign-ups (Merchants)
- List each **new Sites sign-up** from the reporting window with business name, plan, and status (published vs. draft still finishing setup) plus a direct link to view it in Super Admin.
- Show **new user accounts** created in the period, plus any **Sites trials** or **paid plan upgrades** started.
- Keep the existing live vs. finishing-setup totals, plan mix, and Stripe payout verification alerts.

### 4. Newsletter & Content (Knowledge Center)
- Show **new newsletter subscribers** in the period alongside **7-day new subscribers** and **total active subscribers**.
- Show **where new subscribers signed up** (for example, `footer/sites`, `footer/`, or `the-dot`) and **which topic interests they chose**, so you can see which pages convert readers and what topics to write about next.
- Keep **most-read Knowledge Center articles** and publishing counts, with a direct link to `/admin/newsletter` as well as `/admin/knowledge`.

### 5. Leads & Opportunities (All Inbound Forms)
Expand the pipeline section beyond contact forms and custom project leads so nothing is missed:
- Add **Studio Project Assessments** (`studio_assessments`) with business/name, budget range, and link to `/admin/studio/assessments`.
- Add **Business Email & Domain Setup requests** (`email_setup_requests`) with business name, package, payment status, and link to `/admin/email-setup`.
- Include new assessments and email setup requests in the daily summary and stale-lead follow-up reminders.

## Technical Details
- **`src/lib/tracking/siteViews.ts`**: check `utm_source` and Instagram referrer before falling back to `fbclid -> facebook`, so future Instagram and Facebook ad visits are separated cleanly in `site_page_views`.
- **`supabase/functions/_shared/ops-brief/build.ts`**: add Website visits and New newsletter subscribers to executive metrics, include combined inbound requests and newsletter growth in the executive summary sentence, and relabel "New merchants" to "New Sites sign-ups".
- **`supabase/functions/_shared/ops-brief/collectors/traffic.ts`**:
  - Fix the Sites funnel to match `/sites` + `/orders` and `/sites/get-started` + `/orders/get-started` (currently only matches `/orders` and `/orders/get-started`).
  - Add daily funnel rows (Sites, Business Email, Studio Assessment, Spaces) and per-source bounce rate on top sources.
  - Query new `merchants`, `email_setup_requests`, `studio_assessments`, and `spaces_apps` counts in the reporting window (and 7-day window on Mondays) to complete each funnel row.
  - Update The Dot. labels to "The Dot. Newsletter".
- **`supabase/functions/_shared/ops-brief/collectors/merchants.ts`**:
  - Include new Sites sign-ups as `items` (business name, plan, published/draft state), plus counts of new `profiles`, `sites_trials`, and `sites_plan_payments` in the window.
- **`supabase/functions/_shared/ops-brief/collectors/knowledge.ts`**:
  - Fetch `source`, `status`, and `interests` from `newsletter_subscribers` (plus total active count).
  - Report active subscriber total, 7-day new subscribers, sign-up sources, and selected topic interests; push a `What Changed` line whenever new subscribers join.
- **`supabase/functions/_shared/ops-brief/collectors/leads.ts`**:
  - Query `studio_assessments` and `email_setup_requests` alongside `custom_project_leads` and `contact_submissions`, adding their counts, list items, `What Changed` lines, and stale-item action checks.
- **Deployment & Tests**:
  - Redeploy the `ops-brief-run` edge function after updating the shared collectors.
  - Update `src/test/opsBriefTraffic.test.ts` and add unit tests covering the `/sites` funnel, per-source bounce rate, newsletter source/interest reporting, and expanded lead/sign-up collectors.
  - Verify with the Super Admin Daily Brief **Preview** action so you can see the updated report format immediately without waiting for tomorrow's 8:00 AM email.