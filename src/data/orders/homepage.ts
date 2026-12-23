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
export type EcoTool = { label: string; module?: SitesModuleKey; service?: string; does: string; helps: string; connects: string[]; example: string };
export const ECOSYSTEM: EcoTool[] = [
  { label: "Commerce", module: "commerce", does: "Sell products with collections, product pages and secure checkout.", helps: "Open a store on your own website without a separate shop platform.", connects: ["Customer Management", "Analytics", "Marketing"], example: "A clothing brand releases a new drop and takes orders the same day." },
  { label: "Food & Ordering", module: "food", does: "Digital menus with pickup and delivery ordering.", helps: "Take orders directly instead of through costly delivery apps.", connects: ["Customer Management", "Analytics"], example: "A caterer publishes party trays and accepts pickup orders for the weekend." },
  { label: "Customer Management", module: "crm", does: "One customer list, built from orders, bookings and inquiries.", helps: "See every customer's history and notes in one place.", connects: ["Commerce", "Appointments", "Invoicing & Estimates"], example: "A photographer sees a client's past sessions and invoices before a call." },
  { label: "Appointments", module: "appointments", does: "Services, weekly hours and online booking.", helps: "Let customers book without back-and-forth messages.", connects: ["Customer Management", "Invoicing & Estimates"], example: "A cleaning company lets neighbors book a two-hour visit online." },
  { label: "Invoicing & Estimates", module: "invoicing", does: "Send estimates and invoices customers can pay online.", helps: "Get paid without a separate invoicing subscription.", connects: ["Customer Management", "Appointments"], example: "A contractor turns an approved estimate into an invoice." },
  { label: "Analytics", module: "analytics", does: "Sales and website activity for your business.", helps: "Understand what's working without extra tools.", connects: ["Commerce", "Food & Ordering"], example: "A bakery sees which menu items sell best on Fridays." },
  { label: "Marketing", module: "marketing", does: "Opt-in campaigns to your own customers.", helps: "Reach customers who asked to hear from you.", connects: ["Customer Management", "Analytics"], example: "A retailer tells past customers about a new collection." },
  { label: "Workflow Automation", module: "automation", does: "Automatic follow-ups and routine steps.", helps: "Spend less time on repetitive tasks.", connects: ["Customer Management", "Appointments"], example: "A service business sends a thank-you note after each visit." },
  { label: "Documents", module: "documents", does: "Share and keep business documents with customers.", helps: "Keep agreements and files with the right customer.", connects: ["Customer Management", "Invoicing & Estimates"], example: "A designer shares a signed project brief with a client." },
  { label: "Cybersecurity", module: "security", does: "Website, domain and account security checks.", helps: "Spot weak points before they become problems.", connects: ["Business Email", "Domains"], example: "A shop owner checks that their email can't be easily spoofed." },
  { label: "Business Email", service: "/services/business-email", does: "Professional email on your own domain, set up for you.", helps: "Look established in every message you send.", connects: ["Domains", "Cybersecurity"], example: "A consultant writes from hello@theirbusiness.com." },
  { label: "Domains", service: "/services/domains", does: "Help finding and connecting a domain name.", helps: "Give your business an address customers remember.", connects: ["Business Email"], example: "A florist connects their own .com to their website." },
];

/** How a site grows. `module` prices are read from the shared catalog where shown, so labels can't drift. */
export const GROWTH_PATH: { t: string; d: string; cost: "free" | "addon"; module?: string; freeFirst?: boolean }[] = [
  { t: "Start with a professional website", d: "Pages, a design you can change, and hosting.", cost: "free" },
  { t: "Add inquiries and quote requests", d: "A request form and inbox on every plan. Formal quotes use Invoicing & Estimates.", cost: "addon", module: "invoicing", freeFirst: true },
  { t: "Introduce products and online payments", d: "Sell on the Free plan. Payments go to your own Stripe account.", cost: "free" },
  { t: "Expand into customer management", d: "A basic customer list is included. CRM adds pipelines and segments.", cost: "addon", module: "crm", freeFirst: true },
  { t: "Add more as you need it", d: "Appointments, marketing, automation and more. Each is billed monthly and can be turned off.", cost: "addon" },
];

/** Example businesses. Each step names a tool label from ECOSYSTEM (or a plain website step). */
export const BUSINESS_PATHS: { id: string; name: string; start: string; steps: string[]; flow: string }[] = [
  { id: "photographer", name: "Photographer", start: "Starts with a portfolio website.", steps: ["Customer inquiries", "Customer Management", "Appointments", "Invoicing & Estimates", "Online payments"],
    flow: "An inquiry becomes a customer record, the booking attaches to it, and the invoice already knows who it's for — no typing the same details twice." },
  { id: "retailer", name: "Independent retailer", start: "Starts with an online store.", steps: ["Advanced inventory", "Customer Management", "Marketing", "Analytics", "Workflow Automation"],
    flow: "Every order adds to the customer list, so marketing and sales reports use the same information." },
  { id: "food", name: "Food business", start: "Starts with a website and digital menu.", steps: ["Food & Ordering", "Pickup and delivery", "Customer Management", "Marketing", "Analytics"],
    flow: "Orders flow into one customer list, so regulars are recognized and reports stay accurate." },
  { id: "service", name: "Service business", start: "Starts with a professional website.", steps: ["Customer inquiries", "Customer Management", "Appointments", "Invoicing & Estimates", "Automated follow-ups"],
    flow: "A quote request, the appointment and the final invoice all stay with the same customer." },
];
/** Steps that map to a catalog module (for availability). Others are always-included website basics or future work. */
export const STEP_MODULE: Record<string, SitesModuleKey | "included" | "soon"> = {
  "Customer inquiries": "included", "Online payments": "included", "Pickup and delivery": "food", "Advanced inventory": "advanced_commerce", "Automated follow-ups": "automation",
  "Customer Management": "crm", Appointments: "appointments", "Invoicing & Estimates": "invoicing", Marketing: "marketing", Analytics: "analytics", "Workflow Automation": "automation", "Food & Ordering": "food",
};

export const COMPARE = {
  traditional: ["Fixed software packages.", "Features that may go unused.", "Separate applications for different jobs.", "Multiple subscriptions.", "Customer information spread across tools.", "More complexity as the business grows."],
  modular: ["Start with essential functionality.", "Choose the tools that matter to you.", "Tools connected around one website.", "Expand as your needs change.", "Clear view of what you pay for.", "Less unnecessary complexity."],
};

export const HOW_STEPS = [
  { t: "Choose your website experience", d: "Pick an online store, food ordering, business or creative website." },
  { t: "Customize your website", d: "Choose a design and shape it in Site Studio with your words, images, pages and products." },
  { t: "Publish your website", d: "Create your account and publish on your own Loumilab address." },
  { t: "Connect the tools you need", d: "Publishing is the beginning. Turn on payments, bookings, invoicing and more only when you need them." },
  { t: "Expand as you grow", d: "Add business tools as your business evolves — without rebuilding your website." },
];

/** Homepage plan summaries. `soon` items are shown as coming soon, never as included. */
export const HOME_PLAN_FEATURES: Record<string, { t: string; soon?: boolean }[]> = {
  launch: [{ t: "5 custom pages" }, { t: "10 products" }, { t: "Website hosting" }, { t: "Standard themes and Site Studio" }, { t: "Basic Commerce" }, { t: "Food & Ordering" }, { t: "Basic Customer Management" }],
  starter: [{ t: "100 custom pages" }, { t: "100 products" }, { t: "Everything in Free" }, { t: "Advanced customization" }, { t: "Enhanced SEO" }, { t: "Enhanced website analytics" }],
  business: [{ t: "Unlimited custom pages, within fair-use limits" }, { t: "1,000 products" }, { t: "Everything in Plus" }, { t: "Advanced Commerce" }, { t: "Advanced Analytics" }, { t: "Website version history" }, { t: "Remove Loumilab branding" }, { t: "Priority support" }],
};

export const INDEPENDENCE = [
  { t: "Your content", d: "Your words, images, pages and products stay yours to edit, hide or remove." },
  { t: "Your brand", d: "Themes, colors, type and layout you control in Site Studio." },
  { t: "Clear pricing", d: "Three plans, published prices, and no percentage taken by Loumilab." },
  { t: "Your customers", d: "Your customer list, with import and export." },
  { t: "Secure payments", d: "Payments run through Stripe straight to your own account. Connect it whenever your business is ready." },
  { t: "Only what you need", d: "Turn tools on and off instead of paying for a bundle." },
];
