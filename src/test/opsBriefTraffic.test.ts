import { describe, expect, it } from "vitest";
import { websiteTrafficCollector } from "../../supabase/functions/_shared/ops-brief/collectors/traffic";
import { merchantsCollector } from "../../supabase/functions/_shared/ops-brief/collectors/merchants";
import { knowledgeCollector } from "../../supabase/functions/_shared/ops-brief/collectors/knowledge";
import { leadsCollector } from "../../supabase/functions/_shared/ops-brief/collectors/leads";
import type { CollectorContext } from "../../supabase/functions/_shared/ops-brief/types";
import { classifyVisitSource } from "@/lib/tracking/siteViews";

function mockDb(tables: Record<string, unknown[]>) {
  return {
    from: (table: string) => {
      const rows = tables[table] ?? [];
      const res = { data: rows, error: null };
      const q: Record<string, unknown> = {
        select: () => q,
        gte: () => q,
        lt: () => q,
        order: () => q,
        limit: () => Promise.resolve(res),
        then: (resolve: (v: typeof res) => void) => Promise.resolve(res).then(resolve),
      };
      return q;
    },
  };
}

function makeCtx(tables: Record<string, unknown[]>): CollectorContext {
  return {
    db: mockDb(tables),
    settings: {
      id: "test", enabled: true, delivery_hour: 8, delivery_minute: 0,
      timezone: "UTC", recipients: [], reporting_window: "previous_calendar_day",
      custom_window_hours: 24, sections: {}, modules: {}, thresholds: {}, immediate_alerts: {},
    },
    now: new Date("2026-11-02T13:31:00Z"), // Monday
    window: { start: new Date("2026-11-01T00:00:00Z"), end: new Date("2026-11-02T00:00:00Z"), label: "Yesterday" },
    previous: { start: new Date("2026-10-31T00:00:00Z"), end: new Date("2026-11-01T00:00:00Z") },
    baselineStart: new Date("2026-10-26T00:00:00Z"), monthStart: new Date("2026-11-01T00:00:00Z"),
    actions: [], changes: [], watch: [], health: [],
  };
}

async function collect(paths: string[], previousPaths: string[] = [], extraTables: Record<string, unknown[]> = {}) {
  const data = [
    ...paths.map((path, i) => ({ path, session_id: `current-${i}`, created_at: "2026-11-01T12:00:00Z", referrer_source: "direct", device: "desktop" })),
    ...previousPaths.map((path, i) => ({ path, session_id: `previous-${i}`, created_at: "2026-10-31T12:00:00Z", referrer_source: "direct", device: "desktop" })),
  ];
  return websiteTrafficCollector.collect(makeCtx({ site_page_views: data, ...extraTables }));
}

describe("The Dot. brief traffic", () => {
  it("excludes unsubscribe and non-content pages from daily newsletter totals without changing website totals", async () => {
    const section = await collect(["/the-dot", "/the-dot/issue/hello", "/the-dot/unsubscribe?token=example", "/the-dot/other"]);
    expect(section.metrics?.find(m => m.label === "Page views")?.value).toBe("4");
    expect(section.metrics?.find(m => m.label === "The Dot. Newsletter views")?.value).toBe("2");
    expect(section.rows?.find(r => r.label === "The Dot. Newsletter visits")?.value).toBe("2");
    expect(section.rows?.find(r => r.label === "The Dot. Newsletter hub vs issues")?.value).toBe("1 hub · 1 issues");
  });

  it("groups real issues by slug after stripping query, fragment and trailing slash", async () => {
    const section = await collect(["/the-dot/issue/hello", "/the-dot/issue/hello/?utm_source=email", "/the-dot/issue/hello#story", "/the-dot/?source=email", "/the-dot/issue/", "/the-dot/issue/hello/extra"]);
    expect(section.rows?.find(r => r.label === "The Dot. Newsletter top issues")?.value).toBe("hello (3)");
    expect(section.metrics?.find(m => m.label === "The Dot. Newsletter views")?.value).toBe("4");
  });

  it("excludes unsubscribes from previous-period comparisons and Monday weekly totals", async () => {
    const section = await collect(["/the-dot/issue/hello", "/the-dot/unsubscribe"], ["/the-dot/issue/earlier", "/the-dot/unsubscribe"]);
    expect(section.metrics?.find(m => m.label === "The Dot. Newsletter views")?.delta).toBe(0);
    expect(section.rows?.find(r => r.label === "7-day The Dot. Newsletter views")?.value).toBe("2 (new vs prior week)");
    expect(section.rows?.find(r => r.label === "7-day The Dot. Newsletter visits")?.value).toBe("2 (new)");
    expect(section.rows?.find(r => r.label === "7-day The Dot. Newsletter top issues")?.value).toBe("hello (1), earlier (1)");
  });

  it("reports no newsletter reads when only unsubscribe pages were visited", async () => {
    const section = await collect(["/the-dot/unsubscribe", "/the-dot/unsubscribe/?token=example"]);
    expect(section.metrics?.find(m => m.label === "The Dot. Newsletter views")?.value).toBe("0");
    expect(section.rows?.find(r => r.label === "The Dot. Newsletter")?.value).toBe("No The Dot. Newsletter views in this period.");
    expect(section.rows?.find(r => r.label === "7-day The Dot. Newsletter top issues")?.value).toBe("—");
  });
});

describe("Daily brief growth, funnels, sign-ups and newsletter details", () => {
  it("tracks /sites and /orders in the daily Sites funnel and reports per-source bounce rate", async () => {
    const views = [
      { path: "/sites", session_id: "s1", created_at: "2026-11-01T10:00:00Z", referrer_source: "instagram", device: "mobile" },
      { path: "/sites/get-started", session_id: "s1", created_at: "2026-11-01T10:01:00Z", referrer_source: "instagram", device: "mobile" },
      { path: "/sites", session_id: "s2", created_at: "2026-11-01T11:00:00Z", referrer_source: "instagram", device: "mobile" },
      { path: "/services/business-email", session_id: "s3", created_at: "2026-11-01T12:00:00Z", referrer_source: "direct", device: "desktop" },
      { path: "/services/business-email/start", session_id: "s3", created_at: "2026-11-01T12:02:00Z", referrer_source: "direct", device: "desktop" },
      { path: "/studio/assessment", session_id: "s4", created_at: "2026-11-01T13:00:00Z", referrer_source: "google", device: "desktop" },
      { path: "/spaces", session_id: "s5", created_at: "2026-11-01T14:00:00Z", referrer_source: "direct", device: "desktop" },
    ];
    const ctx = makeCtx({
      site_page_views: views,
      merchants: [{ created_at: "2026-11-01T10:05:00Z" }],
      email_setup_requests: [{ created_at: "2026-11-01T12:10:00Z" }],
      studio_assessments: [{ created_at: "2026-11-01T13:15:00Z" }],
      spaces_apps: [{ created_at: "2026-11-01T14:20:00Z" }],
    });
    const section = await websiteTrafficCollector.collect(ctx);
    expect(section.rows?.find(r => r.label === "Top sources")?.value).toContain("instagram (2, 50% single-page)");
    expect(section.rows?.find(r => r.label === "Sites funnel")?.value).toBe("2 saw Sites → 1 opened Get Started → 1 signed up");
    expect(section.rows?.find(r => r.label === "Business Email funnel")?.value).toBe("1 saw page → 1 opened Start → 1 requested");
    expect(section.rows?.find(r => r.label === "Studio Assessment funnel")?.value).toBe("1 visited → 1 submitted");
    expect(section.rows?.find(r => r.label === "Spaces activity")?.value).toBe("1 visited → 1 new apps");
    expect(ctx.changes.some(c => c.text === "1 new Spaces app created")).toBe(true);
  });

  it("keeps Instagram ad clicks separate from Facebook even when fbclid is present", () => {
    expect(classifyVisitSource("https://l.instagram.com/", "?fbclid=abc123", "loumilab.com")).toBe("instagram");
    expect(classifyVisitSource("https://l.facebook.com/", "?utm_source=ig_ads&fbclid=abc123", "loumilab.com")).toBe("ig_ads");
    expect(classifyVisitSource("", "?fbclid=abc123", "loumilab.com")).toBe("facebook");
    expect(classifyVisitSource("", "", "loumilab.com")).toBe("direct");
  });

  it("lists new Sites sign-ups with plan and draft/published status", async () => {
    const ctx = makeCtx({
      merchants: [
        { id: "m1", business_name: "Maple Crumb Bakery", plan_slug: "launch", accepting_orders: false, created_at: "2026-11-01T15:00:00Z" },
      ],
      merchant_storefronts: [{ merchant_id: "m1", is_published: false, slug: "maple-crumb-bakery" }],
      merchant_stripe_accounts: [],
      profiles: [{ id: "p1" }],
      sites_trials: [{ id: "t1", plan_slug: "starter" }],
      sites_plan_payments: [],
    });
    const section = await merchantsCollector.collect(ctx);
    expect(section.metrics?.find(m => m.label === "New Sites sign-ups")?.value).toBe("1");
    expect(section.rows?.find(r => r.label === "New user accounts")?.value).toBe("1");
    expect(section.rows?.find(r => r.label === "New Sites trials")?.value).toBe("1");
    expect(section.items?.[0]?.title).toBe("Maple Crumb Bakery");
    expect(section.items?.[0]?.meta).toBe("New Sites sign-up · Free · Draft");
    expect(ctx.changes.some(c => c.text === "1 new Sites sign-up")).toBe(true);
  });

  it("reports newsletter subscriber totals, sign-up sources, and topic interests", async () => {
    const ctx = makeCtx({
      kc_articles: [],
      kc_article_views: [],
      newsletter_subscribers: [
        { created_at: "2026-11-01T16:00:00Z", source: "footer/sites", status: "subscribed", interests: ["Technology & AI"] },
        { created_at: "2026-10-28T16:00:00Z", source: "footer/", status: "subscribed", interests: ["Technology & AI", "Business & Growth"] },
        { created_at: "2026-09-01T16:00:00Z", source: "the-dot", status: "unsubscribed", interests: ["Security & Privacy"] },
      ],
    });
    const section = await knowledgeCollector.collect(ctx);
    expect(section.metrics?.find(m => m.label === "New subscribers")?.value).toBe("1");
    expect(section.rows?.find(r => r.label === "7-day newsletter subscribers")?.value).toBe("2");
    expect(section.rows?.find(r => r.label === "Active newsletter subscribers")?.value).toBe("2");
    expect(section.rows?.find(r => r.label === "New subscriber sources")?.value).toBe("footer/sites (1)");
    expect(section.rows?.find(r => r.label === "Subscriber topic interests")?.value).toBe("Technology & AI (2), Business & Growth (1)");
    expect(ctx.changes.some(c => c.text.includes("1 new The Dot. Newsletter subscriber"))).toBe(true);
  });

  it("includes Studio Project Assessments and Business Email requests in Leads & Opportunities", async () => {
    const ctx = makeCtx({
      custom_project_leads: [],
      contact_submissions: [],
      studio_assessments: [
        { id: "a1", reference: "SA-001", name: "Ada", business: "Northwind", budget_range: "$5k-$10k", timeline: "1-2 months", status: "new", created_at: "2026-11-01T09:00:00Z" },
      ],
      email_setup_requests: [
        { id: "e1", request_number: "EM-001", full_name: "Sam", business_name: "Cedar Co", package: "standard", service_status: "new", payment_status: "paid", created_at: "2026-11-01T11:00:00Z" },
      ],
    });
    const section = await leadsCollector.collect(ctx);
    expect(section.metrics?.find(m => m.label === "Inbound requests")?.value).toBe("2");
    expect(section.rows?.find(r => r.label === "New project assessments")?.value).toBe("1");
    expect(section.rows?.find(r => r.label === "New Business Email requests")?.value).toBe("1");
    expect(section.items?.map(i => i.linkPath)).toEqual(["/admin/studio/assessments", "/admin/email-setup"]);
  });
});