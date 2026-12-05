# Sites — New Pricing: Free / Plus / Pro, zero platform fees

Your document asks for an assessment first, then phased work, with live money changes held for your approval. This plan follows that.

## Step 0 — Assessment report (no changes to money)
A written report covering what the document asks for in section 22:
- Where today's prices and fees are set: plan table, the shared fee calculator, store checkout and invoice checkout.
- How Stripe currently takes the Loumilab cut (application fee on each payment), and who pays Stripe account, payout and dispute costs.
- Which current merchants are on Launch, Starter or Business, and how many would go over the new page, product or storage limits.
- Estimated hosting, storage and custom-domain costs per plan.
- Risks and the open business decisions.
It will be saved to your Files for review.

## Phase 1 — Pricing foundation (what visitors and merchants see)
- New plans: Free $0, Plus $15, Pro $29, with page, product, storage and staff limits as written. The limits are stored in one place so you can adjust them later.
- Pricing page, Sites pages, sign-up plan picker, help articles and legal copy rewritten: "0% Loumilab platform fees", with Stripe processing fees, taxes, tips, delivery and service charges explained separately.
- Limits enforced on the server: custom pages and products count; product variants, cart, checkout, product, booking and policy pages do not. A separate cap on variants per product.
- Usage meters in the dashboard ("7 of 10 products"), a warning near the limit, and an upgrade option. Nothing is ever deleted and no site is taken offline. Merchants who end up over a limit after a downgrade keep what they have but cannot add more.
- Free sites show a small "Made with Loumilab" mark. Plus and Pro can remove it.
- New Billing page: current plan, included modules, totals, next billing date, payment method and history through the Stripe billing portal.
- Plus and Pro subscriptions run in Stripe test mode only for now.

## Phase 2 — Modules and billing setup (nothing for sale yet)
- A module price list using your proposed prices. Each module is marked Free, Included, Add-on, Coming soon or Unavailable.
- Pro includes Advanced Commerce and Advanced Analytics at no extra charge.
- Support for bundles and yearly billing is built but switched off.
- Paid modules cannot be bought until you approve each one.

## Phase 3 — Paid modules
Each module goes on sale one at a time, after it works and you approve it.

## Phase 4 — Going live (needs your approval)
- Platform fees are switched off for new payments only. Past orders and their fee records stay as they are.
- Stripe live prices are turned on.
- Current merchants move over under the migration plan you approve:
  - Nobody is moved to a more expensive plan.
  - Nobody loses content.
  - Over-limit merchants keep temporary extra allowances.

## Not changing
Site Studio, the four website types, themes, payouts, refunds, tips going entirely to the merchant, Local, Spaces and Business Email pricing.

## Technical details
- New tables (with RLS and grants): subscription_plans, plan_versions, plan_entitlements, module_catalog, module_pricing, business_subscriptions, business_modules, usage_limits, usage_records, billing_events. orders_plans stays in place but is marked deprecated.
- Limits are checked by database triggers on pages and products, not only in the browser.
- Fee removal happens in _shared/fees.ts, controlled by a new fee schedule with an effective date. The progressive-fee and promotion rules stay for historical records. Stripe application_fee_amount becomes 0 for new payments, never just hidden in the interface.
- Subscriptions run through a sites-billing edge function and the Stripe webhook (kind=sites_subscription).
- New analytics events go through track(), and the existing store_created event is kept.
- Tests cover: 0 fee, $15 and $29 prices, the 10/100/1,000 product limits, variants counting as one product, system pages not counting, and included modules never charged twice.

## Decisions I am assuming (tell me if any are wrong)
1. Current Starter ($19) and Business ($49) merchants move to Pro at $29 or Plus at $15 (always the cheaper match) only after you approve. Until then they keep their current plan.
2. Platform fees stop on new payments on the go-live date you approve, not immediately.
3. Loumilab keeps paying the Stripe Connect account costs it pays today. Nothing new is passed on to merchants.
