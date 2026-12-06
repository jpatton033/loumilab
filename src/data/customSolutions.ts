/** Single source for custom-solutions copy, categories and page contexts. */
export const CUSTOM_CATEGORIES = [
  "Custom website", "Custom website functionality", "Custom business module", "Custom software",
  "SaaS development", "Internal business application", "Customer portal", "API development",
  "Software integration", "Workflow automation", "Existing software enhancement", "AI implementation",
  "Deployment assistance", "Ongoing maintenance", "Other",
] as const;
export type CustomCategory = (typeof CUSTOM_CATEGORIES)[number];

export interface CustomContext {
  page: string;
  product: "loumilab" | "sites" | "spaces" | "services";
  module?: string;
  category: CustomCategory;
  kind?: "custom_development" | "integration" | "managed_service";
  title: string;
  body: string;
  cta: string;
  enabled?: boolean;
}

export const CUSTOM_CONTEXTS = {
  home: { page: "/", product: "loumilab", category: "Custom software", title: "If it doesn't exist, let's build it.", body: "From specialized business applications and internal tools to custom SaaS platforms and connected systems, we develop software around what you're trying to accomplish.", cta: "Tell us what you're building" },
  sites_home: { page: "/sites", product: "sites", category: "Custom business module", title: "Custom when needed.", body: "Start with a website. Connect the business tools you need. When your business requires something different, we can help build it.", cta: "Explore custom functionality" },
  sites_pricing: { page: "/sites/pricing", product: "sites", category: "Custom website functionality", title: "Beyond the plans.", body: "Need specialized functionality, a custom integration or an entirely new application? Let's build around your requirements.", cta: "Discuss your requirements" },
  sites_themes: { page: "/sites/themes", product: "sites", category: "Custom website", title: "Beyond the template.", body: "Need a different design, specialized functionality or a website experience that doesn't fit an existing theme? We can help.", cta: "Request a custom website" },
  module_crm: { page: "/sites", product: "sites", module: "crm", category: "Custom business module", title: "CRM", body: "Need a customer management process designed around your industry?", cta: "Ask about custom CRM" },
  module_appointments: { page: "/sites", product: "sites", module: "appointments", category: "Custom business module", title: "Appointments", body: "Need specialized scheduling, availability or booking functionality?", cta: "Ask about custom scheduling" },
  module_commerce: { page: "/sites", product: "sites", module: "commerce", category: "Custom business module", title: "Commerce", body: "Need custom product configurations, ordering workflows or integrations?", cta: "Ask about custom commerce" },
  module_invoicing: { page: "/sites", product: "sites", module: "invoicing", category: "Custom business module", title: "Invoicing", body: "Need specialized billing or approval workflows?", cta: "Ask about custom billing" },
  module_automation: { page: "/sites", product: "sites", module: "automation", category: "Workflow automation", title: "Workflow Automation", body: "Need to connect systems or automate a process beyond what's offered today?", cta: "Ask about automation" },
  module_center: { page: "/sites/dashboard/modules", product: "sites", category: "Custom business module", title: "Missing something?", body: "Tell us what your business needs. We can explore building a custom solution or introducing it as a future module.", cta: "Request custom development" },
  site_studio: { page: "/sites/builder", product: "sites", category: "Custom website functionality", title: "Need something custom?", body: "Request specialized website functionality, design assistance or an integration.", cta: "Need something custom?" },
  studio: { page: "/services", product: "loumilab", category: "Custom software", title: "Built around what makes you different.", body: "We help businesses turn ideas, operational challenges and specialized requirements into useful software.", cta: "Tell us what you're building" },
  spaces: { page: "/spaces", product: "spaces", category: "Deployment assistance", title: "Have an idea, but need help building it?", body: "Whether you're developing an internal tool, a custom application or a new software product, Loumilab can help you explore development and deployment options.", cta: "Explore development assistance" },
  workflow: { page: "/services/workflow-optimization", product: "services", category: "Workflow automation", kind: "integration", title: "Sometimes the solution isn't another subscription.", body: "Improve the systems you already use, connect disconnected tools or develop software around the way your business operates.", cta: "Tell us what you're trying to fix" },
  managed: { page: "/services/domains", product: "services", category: "Software integration", kind: "managed_service", title: "Need a custom configuration?", body: "Email integrations, domain and website configuration or a custom deployment setup are scoped separately from standard managed service fees.", cta: "Describe your setup" },
} satisfies Record<string, CustomContext>;

export type CustomContextKey = keyof typeof CUSTOM_CONTEXTS;

/** Only allowlisted context keys are accepted from the URL. */
export const resolveCustomContext = (raw: string | null | undefined): CustomContextKey | null =>
  raw && Object.prototype.hasOwnProperty.call(CUSTOM_CONTEXTS, raw) ? (raw as CustomContextKey) : null;

export const customHref = (key: CustomContextKey) => `/custom?from=${key}`;

/** Non-sensitive analytics context: never descriptions, names or emails. */
export const customAnalyticsContext = (key: CustomContextKey) => {
  const c: CustomContext = CUSTOM_CONTEXTS[key];
  return { source: key, product: c.product, module: c.module ?? "none", category: c.category };
};

export const STUDIO_CAPABILITIES = [
  ["Custom Software", "Internal tools, customer portals, business applications and specialized systems."],
  ["SaaS Development", "Subscription-based software products, multi-tenant applications and commercial software platforms."],
  ["Custom Websites & Functionality", "Specialized websites, advanced features and custom Sites modules."],
  ["Integrations & Automation", "API development, connected systems and custom business workflows."],
  ["Existing Software Enhancement", "Improve functionality, performance, usability and operational efficiency."],
  ["Practical AI Implementation", "Useful AI capabilities, without unnecessary complexity or resource use."],
  ["Deployment & Maintenance", "Appropriately scoped deployment, infrastructure support and ongoing maintenance."],
] as const;

export const HOME_HIGHLIGHTS = ["Custom software", "SaaS development", "Business applications", "Integrations", "Workflow automation", "Existing software enhancements"];
export const SITES_CUSTOM_EXAMPLES = ["Specialized website functionality", "Custom business modules", "Industry-specific tools", "Customer portals", "Software integrations", "Custom applications"];
export const WORKFLOW_OUTCOMES = ["Reduced repetitive work", "Better-connected systems", "Improved information management", "Fewer unnecessary software dependencies", "Specialized business applications", "More efficient AI implementation"];
