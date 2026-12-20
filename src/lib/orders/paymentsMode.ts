/**
 * Stripe is needed to take online payments, never to publish.
 * One place decides what a storefront shows when payments are not active.
 * The server enforces the same rule (orders-checkout refuses without Stripe).
 */
export type InquiryCta = "contact" | "quote" | "inquire";

export const INQUIRY_CTAS: { key: InquiryCta; label: string; button: string; intro: string }[] = [
  { key: "contact", label: "Contact us", button: "Contact us", intro: "Send a message and the business will get back to you." },
  { key: "quote", label: "Request a quote", button: "Request a quote", intro: "Tell the business what you need and they'll reply with a quote." },
  { key: "inquire", label: "Inquire about this product", button: "Inquire", intro: "Ask about an item and the business will get back to you." },
];

export const inquiryCta = (key?: string | null) => INQUIRY_CTAS.find((c) => c.key === key) ?? INQUIRY_CTAS[0];

export type StorefrontMode = "checkout" | "request" | "inquiry";

/** checkout = cart and pay; request = service estimate flow; inquiry = catalog only, no payment button. */
export const storefrontMode = (s: { requestLed: boolean; paymentsActive: boolean }): StorefrontMode =>
  s.requestLed ? "request" : s.paymentsActive ? "checkout" : "inquiry";

/** Only a fully enabled Stripe account can take online payments. */
export const paymentsEligible = (payoutStatus?: string | null) => payoutStatus === "payout_enabled";

export const START_PAYMENTS = {
  title: "Start accepting payments",
  body: "Connect your Stripe account to securely accept online payments through your website. Your website can remain published while you complete this process.",
  primary: "Connect Stripe",
  secondary: "Set up later",
} as const;

export const PUBLISH_FIRST = "Build and publish your website first. Activate payment processing whenever your business is ready.";

/** Per-item buttons: one rule shared with the server (checkout and inquiries). */
export {
  ITEM_ACTIONS, REQUEST_TYPE_LABELS, chosenAction, checkoutAllowed, isItemAction, requestTypeFor, resolveItemAction,
  type ItemAction, type RequestType,
} from "../../../supabase/functions/_shared/itemActions";
