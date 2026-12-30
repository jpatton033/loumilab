import { describe, expect, it } from "vitest";
import { SHOWCASE } from "@/lib/orders/builder/presets";
import { DESIGN_GALLERY, findGalleryDesign } from "@/data/orders/designs";

describe("showcase images", () => {
  it("the featured fashion sample is available to public preview and starts a store", () => {
    const entry = findGalleryDesign("fashion");
    expect(entry?.name).toBe("Avara");
    expect(entry?.type).toBe("store");
    expect(SHOWCASE.find((s) => s.key === entry?.key)?.storeName).toBe("Avara");
  });
  it("every public gallery entry resolves to its matching renderer sample", () => {
    expect(new Set(DESIGN_GALLERY.map((d) => d.key)).size).toBe(DESIGN_GALLERY.length);
    for (const entry of DESIGN_GALLERY) {
      expect(SHOWCASE.find((s) => s.key === entry.key)?.storeName.toLowerCase()).toBe(entry.name.toLowerCase());
    }
  });
  it("never reuses a photo across the sample websites", () => {
    const all: string[] = [];
    for (const site of SHOWCASE) {
      site.products.forEach((p) => p.image && all.push(p.image));
      for (const s of site.design().sections) {
        if (typeof s.props.image === "string") all.push(s.props.image);
        if (Array.isArray(s.props.images)) all.push(...(s.props.images as string[]));
      }
    }
    expect(all.length).toBeGreaterThanOrEqual(SHOWCASE.length * 4);
    expect(new Set(all).size).toBe(all.length);
  });
});
