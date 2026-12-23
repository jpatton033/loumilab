import {
  AtSign, BadgeCheck, BadgePercent, BookOpen, ClipboardList, Dot, FileClock, FlaskConical, GitCompareArrows, Globe, Inbox,
  LayoutDashboard, LifeBuoy, Mail, MapPinned, Puzzle, ScrollText, Send, ServerCog, ShoppingBag,
  SlidersHorizontal, Sparkles, Store, Tags, UserCog, Users, Wrench, type LucideIcon,
} from "lucide-react";
import type { AdminCounts } from "@/lib/admin/queries";
import type { NavGroupDef, NavItemDef } from "@/lib/admin/navLayout";

export interface AdminNavItem extends NavItemDef {
  icon: LucideIcon;
  /** Extra path prefixes that should mark this item active. */
  match?: string[];
  badge?: (counts?: AdminCounts) => string | number | undefined;
  tag?: string;
}

/** Default groups. `section` renders a shared heading above consecutive groups (e.g. Products). */
export const adminNavGroups: NavGroupDef[] = [
  { id: "workspace", label: "Workspace" },
  { id: "sites", label: "Loumilab Sites", section: "Products" },
  { id: "spaces", label: "Spaces", section: "Products" },
  { id: "senti", label: "Senti", section: "Products" },
  { id: "studio", label: "Studio" },
  { id: "managed", label: "Managed Services" },
  { id: "support", label: "Customer Support" },
  { id: "content", label: "Content & Publishing" },
  { id: "comms", label: "Communications" },
  { id: "operations", label: "Operations" },
  { id: "governance", label: "Governance" },
];

/** The single registry of admin pages. Ids are stable: never rename them (saved layouts reference them). */
export const adminNavItems: AdminNavItem[] = [
  { id: "overview", title: "Overview", url: "/admin/overview", icon: LayoutDashboard, group: "workspace", keywords: ["home", "dashboard"] },
  { id: "inquiries", title: "Inquiries", url: "/admin/inquiries", icon: Inbox, group: "workspace", keywords: ["contact", "leads", "messages"], badge: (c) => (c?.inquiriesNew ? c.inquiriesNew : undefined) },

  { id: "sites.overview", title: "Overview", url: "/admin/orders", icon: ShoppingBag, group: "sites", keywords: ["sites", "orders", "activity", "stores"] },
  { id: "sites.merchants", title: "Merchants & Contacts", url: "/admin/merchants", icon: Users, group: "sites", keywords: ["merchant", "customers", "people", "accounts"] },
  { id: "sites.plans", title: "Plans & Pricing", url: "/admin/plans", icon: Tags, group: "sites", keywords: ["fees", "pricing", "trials", "subscription"] },
  { id: "sites.modules", title: "Modules", url: "/admin/sites-modules", icon: Puzzle, group: "sites", keywords: ["add-ons", "addons"] },
  { id: "sites.experiments", title: "Experiments", url: "/admin/sites-experiments", icon: GitCompareArrows, group: "sites", keywords: ["analytics", "a/b", "ab test", "split test", "hero", "conversion"] },
  { id: "sites.promotions", title: "Promotions", url: "/admin/promotions", icon: BadgePercent, group: "sites", keywords: ["discount", "promo"] },
  { id: "sites.industries", title: "Industries", url: "/admin/industries", icon: Store, group: "sites", keywords: ["categories"] },
  { id: "sites.local", title: "Local Importer", url: "/admin/local-importer", icon: MapPinned, group: "sites", keywords: ["local", "listings", "claims"] },

  { id: "spaces.operations", title: "Operations", url: "/admin/spaces-operations", icon: ServerCog, group: "spaces", keywords: ["spaces", "apps", "reports", "suspend"] },
  { id: "spaces.official", title: "Official Projects", url: "/admin/spaces-official", icon: BadgeCheck, group: "spaces", keywords: ["spaces", "verified"] },
  { id: "spaces.legal", title: "Legal Agreements", url: "/admin/spaces-legal", icon: ScrollText, group: "spaces", keywords: ["spaces", "terms", "agreement"] },

  { id: "senti", title: "Senti", url: "/admin/senti", icon: FlaskConical, group: "senti", keywords: ["research", "dataset", "model"] },

  { id: "studio.assessments", title: "Project Assessments", url: "/admin/studio/assessments", icon: ClipboardList, group: "studio", keywords: ["studio", "assessment", "discovery", "leads", "project"], badge: (c) => (c?.studioNew ? c.studioNew : undefined) },

  { id: "managed.email", title: "Business Email", url: "/admin/email-setup", icon: AtSign, group: "managed", keywords: ["email setup", "mailbox"] },
  { id: "managed.domains", title: "Domains", url: "/admin/domains", icon: Globe, group: "managed", keywords: ["dns", "domain"] },
  { id: "managed.custom", title: "Custom Projects", url: "/admin/custom-projects", icon: Wrench, group: "managed", keywords: ["custom software", "quote"] },

  { id: "support.helpdesk", title: "Help Desk", url: "/admin/support", icon: LifeBuoy, group: "support", requires: "support", match: ["/admin/support/"], keywords: ["tickets", "support"] },
  { id: "support.team", title: "Support Team", url: "/admin/support-team", icon: UserCog, group: "support", requires: "support", keywords: ["staff"] },

  { id: "content.kc", title: "Knowledge Center", url: "/admin/knowledge", icon: BookOpen, group: "content", match: ["/admin/knowledge"], keywords: ["article", "articles", "resources", "blog"] },
  { id: "content.dot", title: "The Dot.", url: "/admin/the-dot", icon: Dot, group: "content", match: ["/admin/the-dot"], keywords: ["issue", "newsletter"] },
  { id: "content.hero", title: "Hero Showcase", url: "/admin/hero", icon: Sparkles, group: "content", keywords: ["homepage"] },
  { id: "content.newsletter", title: "Newsletter", url: "/admin/newsletter", icon: Mail, group: "content", keywords: ["subscribers"] },

  { id: "comms.mail", title: "Loumilab Mail", url: "/admin/mail", icon: Send, group: "comms", keywords: ["email", "compose", "send"] },

  { id: "ops.brief", title: "Daily Brief", url: "/admin/reports/daily-brief", icon: FileClock, group: "operations", keywords: ["report"] },
  { id: "ops.briefSettings", title: "Brief Settings", url: "/admin/settings/daily-brief", icon: SlidersHorizontal, group: "operations", keywords: ["report settings"] },

  { id: "gov.audit", title: "Audit Log", url: "/admin/audit-log", icon: ScrollText, group: "governance", keywords: ["history", "security", "log"] },
];
