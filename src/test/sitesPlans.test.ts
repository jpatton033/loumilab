import { describe, expect, it } from "vitest";
import {
  SITES_PLANS, allowanceState, countCustomPages, countProducts, mapLegacyPlan, moduleStatus, monthlyTotalCents,
} from "../../supabase/functions/_shared/sitesPlans";

describe("Sites plans", () => {
  it("prices Free $0, Plus $15, Pro $29", () => {
    expect([SITES_PLANS.free, SITES_PLANS.plus, SITES_PLANS.pro].map((p) => p.monthlyPriceCents)).toEqual([0, 1500, 2900]);
  });
  it("charges 0% platform fee on every plan", () => {
    expect(Object.values(SITES_PLANS).every((p) => p.platformFeeBps === 0)).toBe(true);
  });
  it("allows 10 / 100 / 1,000 products", () => {
    expect([SITES_PLANS.free, SITES_PLANS.plus, SITES_PLANS.pro].map((p) => p.limits.products)).toEqual([10, 100, 1000]);
  });
  it("allows 10 / 100 / unlimited custom pages", () => {
    expect([SITES_PLANS.free, SITES_PLANS.plus, SITES_PLANS.pro].map((p) => p.limits.customPages)).toEqual([10, 100, null]);
  });
  it("counts a product with 15 variants as one product", () => {
    expect(countProducts([{ id: "shirt", variants: Array(15).fill({}) }])).toBe(1);
  });
  it("does not count system pages", () => {
    expect(countCustomPages([{ kind: "custom" }, { kind: "checkout" }, { kind: "policy" }, { kind: "product" }])).toBe(1);
  });
  it("never charges Pro for included Advanced Commerce/Analytics", () => {
    expect(moduleStatus("pro", "advanced_commerce")).toBe("included");
    expect(monthlyTotalCents("pro", ["advanced_commerce", "advanced_analytics"])).toBe(2900);
  });
  it("keeps unapproved modules unpurchasable", () => {
    expect(moduleStatus("free", "marketing")).toBe("coming_soon");
    expect(monthlyTotalCents("free", ["marketing"])).toBe(0);
  });
  it("never maps a legacy plan to a pricier one", () => {
    expect(mapLegacyPlan("starter")).toBe("plus");
    expect(mapLegacyPlan("business")).toBe("pro");
    expect(mapLegacyPlan("launch")).toBe("free");
  });
  it("blocks at the limit", () => {
    expect(allowanceState(10, 10)).toBe("reached");
    expect(allowanceState(8, 10)).toBe("near");
  });
});
