/** Single source for the Orders primary call to action. Change `variant` when testing new wording. */
export const ORDERS_CTA = {
  variant: "create-your-site-v1",
  label: "Create your site",
  support: "Build and preview your site before signing up. Publish with a free account. Connect Stripe only when you're ready to take online payments.",
  href: "/sites/get-started",
} as const;

/** Primary action for every Sites section below the hero (the hero keeps ORDERS_CTA). */
export const SITES_FREE_CTA = { variant: "create-free-website-v1", label: "Create your free website", href: "/sites/get-started" } as const;
/** Only statements the product supports: Free never expires, needs no card, and Loumilab takes 0% of sales. */
export const SITES_REASSURANCE = "Free plan available · No credit card required · No platform transaction fees · Upgrade anytime";
