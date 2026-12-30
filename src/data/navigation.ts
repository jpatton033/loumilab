import { productGroups } from "@/data/products";

export interface NavLinkItem { label: string; menuLabel?: string; to: string; desc?: string; external?: boolean }
export interface NavGroup { label: string; items: NavLinkItem[] }
export interface NavMenu { id: string; label: string; match: string[]; groups: NavGroup[]; footer?: NavLinkItem }

/** Single source for the header dropdowns and the footer columns. */
export const navMenus: NavMenu[] = [
  {
    id: "solutions",
    label: "Solutions",
    match: ["/services", "/how-we-work", "/work"],
    groups: [
      {
        label: "Start here",
        items: [
          { label: "Business Email", to: "/services/business-email", desc: "Email on your own domain, set up for you." },
          { label: "Domains", to: "/services/domains", desc: "Find, connect and manage your domain." },
          { label: "Workflow Optimization", to: "/services/workflow-optimization", desc: "Turn scattered tasks into one process." },
          { label: "Project Assessment", to: "/studio/assessment", desc: "Tell us about your project in a few minutes." },
        ],
      },
      {
        label: "Technology Studio",
        items: [
          { label: "Website Development", to: "/services/website-development", desc: "Fast, clear websites built to convert." },
          { label: "Custom Software", to: "/services/custom-software", desc: "Web apps and platforms around how you work." },
          { label: "Workflow Optimization", to: "/services/workflow-optimization", desc: "Smarter software, less unnecessary AI." },
          { label: "AI & Automation", to: "/services/ai-automation", desc: "Remove repetitive work with practical AI." },
          { label: "Cybersecurity", to: "/services/cybersecurity", desc: "Reviews, hardening and secure-by-default builds." },
        ],
      },
      {
        label: "Managed Business Technology",
        items: [
          { label: "Business Email Setup & Management", to: "/services/business-email", desc: "Professional email on your own domain." },
          { label: "Domain Setup & Management", to: "/services/domains", desc: "Domains, DNS and records, set up properly." },
        ],
      },
    ],
    footer: { label: "All solutions", to: "/services" },
  },
  {
    id: "products",
    label: "Products",
    match: ["/products", "/sites"],
    groups: productGroups.map((g) => ({
      label: g.label,
      items: g.items.filter((p) => p.href !== "/sites/tools").map((p) => ({ label: p.name, to: p.href, desc: p.short ?? p.tagline, external: p.external })),
    })).filter((g) => g.items.length > 0),
    footer: { label: "View all products", to: "/products" },
  },
  {
    id: "resources",
    label: "Resources",
    match: ["/resources", "/the-dot"],
    groups: [
      {
        label: "Learn",
        items: [
          { label: "Knowledge Center", to: "/resources", desc: "Practical guides on technology and growth." },
          { label: "Free Business Tools", to: "/sites/tools", desc: "Pricing calculators and more. No sign-up." },
          { label: "The Dot.", menuLabel: "The Dot. Newsletter", to: "/the-dot", desc: "Ideas, technology and what's next — twice a month by email." },
        ],
      },
    ],
  },
];

export const navDirectLinks: NavLinkItem[] = [{ label: "Spaces", to: "/spaces" }, { label: "Senti", to: "/senti" }, { label: "About", to: "/about" }];

export const footerCompany: NavLinkItem[] = [
  { label: "About", to: "/about" },
  { label: "Selected Work", to: "/work" },
  { label: "How We Work", to: "/how-we-work" },
  { label: "Contact", to: "/contact" },
];
