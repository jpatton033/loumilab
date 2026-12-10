import { describe, expect, it } from "vitest";
import { activeTools, canToggle, defaultsForSiteType, sellsAnything } from "./modules";
import { validateDesign } from "@/lib/orders/builder/schema";
import { SHOWCASE } from "@/lib/orders/builder/presets";

const avail = { commerce: "available", food: "available", invoicing: "available", analytics: "available", crm: "coming_soon" } as const;

describe("Sites modules", () => {
  it("Food & Ordering needs Commerce on", () => {
    expect(canToggle("food", true, {}, avail)).toMatch(/Commerce/);
    expect(canToggle("food", true, { commerce: true }, avail)).toBeNull();
  });
  it("Commerce can't be turned off while Food & Ordering is on", () => {
    expect(canToggle("commerce", false, { commerce: true, food: true }, avail)).toMatch(/Food/);
  });
  it("coming-soon modules can't be turned on", () => {
    expect(canToggle("crm", true, {}, avail)).toBe("Coming soon");
  });
  it("paid add-ons are off by default for new sites", () => {
    expect(defaultsForSiteType("business").invoicing).toBeUndefined();
  });
  it("Advanced Commerce needs Commerce, Advanced Analytics needs Analytics", () => {
    const all = { ...avail, advanced_commerce: "available", advanced_analytics: "available" } as const;
    expect(canToggle("advanced_commerce", true, {}, all)).toMatch(/Commerce/);
    expect(canToggle("advanced_analytics", true, {}, all)).toMatch(/Analytics/);
  });
  it("website types start with the right modules", () => {
    expect(defaultsForSiteType("store")).toMatchObject({ commerce: true, food: false });
    expect(defaultsForSiteType("food")).toMatchObject({ commerce: true, food: true });
    expect(sellsAnything(defaultsForSiteType("business"))).toBe(false);
    expect(sellsAnything(defaultsForSiteType("creative"))).toBe(false);
    expect(defaultsForSiteType(null)).toMatchObject({ commerce: true, food: true }); // existing stores keep everything
  });
  it("dashboard shows only tools from enabled modules", () => {
    const tools = ["orders", "menu", "customers", "estimates", "analytics"] as const;
    expect(activeTools([...tools], { invoicing: true })).toEqual(["customers", "estimates"]);
    expect(activeTools([...tools], defaultsForSiteType("food"))).toEqual(["orders", "menu", "customers", "analytics"]);
  });
  it("products section is required only when the site sells", () => {
    const d = SHOWCASE[0].design();
    d.sections = d.sections.filter((s) => s.type !== "products");
    expect(validateDesign(d).success).toBe(false);
    expect(validateDesign(d, { sells: false }).success).toBe(true);
  });
});
