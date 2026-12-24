// One manifest for every static public route's search metadata.
// Read by SEOHead (browser), scripts/prerender-heads.ts (raw HTML) and scripts/generate-sitemap.ts.
// Keep this file free of imports so the build scripts can load it directly.

export interface SeoRoute {
  /** Short name used in breadcrumbs. */
  name: string;
  title: string;
  description: string;
  /** Kept out of search results and out of the sitemap. */
  noindex?: boolean;
}

const cmp = (n: string): SeoRoute => ({
  name: `vs. ${n}`,
  title: `Loumilab Sites vs. ${n}: Pricing & Features Compared`,
  description: `Compare Loumilab Sites and ${n}: monthly price, platform fees, websites, online ordering, scheduling and support for small businesses.`,
});

export const SEO_ROUTES: Record<string, SeoRoute> = {
  "/": { name: "Home", title: "Loumilab — Software, Digital Infrastructure & Business Technology", description: "Loumilab develops software, digital infrastructure and technology designed to help people and businesses build, operate and grow." },

  "/services": { name: "Services", title: "Technology & Software Development Services | Loumilab", description: "Website and product design, SaaS and web app development, workflow automation, AI and cybersecurity consulting — delivered end to end by one senior Loumilab team." },
  "/services/website-development": { name: "Website Development", title: "Website Development for Businesses | Loumilab", description: "Loumilab designs and builds fast, accessible business websites that explain what you do clearly and turn visitors into inquiries and customers." },
  "/services/custom-software": { name: "Custom Software", title: "Custom Software & Web App Development | Loumilab", description: "Loumilab builds custom web applications, portals and internal tools around how your business actually works — designed, built and secured by one team." },
  "/services/ai-automation": { name: "AI & Automation", title: "AI & Workflow Automation for Businesses | Loumilab", description: "Loumilab adds practical AI and workflow automation that removes repetitive work, with people in control." },
  "/services/workflow-optimization": { name: "Workflow Optimization", title: "Workflow Optimization & Custom Software Solutions | Loumilab", description: "Loumilab builds and optimizes business software to streamline workflows, reduce repetitive tasks, and minimize unnecessary AI dependence." },
  "/services/cybersecurity": { name: "Cybersecurity", title: "Cybersecurity Reviews & Secure Development | Loumilab", description: "Loumilab helps businesses find and fix security gaps: application reviews, access hardening, secure configuration and secure-by-default development." },
  "/services/domains": { name: "Domains", title: "Domain Setup & DNS Management | Loumilab", description: "Loumilab sets up and manages your business domain with established registrars: DNS, email records and website connections, done properly." },
  "/services/business-email": { name: "Business Email", title: "Business Email & Domain Setup Services | Loumilab", description: "Get professional business email and domain setup with Loumilab. We handle initial purchasing, configuration, security, and account handoff." },

  "/how-we-work": { name: "How We Work", title: "How We Work: From Idea to Launch | Loumilab", description: "Discovery, design, build, security, launch and growth — how Loumilab takes digital products from first idea to a secure, maintainable launch and beyond." },
  "/products": { name: "Products", title: "Products Built by Loumilab: Sites, Local, Spaces & Vurtti", description: "Products built by Loumilab: Sites for business websites and online stores, Local for food discovery, Spaces for app hosting, and Vurtti for compliance teams." },
  "/work": { name: "Work", title: "Selected Work & Digital Products | Loumilab", description: "Selected websites, software platforms and digital products designed, built and secured by Loumilab — real projects, the problems they solved, and their results." },
  "/about": { name: "About", title: "About Loumilab | Technology Studio", description: "Loumilab is a senior technology studio that designs, builds, launches and secures digital products for businesses — and builds its own, like Loumilab Sites and Spaces." },
  "/contact": { name: "Contact", title: "Contact Loumilab | Start a Technology Project", description: "Tell Loumilab about your website, software product, automation or cybersecurity project. Share your goals and timeline — we reply to every inquiry within 24 hours." },
  "/studio/assessment": { name: "Project Assessment", title: "Project Assessment | Loumilab Studio", description: "Tell Loumilab about your business, your challenges and what you want to accomplish. A short project assessment, about 3–5 minutes, with no commitment." },
  "/custom": { name: "Custom Solutions", title: "Custom Software & Solutions — Tell Us What You Need | Loumilab", description: "Custom software, SaaS, websites, integrations, automation and practical AI from Loumilab. Describe the idea or problem — no specification needed, and no commitment." },
  "/resources": { name: "Knowledge Center", title: "Technology, Business & Security Resources | Loumilab", description: "Practical guides from Loumilab on websites, AI, cybersecurity, online ordering and business growth — written for owners and teams building with technology." },
  "/the-dot": { name: "The Dot. Newsletter", title: "The Dot. Newsletter | A Loumilab Brief", description: "The Dot. Newsletter is a brief from Loumilab on the ideas, technology and shifts shaping how businesses work, build and grow — what matters, why, and what to watch next." },

  "/sites": { name: "Loumilab Sites", title: "Loumilab Sites — Free Website Builder & Online Store", description: "Build a free website or online store with Loumilab Sites. Add ordering, booking and business tools as you grow, with 0% Loumilab platform fees on every plan." },
  "/sites/get-started": { name: "Get Started", title: "Get Started Free | Loumilab Sites", description: "Create your Loumilab Sites website in a few guided steps: pick a site type, add your details and publish. Turn on payments whenever you're ready. Free to start, no card." },
  "/sites/pricing": { name: "Pricing", title: "Loumilab Sites Pricing — Free, Plus $15, Pro $29", description: "Loumilab Sites: Free forever, Plus $15/month and Pro $29/month, 20% off yearly, and a 7-day free trial of Plus or Pro. 0% Loumilab platform fees." },
  "/sites/themes": { name: "Themes", title: "Website Themes | Loumilab Sites", description: "Six Loumilab Sites themes — Essential, Editorial, Studio, Local, Signature and Expressive. Each changes layout, not just color, and keeps your content when you switch." },
  "/sites/compare/square": cmp("Square"),
  "/sites/compare/shopify": cmp("Shopify"),
  "/sites/compare/toast": cmp("Toast"),
  "/sites/tools": { name: "Business Tools", title: "Free Business Tools for Food Sellers | Loumilab Sites", description: "Free business tools from Loumilab Sites to help you price, plan and grow — starting with a food cost calculator for home chefs, caterers, bakers and food trucks." },
  "/sites/tools/food-pricing-calculator": { name: "Food Cost Calculator", title: "Free Food Cost Calculator for Catering & Recipes | Loumilab", description: "Free food cost calculator: work out cost per serving, portion, plate or catering tray, add packaging and a buffer, then price by profit margin. No sign-up." },
  "/sites/local": { name: "Loumilab Local", title: "Loumilab Local | Discover Local Food Businesses Near You", description: "Discover home chefs, bakers, meal-prep cooks, caterers, food trucks and pop-ups near you on Loumilab Local. Free to browse, no account needed, order in a few taps." },
  "/sites/local/join": { name: "List Your Business", title: "List Your Food Business Free | Loumilab Local", description: "Get discovered by nearby customers for free. List your home kitchen, bakery, catering business or food truck on Loumilab Local in minutes, with no payment setup needed." },

  "/spaces": { name: "Loumilab Spaces", title: "Loumilab Spaces | Innovation can originate anywhere", description: "Spaces is software deployment, distribution and governance infrastructure from Loumilab. The freedom to build. The infrastructure to govern. Free during the beta." },
  "/spaces/specification": { name: "Specification", title: "Spaces App Specification | Loumilab Spaces", description: "spaces.json, spaces.schema.json and SPACES.md: an open, portable way to describe static web apps. Download the starter kit." },
  "/spaces/guide": { name: "Guide", title: "Deploy a Static Application | Loumilab Spaces Guide", description: "Prepare a compiled static ZIP, create a workspace, deploy, review and share an application with Loumilab Spaces. Learn the current beta limits." },
  "/spaces/pricing": { name: "Pricing", title: "Pricing | Loumilab Spaces", description: "Loumilab Spaces is free during the beta. See what is included." },
  "/spaces/library": { name: "Library", title: "Spaces Library | Loumilab", description: "Discover intentionally shared Spaces applications and try static sample tools.", noindex: true },

  "/senti": { name: "Senti", title: "Senti by Loumilab | Experimental Research Initiative", description: "Senti is a Loumilab research initiative exploring how language, history, culture and world events connect across time." },
  "/senti/lab": { name: "Lab", title: "Senti Lab | Senti by Loumilab", description: "Try Senti's research engine: paste short text, see the people, things and links it finds, and correct them, with evidence for every step." },
  "/senti/research": { name: "Research", title: "Research | Senti by Loumilab", description: "How Senti approaches Date Intelligence, the World Events Index, Context Lens and relational memory: what is operational, experimental and planned." },
  "/senti/updates": { name: "Updates", title: "Updates | Senti by Loumilab", description: "Senti research progress: what was built, experiment results, and the challenges that remain open." },

  "/orders/terms": { name: "Terms", title: "Loumilab Sites Terms & Conditions | Loumilab", description: "The terms that apply to merchants and customers using Loumilab Sites storefronts, ordering, payments, messaging and payouts." },
  "/orders/privacy": { name: "Privacy", title: "Loumilab Sites Privacy Policy | Loumilab", description: "How Loumilab Sites collects, uses and protects merchant and customer information, including orders, payments and order messaging." },
};

/** Old Orders marketing addresses and the page that replaced each one. */
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/orders": "/sites",
  "/orders/get-started": "/sites/get-started",
  "/orders/pricing": "/sites/pricing",
  "/orders/custom": "/custom",
  "/orders/tools": "/sites/tools",
  "/orders/tools/food-pricing-calculator": "/sites/tools/food-pricing-calculator",
  "/orders/compare/square": "/sites/compare/square",
  "/orders/compare/shopify": "/sites/compare/shopify",
  "/orders/compare/toast": "/sites/compare/toast",
  "/orders/local": "/sites/local",
  "/orders/local/join": "/sites/local/join",
};

const trim = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

export const seoRoute = (path: string): SeoRoute | undefined => SEO_ROUTES[trim(path)];

/** Where an old /orders address now lives; unknown ones keep the rest of their path under /sites. */
export const legacyTarget = (pathname: string): string => {
  const p = trim(pathname);
  return LEGACY_REDIRECTS[p] ?? p.replace(/^\/orders(?=\/|$)/, "/sites");
};

/** Home → each parent page in the manifest → this page. */
export const routeCrumbs = (path: string, selfName?: string): { name: string; path: string }[] => {
  const p = trim(path);
  const out = [{ name: "Home", path: "/" }];
  if (p === "/") return out;
  const parts = p.split("/").filter(Boolean);
  for (let i = 1; i < parts.length; i++) {
    const parent = `/${parts.slice(0, i).join("/")}`;
    if (SEO_ROUTES[parent]) out.push({ name: SEO_ROUTES[parent].name, path: parent });
  }
  out.push({ name: selfName ?? SEO_ROUTES[p]?.name ?? p, path: p });
  return out;
};
