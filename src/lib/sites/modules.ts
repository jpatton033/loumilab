import type { ModuleKey as ToolKey } from "@/lib/orders/industries";

/**
 * Loumilab Sites module registry. One list of business capabilities; the
 * database (sites_module_catalog / merchant_modules) holds availability and each
 * business's on/off state, and the sites_set_module RPC re-checks every rule here.
 */
export type SitesModuleKey =
  | "commerce" | "food" | "invoicing" | "analytics" | "crm" | "appointments"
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
  { key: "commerce", name: "Commerce", summary: "Products, cart, checkout, payments, pickup and order management.", dependsOn: [], tools: ["orders", "products", "payments"], sells: true },
  { key: "food", name: "Food & Ordering", summary: "Menus, scheduled ordering, pickup and delivery, tipping and prep summaries.", dependsOn: ["commerce"], tools: ["orders", "menu", "payments"], sells: true },
  { key: "invoicing", name: "Invoicing & Estimates", summary: "Services, job requests, estimates, invoices, deposits and payment links.", dependsOn: [], tools: ["jobs", "services", "schedule", "estimates"], sells: false },
  { key: "analytics", name: "Analytics", summary: "Visits, sales and activity for the modules you use.", dependsOn: [], tools: ["analytics"], sells: false },
  { key: "crm", name: "Customer Management", summary: "One customer list with tags, notes, history, import, export and merging.", dependsOn: [], tools: [], sells: false },
  { key: "appointments", name: "Appointments", summary: "Bookable services, weekly hours and a booking page with no double booking.", dependsOn: [], tools: ["bookings"], sells: false },
  { key: "marketing", name: "Marketing", summary: "Email campaigns, signup forms and promotions with consent built in.", dependsOn: ["crm"], tools: [], sells: false },
  { key: "automation", name: "Workflow Automation", summary: "When something happens, do the next step automatically.", dependsOn: [], tools: [], sells: false },
  { key: "documents", name: "Documents", summary: "Organize and share business documents.", dependsOn: [], tools: [], sells: false },
  { key: "security", name: "Cybersecurity", summary: "Website, domain and account security checks.", dependsOn: [], tools: [], sells: false },
];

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
  return { commerce: t === "food" || t === "store", food: t === "food", invoicing: true, analytics: true };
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
