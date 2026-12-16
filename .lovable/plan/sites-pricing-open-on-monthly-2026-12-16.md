# Sites pricing: open on Monthly

## Change
- Update the shared public Sites pricing table so **Monthly** is selected when the pricing page first opens, including when visitors click **Pricing** in Sites navigation.
- Keep **Annually — Save 20%** available as a manual choice; do not change plan prices, discounts, trials, checkout behavior, or billing settings.
- Ensure the initial Monthly selection continues into plan and trial signup links as `billing=month`, as the existing links already do for the selected view.

## Verification
- Check the running site: open Sites, click **Pricing**, and confirm Monthly is selected with the monthly Plus and Pro prices shown.
- Switch to Annually and confirm yearly pricing still appears, then switch back to Monthly.
- Confirm a plan selected from the initial view carries monthly billing into signup.
- Run the relevant tests and review the build check.

## Technical details
- Change the initial billing state in `src/components/orders/PricingTable.tsx` from yearly to monthly.
- No database, backend, SEO, or navigation changes are needed.
- Update the saved Sites pricing preference to record Monthly as the public pricing page's initial view.
