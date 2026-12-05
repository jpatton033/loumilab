import { newSectionId, PAGE_SLUG, RESERVED_PAGE_SLUGS, MAX_PAGES, type Design, type PageKind, type Section, type SectionType, type SitePage } from "@/lib/orders/builder/schema";

/** Starter pages for Site Studio. Pure data; text uses the business's own details. */
export interface PageBusiness { name: string; email?: string; phone?: string; location?: string }

export const POLICY_NOTE = "Review before publishing — this is a starting template, not legal advice.";

export const PAGE_STARTERS: { kind: PageKind; title: string; slug: string; policy?: boolean }[] = [
  { kind: "about", title: "About", slug: "about" },
  { kind: "menu", title: "Menu", slug: "menu" },
  { kind: "services", title: "Services", slug: "services" },
  { kind: "contact", title: "Contact", slug: "contact" },
  { kind: "faq", title: "FAQ", slug: "faq" },
  { kind: "portfolio", title: "Portfolio", slug: "portfolio" },
  { kind: "privacy", title: "Privacy Policy", slug: "privacy", policy: true },
  { kind: "terms", title: "Terms of Service", slug: "terms", policy: true },
  { kind: "refunds", title: "Refund & Returns", slug: "refunds", policy: true },
  { kind: "shipping", title: "Shipping Policy", slug: "shipping", policy: true },
  { kind: "custom", title: "Blank page", slug: "page" },
];

const sec = (type: SectionType, props: Section["props"] = {}, align: "left" | "center" = "left"): Section => ({
  id: newSectionId(type), type, props, style: { background: "base", align, spacing: "normal" },
});

const policy = (heading: string, intro: string, items: { title: string; text: string }[]): Section[] => [
  sec("about", { heading, body: `${intro}\n\n${POLICY_NOTE}` }),
  sec("faq", { heading: "Details", items }),
];

export const starterSections = (kind: PageKind, b: PageBusiness): Section[] => {
  const contactLine = [b.email, b.phone].filter(Boolean).join(" or ") || "the contact details on this site";
  switch (kind) {
    case "about": return [sec("hero", { heading: `About ${b.name}`, body: "Who we are, what we make and why we care.", layout: "centered" }, "center"), sec("about", { heading: "Our story", body: `${b.name} started with a simple idea. Tell your story here.` }), sec("testimonials", { heading: "What people say", items: [{ title: "A happy customer", text: "Share a review from a real customer." }] })];
    case "menu": return [sec("hero", { heading: "Menu", body: "Fresh, seasonal and made to order.", layout: "centered" }, "center"), sec("services", { heading: "Favorites", items: [{ title: "Signature item", text: "Describe it and add a price." }] }), sec("hours", { heading: "When to visit" })];
    case "services": return [sec("hero", { heading: "Services", body: `How ${b.name} can help.`, layout: "centered" }, "center"), sec("services", { heading: "What we offer", items: [{ title: "Service one", text: "Describe what's included." }, { title: "Service two", text: "Describe what's included." }] }), sec("steps", { heading: "How it works", items: [{ title: "Reach out", text: "Tell us what you need." }, { title: "Plan", text: "We confirm details and timing." }, { title: "Done", text: "We deliver." }] })];
    case "contact": return [sec("contact", { heading: "Get in touch", body: "We usually reply within one business day.", email: b.email ?? "", phone: b.phone ?? "" }), sec("hours", { heading: "Hours" })];
    case "faq": return [sec("faq", { heading: "Frequently asked questions", items: [{ title: "How do I order?", text: "Explain how ordering or booking works." }, { title: "Do you deliver?", text: "Explain pickup or delivery options." }] })];
    case "portfolio": return [sec("hero", { heading: "Selected work", layout: "centered" }, "center"), sec("portfolio", { heading: "Projects", items: [{ title: "Project", text: "A short description." }] })];
    case "privacy": return policy("Privacy Policy", `This policy explains how ${b.name} collects and uses information when you visit this site or place an order.`, [
      { title: "What we collect", text: "Name, contact details and order details you provide. Payments are processed by our payment provider; we don't store full card numbers." },
      { title: "How we use it", text: "To fulfill orders, answer questions and send updates you request." },
      { title: "Your choices", text: `Contact us at ${contactLine} to see, correct or delete your information.` }]);
    case "terms": return policy("Terms of Service", `These terms apply when you use this site or buy from ${b.name}.`, [
      { title: "Orders", text: "Orders are confirmed once accepted. Prices and availability may change." },
      { title: "Payments", text: "Payment is due at checkout unless agreed otherwise." },
      { title: "Contact", text: `Questions? Reach us at ${contactLine}.` }]);
    case "refunds": return policy("Refund & Returns", `How refunds and returns work at ${b.name}.`, [
      { title: "Returns", text: "Describe which items can be returned and within how many days." },
      { title: "Refunds", text: "Describe how and when refunds are issued." },
      { title: "Questions", text: `Contact us at ${contactLine}.` }]);
    case "shipping": return policy("Shipping Policy", `How ${b.name} ships orders.`, [
      { title: "Processing time", text: "Describe how long orders take to prepare." },
      { title: "Shipping areas and costs", text: "Describe where you ship and what it costs." },
      { title: "Pickup", text: b.location ? `Pickup is available at ${b.location}.` : "Describe pickup options, if any." }]);
    default: return [sec("about", { heading: "New page", body: "Add your content here." })];
  }
};

export const slugify = (v: string) => v.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/** Returns a problem message, or null when the address can be used. */
export const pageSlugProblem = (slug: string, design: Design, ignoreId?: string): string | null => {
  if (!slug) return "Give the page an address.";
  if (!PAGE_SLUG.test(slug) || slug.length > 40) return "Use lowercase letters, numbers and dashes.";
  if (RESERVED_PAGE_SLUGS.includes(slug)) return "That address is reserved.";
  if ((design.pages ?? []).some((p) => p.slug === slug && p.id !== ignoreId)) return "Another page already uses this address.";
  return null;
};

export const uniqueSlug = (base: string, design: Design) => {
  let s = slugify(base) || "page";
  if (RESERVED_PAGE_SLUGS.includes(s)) s = `${s}-page`;
  let n = 2; const root = s;
  while (pageSlugProblem(s, design)) s = `${root}-${n++}`;
  return s;
};

export const canAddPage = (d: Design) => (d.pages?.length ?? 0) < MAX_PAGES - 1;

export const createPage = (kind: PageKind, design: Design, b: PageBusiness): SitePage => {
  const st = PAGE_STARTERS.find((x) => x.kind === kind)!;
  return { id: `page-${Math.random().toString(36).slice(2, 8)}`, kind, title: st.title, slug: uniqueSlug(st.slug, design), sections: starterSections(kind, b) };
};

export const isPolicy = (p: SitePage) => ["privacy", "terms", "refunds", "shipping"].includes(p.kind);

/** Header links (visible non-policy pages, in order) and footer links (visible policy pages). */
export const siteNav = (d: Design) => {
  const visible = (d.pages ?? []).filter((p) => !p.hidden);
  return { header: visible.filter((p) => !isPolicy(p)), footer: visible.filter(isPolicy) };
};

/** Sections to show for a page: Home's own, or the page's wrapped in the site-wide header/footer. */
export const pageSections = (d: Design, pageSlug?: string | null, includeHidden = false): Section[] | null => {
  if (!pageSlug) return d.sections;
  const page = (d.pages ?? []).find((p) => p.slug === pageSlug && (includeHidden || !p.hidden));
  if (!page) return null;
  const header = d.sections.filter((s) => s.type === "header" || s.type === "announcement");
  const footer = d.sections.filter((s) => s.type === "footer");
  return [...header, ...page.sections, ...footer];
};
