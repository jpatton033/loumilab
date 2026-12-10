import type { ModuleKey as ToolKey } from "@/lib/orders/industries";

/**
 * Loumilab Sites module registry. One list of business capabilities; the
 * database (sites_module_catalog / merchant_modules) holds availability and each
 * business's on/off state, and the sites_set_module RPC re-checks every rule here.
 */
export type SitesModuleKey =
  | "commerce" | "food" | "advanced_commerce" | "invoicing" | "analytics" | "advanced_analytics" | "crm" | "appointments"
  | "marketing" | "automation" | "documents" | "security";

export interface SitesModule {
  key: SitesModuleKey;
  name: string;
  summary: string;
  dependsOn: SitesModuleKey[];
  /** Dashboard tools this module adds. */
  tools: ToolKey[];
  /** Takes money from customers, so payouts must be connected. */
  sells: boolean;
}

export const SITES_MODULES: SitesModule[] = [
  { key: "commerce", name: "Basic Commerce", summary: "Products, cart, checkout, payments, pickup and order management.", dependsOn: [], tools: ["orders", "products", "payments"], sells: true },
  { key: "food", name: "Food & Ordering", summary: "Menus, scheduled ordering, pickup and delivery, tipping and prep summaries.", dependsOn: ["commerce"], tools: ["orders", "menu", "payments"], sells: true },
  { key: "advanced_commerce", name: "Advanced Commerce", summary: "Collections, discount codes, low-stock alerts and sales by product.", dependsOn: ["commerce"], tools: [], sells: false },
  { key: "crm", name: "CRM", summary: "Lead pipeline, follow-up dates and segments on top of your customer list.", dependsOn: [], tools: [], sells: false },
  { key: "appointments", name: "Appointments & Scheduling", summary: "Bookable services, weekly hours and a booking page with no double booking.", dependsOn: [], tools: ["bookings"], sells: false },
  { key: "invoicing", name: "Invoicing & Estimates", summary: "Services, job requests, estimates, invoices, deposits and payment links.", dependsOn: [], tools: ["jobs", "services", "schedule", "estimates"], sells: false },
  { key: "marketing", name: "Marketing", summary: "Signup forms, email campaigns to opted-in customers and promotions.", dependsOn: [], tools: [], sells: false },
  { key: "automation", name: "Workflow Automation", summary: "When something happens, do the next step automatically.", dependsOn: [], tools: [], sells: false },
  { key: "analytics", name: "Analytics", summary: "Visits, sales and activity for the modules you use.", dependsOn: [], tools: ["analytics"], sells: false },
  { key: "advanced_analytics", name: "Advanced Analytics", summary: "Trends over time, period comparisons and CSV exports.", dependsOn: ["analytics"], tools: [], sells: false },
  { key: "documents", name: "Documents", summary: "Store business files and share them with customers through expiring links.", dependsOn: [], tools: [], sells: false },
  { key: "security", name: "Cybersecurity", summary: "Domain, email and website security checks with a plain-language report.", dependsOn: [], tools: [], sells: false },
];

/** Monthly price in cents (mirrors MODULE_PRICES in _shared/sitesPlans.ts). */
export { MODULE_PRICES, isPaidModule } from "../../../supabase/functions/_shared/sitesPlans";

/** Add-ons with their own workspace at /sites/dashboard/addons/:key. */
export const ADDON_SCREENS: SitesModuleKey[] = ["marketing", "documents", "automation", "security", "crm", "advanced_commerce", "advanced_analytics"];

/** Always-available tools, part of the core platform. */
export const CORE_TOOLS: ToolKey[] = ["customers"];

export type ModuleState = Partial<Record<SitesModuleKey, boolean>>;
export type Availability = Partial<Record<SitesModuleKey, "available" | "coming_soon">>;

export const findModule = (k: SitesModuleKey) => SITES_MODULES.find((m) => m.key === k)!;

/** Mirrors sites_set_module. Returns a reason when the change isn't allowed. */
export const canToggle = (key: SitesModuleKey, enable: boolean, state: ModuleState, avail: Availability): string | null => {
  if (enable && avail[key] !== "available") return "Coming soon";
  if (enable) {
    const missing = findModule(key).dependsOn.filter((d) => !state[d]);
    if (missing.length) return `Turn on ${missing.map((d) => findModule(d).name).join(", ")} first`;
  } else {
    const needed = SITES_MODULES.filter((m) => state[m.key] && m.dependsOn.includes(key));
    if (needed.length) return `Turn off ${needed.map((m) => m.name).join(", ")} first`;
  }
  return null;
};

/** Starting modules for a website type (mirrors the sites_default_modules trigger). */
export const defaultsForSiteType = (siteType?: string | null): ModuleState => {
  const t = siteType ?? "food";
  return { commerce: t === "food" || t === "store", food: t === "food", analytics: true };
};

/** Dashboard tools to show, in the industry's order, limited to enabled modules. */
export const activeTools = (industryTools: ToolKey[], state: ModuleState): ToolKey[] => {
  const allowed = new Set<ToolKey>(CORE_TOOLS);
  for (const m of SITES_MODULES) if (state[m.key]) m.tools.forEach((t) => allowed.add(t));
  const tools = industryTools.filter((t) => allowed.has(t));
  // Module-only tools (not tied to an industry) appear whenever their module is on.
  if (state.appointments && !tools.includes("bookings")) tools.push("bookings");
  return tools;
};

export const sellsAnything = (state: ModuleState) => SITES_MODULES.some((m) => m.sells && state[m.key]);
