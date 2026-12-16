import { describe, it, expect } from "vitest";
import { LEGACY_REDIRECTS, SEO_ROUTES, legacyTarget, routeCrumbs } from "@/data/seoRoutes";

describe("search metadata manifest", () => {
  it("forwards every old Orders address to a page that search engines may index", () => {
    for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
      expect(from.startsWith("/orders")).toBe(true);
      expect(SEO_ROUTES[to], `${from} → ${to}`).toBeDefined();
      expect(SEO_ROUTES[to].noindex).toBeFalsy();
    }
  });

  it("sends the old food calculator address to the new one", () => {
    expect(legacyTarget("/orders/tools/food-pricing-calculator")).toBe("/sites/tools/food-pricing-calculator");
    expect(legacyTarget("/orders/custom")).toBe("/custom");
    expect(legacyTarget("/orders/local/harmony-bakery")).toBe("/sites/local/harmony-bakery");
    expect(legacyTarget("/orders/dashboard/modules")).toBe("/sites/dashboard/modules");
  });

  it("never forwards pages that stayed on /orders", () => {
    for (const p of ["/orders/terms", "/orders/privacy"]) expect(LEGACY_REDIRECTS[p]).toBeUndefined();
  });

  it("gives every page a distinct title and description", () => {
    const routes = Object.values(SEO_ROUTES);
    expect(new Set(routes.map((r) => r.title)).size).toBe(routes.length);
    expect(new Set(routes.map((r) => r.description)).size).toBe(routes.length);
    for (const r of routes) expect(r.description.length).toBeLessThanOrEqual(170);
  });

  it("builds breadcrumbs from parent pages", () => {
    expect(routeCrumbs("/sites/tools/food-pricing-calculator").map((c) => c.path)).toEqual([
      "/", "/sites", "/sites/tools", "/sites/tools/food-pricing-calculator",
    ]);
  });
});
