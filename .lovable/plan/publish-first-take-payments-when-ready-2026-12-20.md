# Publish first, take payments when ready

Goal: Stripe becomes a requirement for taking online payments only. Creating, publishing and managing a website no longer depends on it.

## What I found today

- Publishing is blocked in the database unless Stripe payouts are fully enabled. The same rule also demands a description and at least one active product or service.
- If a connected Stripe account later becomes restricted or disabled, the site is automatically taken offline ("Needs attention").
- The setup checklist, the Get Started flow (step 7) and the dashboard all treat "Payments & payouts" as a required step, and the dashboard always shows the payments card at the top.
- Checkout and invoice payments are already refused on the server unless the merchant's Stripe account is fully enabled. That protection stays exactly as it is.
- Plan upgrades, trials and add-on purchases do not look at the merchant's Stripe status. Nothing to change there; I will add a test that keeps it that way.
- Current data: 5 sites. 1 is published with Stripe enabled. 4 are unpublished with no Stripe account, each already has a description and a product, so all 4 can publish as soon as this ships.

## Changes

### 1. Publishing rules
- Remove the Stripe condition from the publish rule. Account, signed agreement, plan limits and the description requirement stay.
- Require at least one product or service only when the site has selling switched on (Basic Commerce or Food & Ordering). Business and creative sites can publish with pages alone.
- A Stripe account becoming restricted, disabled or disconnected switches off online payments only. The site stays published. Sites are no longer moved to "Needs attention" for payment reasons; that status stays available for staff actions.
- When Stripe is approved, payments switch on automatically as today, and the site's published state is left untouched.

### 2. Storefront without payments (catalog-only)
- When payments are not active, visitors still see products, services, menus, prices and images, but no cart, checkout or pay button.
- In their place the merchant chooses one button: "Contact us" (default), "Request a quote" or "Inquire about this product". It opens the existing request form, which lands in the merchant's dashboard.
- The "Not accepting orders" label is replaced with nothing for catalog-only sites, so a showcase site does not look closed.
- Applies to both the classic storefront and Site Studio designs, since they share one renderer.

### 3. Dashboard and setup flow
- Setup checklist: "Payments & payouts" becomes optional and no longer blocks "Publish".
- Get Started: the payments step becomes skippable with "Set up later", and its wording changes to the new principle. Step numbers stay the same so saved progress and return links keep working.
- Dashboard: the always-visible payments card moves into the Payments section. No payment warnings for merchants who have not switched on selling.
- Add-ons screen: turning on Basic Commerce or Food & Ordering without an eligible Stripe account shows this dialog, and the add-on still turns on so products can be prepared:

  **Start accepting payments**
  Connect your Stripe account to securely accept online payments through your website. Your website can remain published while you complete this process.
  Primary: **Connect Stripe** · Secondary: **Set up later**

- The same dialog appears when sending a payment link from Invoicing without Stripe.
- Merchants with selling on but Stripe unfinished see one quiet line in the Payments section, not a banner.

### 4. Existing merchants
- No reconnecting, no data changes to Stripe connections, orders, transactions or settings.
- The one live, paying storefront keeps taking payments without interruption.
- Merchants who started Stripe and did not finish can publish immediately and resume Stripe later from where they left off.

### 5. Wording
- Update the Sites pages, pricing notes, Get Started intro, call-to-action support line, FAQ entries and the Sites help articles that say payment setup is needed to publish.
- Use consistently: "Build and publish your website first. Activate payment processing whenever your business is ready."
- Legal terms keep the right to require verification before payments; I will only adjust the sentence that ties verification to publishing if it reads as a hard requirement, and will show you that line before changing it.

### 6. Checks
- A new account publishes a site with no Stripe account.
- A catalog with products publishes and shows the chosen button, no checkout.
- A direct checkout request to a site without Stripe is refused by the server.
- A Plus upgrade and an add-on purchase start for a merchant without Stripe.
- The existing live merchant can still check out.
- Marking a Stripe account restricted leaves the site published and turns checkout off.
- Existing 369 tests still pass, plus new tests for the publish rule and the setup checklist.

## Technical details

- One migration:
  - `storefront_can_publish`: drop the `merchant_stripe_accounts` join; item check only when `merchant_modules` has `commerce` or `food` enabled.
  - `sync_accepting_orders_on_payout_change`: keep the `accepting_orders` on/off sync; remove both `merchant_storefronts` status updates.
  - `enforce_storefront_status`: new error text without "payments setup".
  - `merchants_accepting_orders_gate` stays unchanged: it is the server-side payment gate.
  - `merchant_storefronts.inquiry_cta text not null default 'contact'` with a check for `contact | quote | inquire`; returned by `get_public_store_context` together with `accepting_orders`.
- Unchanged: `_shared/fees.ts loadMerchantContext` (requires `payout_enabled`), `orders-checkout`, `orders-invoice-checkout`, `stripe-connect`, the webhook, `orders-billing`, `sites-addons`.
- Frontend: `src/lib/orders/setup.ts` (payments task `required: false`, catalog required only when selling), `GetStarted.tsx` step 7, `Dashboard.tsx`, `PayoutSetupCard` placement, `Modules.tsx` dialog, `Storefront.tsx` and `SiteRenderer` button swap, a setting for the button in store settings, `STATUS` copy for `restricted`.
- Copy sources: `src/data/orders/cta.ts`, `homepage.ts`, `pricing.ts`, `connect.ts` descriptions, `seoRoutes.ts` Get Started description, Knowledge Center articles about Sites setup.
- To confirm during the build: whether the existing request form needs the Invoicing add-on to save a request. If it does, catalog-only inquiries will use a small core path instead so Free sites can receive them.
- Memory: update the Stripe Connect note (publishing no longer gated; payout lapse only stops payments).

## Optional ideas
- Per-product choice of button instead of one per site.
- Email the merchant when Stripe becomes restricted, explaining that the site is still live and payments are paused.
