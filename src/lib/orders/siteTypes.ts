/**
 * Loumilab Sites website experiences. A type only picks sensible starting
 * points (category list order, purchase options, starting design, suggested
 * sections). It never locks features: every category stays reachable.
 */
export type SiteTypeId = "store" | "food" | "business" | "creative";

export interface SiteType {
  id: SiteTypeId;
  name: string;
  tagline: string;
  examples: string;
  /** Industry group labels shown first for this type. */
  groups: string[];
  defaultIndustry: string;
  purchaseModels: string[];
  template: string;
  sections: string[];
}

export const SITE_TYPES: SiteType[] = [
  {
    id: "store", name: "Online Store", tagline: "Sell products with a cart and secure checkout.",
    examples: "Clothing, jewelry, beauty, handmade goods, merch",
    groups: ["Retail", "Other"], defaultIndustry: "retail", purchaseModels: ["products"], template: "retail",
    sections: ["Hero banner", "Featured products", "Brand story", "Image gallery", "Contact & policies"],
  },
  {
    id: "food", name: "Food & Ordering", tagline: "Menus, pickup, delivery and scheduled orders.",
    examples: "Home chefs, plate sales, bakeries, caterers, food trucks",
    groups: ["Food"], defaultIndustry: "food-catering", purchaseModels: ["products"], template: "food",
    sections: ["Hero banner", "Featured menu items", "Full menu", "Pickup & delivery", "Business hours", "About"],
  },
  {
    id: "business", name: "Business Website", tagline: "A professional site with services and quote requests — no payments needed.",
    examples: "Contractors, cleaners, barbers, consultants, auto services",
    groups: ["Home & Trade Services", "Personal Services", "Mobile Services", "Professional"],
    defaultIndustry: "professional", purchaseModels: ["services", "custom_quotes"], template: "home",
    sections: ["Professional hero", "Services overview", "About", "Testimonials", "Service areas", "Request a quote"],
  },
  {
    id: "creative", name: "Creative Website", tagline: "Portfolio-first, with optional prints or merch.",
    examples: "Artists, photographers, designers, musicians, writers",
    groups: ["Creative"], defaultIndustry: "photography", purchaseModels: ["services", "custom_quotes"], template: "minimal",
    sections: ["Editorial hero", "Featured work", "Portfolio gallery", "About the creator", "Contact"],
  },
];

export const findSiteType = (id?: string | null) => SITE_TYPES.find((t) => t.id === id) ?? null;

/** Best-guess type for merchants who set up before website types existed. */
export const siteTypeForIndustry = (slug?: string | null, groupLabel?: string | null): SiteTypeId => {
  if (groupLabel) {
    const byGroup = SITE_TYPES.find((t) => t.groups.includes(groupLabel) && t.id !== "store");
    if (byGroup) return byGroup.id;
  }
  if (slug === "retail" || slug === "other") return "store";
  return "food";
};

/** Groups for the chosen type first, then every other group (nothing is hidden). */
export const orderGroupsForType = <G extends { label: string }>(groups: G[], type: SiteType | null) => {
  if (!type) return { primary: groups, others: [] as G[] };
  return {
    primary: groups.filter((g) => type.groups.includes(g.label)),
    others: groups.filter((g) => !type.groups.includes(g.label)),
  };
};
