# Sites — 7-day Plus/Pro trials and 20% annual billing

## What exists today (checked)
- Plan checkout already accepts monthly or yearly, and creates Stripe prices on demand from the plan list.
- Plus $15 and Pro $29 have monthly prices only; no annual price is set, and no Stripe price has been created yet.
- No merchant has a paid plan subscription yet, so no existing customer is affected.
- Nothing about trials exists.

## Phase 1 — Prices and the pricing page
- Annual prices: Plus $144 ($12/mo equivalent, saves $36), Pro $278.40 ($23.20/mo, saves $69.60), in the shared plan list used by both site and server, with tests for every number.
- Pricing page: "Monthly | Annually — Save 20%" switch, annual selected by default; annual cards say "$12/month, billed $144 yearly" so it never reads as a monthly payment.
- The chosen billing frequency is carried through sign-up and checkout.
- New copy: "Start free. Explore more.", "More possibilities. 20% less.", "Free means free", "Try Plus or Pro free for 7 days". No countdowns; no prices added to the main Loumilab homepage.
- Add-ons keep their own monthly prices; no trial or discount applies to them.

## Phase 2 — Cardless 7-day trials
- One trial per business (and per account), recorded permanently; switching Plus ↔ Pro does not restart it. Checked on the server, with a rate limit.
- Starting a trial needs no card and never charges. During the trial the merchant gets that plan's real limits and features (Pro includes Advanced Commerce and Advanced Analytics).
- Optional: during the trial the merchant can add a card and confirm "Start Plus yearly on <date> for $144". Stripe then starts billing only after the trial ends; the 12-month period starts at the first payment.
- Dashboard banner: "You're exploring Sites Pro." with days left, end date, cancel trial and choose a plan.
- Admins can extend a trial; each extension is recorded with who and why.

## Phase 3 — Trial ending and returning to Free
- Emails and in-app notes on day 1, 4, 6 and 7 using the existing email system.
- A daily job ends expired trials. Without a confirmed paid plan the merchant returns to Free.
- Over Free limits: before the end, the merchant picks which 5 pages and 10 products stay live. If they don't pick, the fallback keeps the homepage, then the oldest previously published pages and products; the rest become unpublished drafts. Nothing is deleted; orders, customers and history stay; checkout keeps working. Loumilab branding returns. Upgrading restores everything.
- This also adds the page limit enforcement the editor is missing today.

## Phase 4 — Billing page and admin reporting
- Billing page: plan, trial status, frequency, price, savings, next payment date and amount, renewal date, add-ons with their own charges, payment history; switch monthly→annual (with proration shown before confirming), schedule annual→monthly at renewal, upgrade Plus→Pro, cancel renewal (access kept to period end; no new refund policy).
- Events: the 12 trial and billing events from the brief, no personal data.
- Admin view: trial starts, trial→paid and trial→Free rates, monthly vs annual, cash collected vs normalized MRR/ARR ($144 yearly counts as $12 MRR), churn and renewals.

## Testing
- Unit tests for prices, savings, trial dates, eligibility, fallback selection and MRR normalization.
- Full trial, authorization, annual and webhook flows run in Stripe test mode before live charges are enabled; report written to Files.

## Technical details
- `_shared/sitesPlans.ts`: annual cents (14400/27840), trial days 7; `orders_plans.annual_price_cents` set to match.
- New `sites_trials` table (merchant_id unique, owner_id, plan, started_at, ends_at, status, extended_by/reason); entitlement helper reads trial OR active subscription server-side.
- `orders-billing`: actions `start_trial`, `cancel_trial`, `authorize` (Checkout with `trial_end` = trial ends_at, `payment_method_collection: always`), `switch_interval` (proration preview via Stripe), `cancel_renewal`.
- Webhook syncs `merchant_subscriptions` (interval, status trialing/active/past_due) idempotently via `stripe_webhook_events`.
- Pages/products get an `is_active_for_plan` flag; a security-definer RPC applies the merchant's selection or the fallback.
- pg_cron daily (1 run/day) for expiry and reminder emails.
