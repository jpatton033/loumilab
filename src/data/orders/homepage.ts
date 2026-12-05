import type { SiteTypeId } from "@/lib/orders/siteTypes";
import type { SitesModuleKey } from "@/lib/sites/modules";

/** Sites homepage copy. Prices come from pricing.ts; tool availability from the module catalog. */
export const EXPERIENCES: { type: SiteTypeId; name: string; forWho: string; line: string; shows: string[]; showcase: string }[] = [
  { type: "store", name: "Online Store", forWho: "For independent brands, retailers, makers and entrepreneurs.", line: "Create a store that feels like your brand.",
    shows: ["Product collections", "Product pages", "Availability status", "Secure checkout", "Your branding"], showcase: "streetwear" },
  { type: "food", name: "Food & Ordering", forWho: "For restaurants, bakers, caterers, meal prep and independent food sellers.", line: "From your kitchen to your customers.",
    shows: ["Digital menus", "Online ordering", "Pickup and delivery", "Order management", "Order notifications"], showcase: "catering" },
  { type: "business", name: "Business Website", forWho: "For service providers, consultants, tradespeople and independent professionals.", line: "Give your business a place of its own.",
    shows: ["Service pages", "Business information", "Contact and quote requests", "Appointments", "Estimates and invoices"], showcase: "home" },
  { type: "creative", name: "Creative Website", forWho: "For artists, photographers, designers, writers and other creatives.", line: "Let your work speak for itself.",
    shows: ["Portfolio and galleries", "Project pages", "Personal branding", "Commission inquiries", "Optional prints or merch"], showcase: "creative" },
];

/** Tools around the website. `module` links to the live catalog; others are services sold separately. */
export const ECOSYSTEM: { label: string; module?: SitesModuleKey; service?: string }[] = [
  { label: "Commerce", module: "commerce" }, { label: "Food & Ordering", module: "food" },
  { label: "Customer Management", module: "crm" }, { label: "Appointments", module: "appointments" },
  { label: "Invoicing & Estimates", module: "invoicing" }, { label: "Analytics", module: "analytics" },
  { label: "Marketing", module: "marketing" }, { label: "Workflow Automation", module: "automation" },
  { label: "Documents", module: "documents" }, { label: "Cybersecurity", module: "security" },
  { label: "Business Email", service: "/services/business-email" }, { label: "Domains", service: "/services/domains" },
];

export const BUSINESS_PATHS: { id: string; name: string; steps: string[] }[] = [
  { id: "clothing", name: "Independent clothing brand", steps: ["Website", "Commerce", "Customer Management", "Marketing", "Analytics"] },
  { id: "photographer", name: "Photographer", steps: ["Portfolio", "Customer inquiries", "Appointments", "Invoicing & Estimates"] },
  { id: "food", name: "Food business", steps: ["Website", "Food & Ordering", "Online orders", "Customer Management"] },
  { id: "service", name: "Service business", steps: ["Website", "Customer inquiries", "Customer Management", "Appointments", "Invoicing & Estimates"] },
];

export const HOW_STEPS = [
  { t: "Choose your experience", d: "Pick an online store, food ordering, business or creative website." },
  { t: "Make it yours", d: "Choose a design and shape it in Site Studio with your words, images, pages and products." },
  { t: "Publish your website", d: "Create your account and publish on your own Loumilab address." },
  { t: "Connect your business", d: "Turn on payments and other tools only when you need them. Payment setup is only needed to take payments." },
  { t: "Grow on your terms", d: "Add business tools as your needs change." },
];

/** Homepage plan summaries. `soon` items are shown as coming soon, never as included. */
export const HOME_PLAN_FEATURES: Record<string, { t: string; soon?: boolean }[]> = {
  launch: [{ t: "10 custom pages" }, { t: "10 products" }, { t: "Website hosting" }, { t: "Standard themes and Site Studio" }, { t: "Basic Commerce" }, { t: "Food & Ordering" }, { t: "Basic Customer Management" }],
  starter: [{ t: "100 custom pages" }, { t: "100 products" }, { t: "Everything in Free" }, { t: "Advanced customization" }, { t: "Remove Loumilab branding", soon: true }, { t: "Enhanced SEO", soon: true }, { t: "Enhanced website analytics", soon: true }],
  business: [{ t: "Unlimited custom pages, within fair-use limits" }, { t: "1,000 products" }, { t: "Everything in Plus" }, { t: "Advanced Commerce", soon: true }, { t: "Advanced Analytics", soon: true }, { t: "Website version history" }, { t: "Priority support", soon: true }],
};

export const INDEPENDENCE = [
  { t: "Your content", d: "Your words, images, pages and products stay yours to edit, hide or remove." },
  { t: "Your brand", d: "Themes, colors, type and layout you control in Site Studio." },
  { t: "Clear pricing", d: "Three plans, published prices, and no percentage taken by Loumilab." },
  { t: "Your customers", d: "Your customer list, with import and export." },
  { t: "Secure payments", d: "Payments run through Stripe straight to your own account." },
  { t: "Only what you need", d: "Turn tools on and off instead of paying for a bundle." },
];
