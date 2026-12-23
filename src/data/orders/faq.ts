import { MODULE_PRICES, SITES_PLANS } from "../../../supabase/functions/_shared/sitesPlans";

const addon = (key: string) => `$${(MODULE_PRICES.find((m) => m.key === key)?.monthlyPriceCents ?? 0) / 100} a month`;
const { free, plus, pro } = SITES_PLANS;

/** Buying questions for the Sites page. Every answer states what the product does today; limits and prices come from the shared catalog. */
export const SITES_FAQ: [string, string][] = [
  ["Can I really create a website for free?", `Yes. The Free plan never expires and includes hosting, up to ${free.limits.customPages} pages and ${free.limits.products} products.`],
  ["Do I need a credit card?", "No. You don't need a card for the Free plan or for a 7-day trial of Plus or Pro. You only enter one if you choose to subscribe."],
  ["Do I need technical experience?", "No. Pick a design, then change the words, photos, colors and pages in Site Studio. You see the result as you edit."],
  ["Can I use my own domain?", "Not yet. Your website is published on a Loumilab address today. Connecting your own domain to a Sites website is in development."],
  ["Can I sell products or services?", "Yes, on every plan. Payments go through Stripe to your own account. Stripe's card processing fees apply."],
  ["Can I publish without taking online payments?", "Yes. Payments are optional. Until you connect Stripe, visitors see a contact or request button instead of checkout."],
  ["Can customers request quotes or contact me?", `Yes. Request forms and the Inquiries & Requests inbox are free on every plan. Sending formal quotes and invoices uses the Invoicing & Estimates add-on, ${addon("invoicing")}.`],
  ["Does Loumilab charge platform transaction fees?", "No. Loumilab takes 0% of your sales on every plan."],
  ["Can I change my website after publishing?", "Yes. Edit and republish as often as you like."],
  ["Can I upgrade or downgrade later?", `Yes, from your dashboard. Plus is $${plus.monthlyPriceCents / 100} and Pro is $${pro.monthlyPriceCents / 100} a month, or 20% less billed yearly. If you move down, nothing is deleted and your site stays online; you just can't add more until you're within the plan's limits.`],
  ["What happens when my free trial ends?", "You return to the Free plan. Nothing is deleted and you're never charged unless you chose to subscribe. Each business gets one trial."],
  ["Can I cancel my subscription?", "Yes, anytime from your dashboard."],
];
