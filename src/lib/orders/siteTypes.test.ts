import { describe, expect, it } from "vitest";
import { SITE_TYPES, findSiteType, orderGroupsForType, siteTypeForIndustry } from "./siteTypes";

describe("website types", () => {
  it("offers exactly the four experiences", () => {
    expect(SITE_TYPES.map((t) => t.id)).toEqual(["store", "food", "business", "creative"]);
  });
  it("business websites start without product sales", () => {
    expect(findSiteType("business")!.purchaseModels).not.toContain("products");
  });
  it("never hides categories from other types", () => {
    const groups = [{ label: "Food" }, { label: "Retail" }, { label: "Creative" }];
    const { primary, others } = orderGroupsForType(groups, findSiteType("food"));
    expect(primary.map((g) => g.label)).toEqual(["Food"]);
    expect(others).toHaveLength(2);
  });
  it("maps older merchants by their category", () => {
    expect(siteTypeForIndustry("plumbing", "Home & Trade Services")).toBe("business");
    expect(siteTypeForIndustry("retail", "Retail")).toBe("store");
  });
});
