import { describe, expect, it } from "vitest";
import { catalogCollections, catalogPriceCents, filterCatalog } from "@/lib/orders/catalog";

const products = [
  { name: "Linen shirt", description: "Natural fabric", category: " Clothing " },
  { name: "Cotton tee", description: "Everyday tee", category: "clothing" },
  { name: "Silver ring", description: "Handmade", category: "Jewelry" },
  { name: "Gift card", description: "Digital", category: null },
];

describe("retail catalog", () => {
  it("deduplicates collections without creating a blank collection", () => {
    expect(catalogCollections(products)).toEqual(["Clothing", "Jewelry"]);
  });
  it("combines collection and search filters", () => {
    expect(filterCatalog(products, "fabric", "clothing").map((p) => p.name)).toEqual(["Linen shirt"]);
    expect(filterCatalog(products, "fabric", "Jewelry")).toEqual([]);
  });
  it("finds products by description and collection as well as name", () => {
    expect(filterCatalog(products, "handmade").map((p) => p.name)).toEqual(["Silver ring"]);
    expect(filterCatalog(products, "clothing")).toHaveLength(2);
  });
  it("stores monetary inputs in cents without rounding", () => {
    expect(catalogPriceCents("16.29")).toBe(1629);
    expect(catalogPriceCents("16.2")).toBe(1620);
    expect(catalogPriceCents("16.299")).toBeNull();
    expect(catalogPriceCents("1e3")).toBeNull();
  });
  it("preserves optional service prices without allowing free fixed-price items", () => {
    expect(catalogPriceCents("", true)).toBe(0);
    expect(catalogPriceCents("0", true)).toBe(0);
    expect(catalogPriceCents("0")).toBeNull();
    expect(catalogPriceCents("")).toBeNull();
  });
});