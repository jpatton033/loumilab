import { describe, expect, it, vi } from "vitest";
import { TEMPLATES } from "./templates";
import { setTrustedImageHosts, validateDesign } from "./schema";
import { createSaveQueue, editElement, resolveBrand } from "./personalization";
import { mediaPaths, replaceMediaUrls } from "./mediaLibrary";

setTrustedImageHosts(["assets.example.test"]);
describe("draft personalization contract", () => {
  it("keeps every older template valid and inherits its legacy logo", () => {
    for (const template of TEMPLATES) {
      const d = template.build();
      expect(validateDesign(d).success).toBe(true);
      expect(resolveBrand(d, { name: "Original", logoUrl: "/old.png" }).logoUrl).toBe("/old.png");
    }
  });
  it("distinguishes removal from inheritance and keeps a name without a blank logo", () => {
    const d = { ...TEMPLATES[0].build(), brand: { name: "New name", logo: null } };
    expect(resolveBrand(d, { name: "Original", logoUrl: "/old.png", monogram: "OR" })).toMatchObject({ name: "New name", logoUrl: null, monogram: "" });
  });
  it("fits new logos proportionally even when their size is not explicitly saved", () => {
    const d = { ...TEMPLATES[0].build(), brand: { logo: "/wide-logo.png" } };
    expect(resolveBrand(d, { name: "Business" }).logoSize).toBe(40);
  });
  it("rejects unsafe logo URLs, code in names and oversized logos", () => {
    const d = TEMPLATES[0].build();
    expect(validateDesign({ ...d, brand: { logo: "https://outside.test/image.png" } }).success).toBe(false);
    expect(validateDesign({ ...d, brand: { name: "<script>bad</script>" } }).success).toBe(false);
    expect(validateDesign({ ...d, brand: { logoSize: 97 } }).success).toBe(false);
    expect(validateDesign({ ...d, brand: { logoSize: 24.5 } }).success).toBe(false);
  });
  it("accepts bounded non-destructive framing and rejects values outside it", () => {
    const d = TEMPLATES[0].build();
    d.sections[1].props.imageFrame = { x: 0, y: 100, zoom: 2 };
    expect(validateDesign(d).success).toBe(true);
    d.sections[1].props.imageFrame.zoom = 2.1;
    expect(validateDesign(d).success).toBe(false);
  });
  it("edits one heading without mutating its original design or transaction sections", () => {
    const d = TEMPLATES[0].build(), hero = d.sections.find(s => s.type === "hero")!;
    const next = editElement(d, { pageId: null, sectionId: hero.id, field: "heading" }, "My new headline");
    expect(next.sections.find(s => s.id === hero.id)?.props.heading).toBe("My new headline");
    expect(d.sections.find(s => s.id === hero.id)?.props.heading).not.toBe("My new headline");
    expect(next.sections.find(s => s.type === "products")).toEqual(d.sections.find(s => s.type === "products"));
  });
  it("edits shared header content from an extra page without changing that page", () => {
    const d = TEMPLATES[0].build(), header = d.sections.find(s => s.type === "header")!;
    const next = editElement(d, { pageId: "about-page", sectionId: header.id, field: "tagline" }, "New tagline");
    expect(next.sections.find(s => s.id === header.id)?.props.tagline).toBe("New tagline");
    expect(next.pages).toEqual(d.pages);
  });
  it("replaces only the selected gallery photo", () => {
    const d = TEMPLATES[0].build(), section = d.sections[1]; section.props.images = ["/one.png", "/two.png"];
    const next = editElement(d, { pageId: null, sectionId: section.id, field: "images", index: 1 }, "/new.png");
    expect(next.sections[1].props.images).toEqual(["/one.png", "/new.png"]);
  });
});
describe("ordered draft writes", () => {
  it("does not start a newer write until the old write ends", async () => {
    let release!: () => void;
    const calls: number[] = [];
    const write = vi.fn(async (v: number) => { calls.push(v); if (v === 1) await new Promise<void>(r => { release = r; }); });
    const save = createSaveQueue(write), a = save(1), b = save(2);
    await Promise.resolve(); await Promise.resolve();
    expect(calls).toEqual([1]); release(); await Promise.all([a, b]);
    expect(calls).toEqual([1, 2]);
  });
  it("allows recovery after a failed write", async () => {
    const write = vi.fn(async (v: number) => { if (v === 1) throw new Error("offline"); });
    const save = createSaveQueue(write);
    await expect(save(1)).rejects.toThrow("offline"); await save(2);
    expect(write).toHaveBeenLastCalledWith(2);
  });
});
describe("private preview image resolution", () => {
  it("collects only stable image deliveries and replaces them without altering saved data", () => {
    const d = TEMPLATES[0].build();
    const url = "https://assets.example.test/functions/v1/sites-media?path=merchant%2Flibrary%2Fa.png";
    d.brand = { logo: url }; d.sections[1].props.image = url;
    expect(mediaPaths(d)).toEqual(["merchant/library/a.png"]);
    const preview = replaceMediaUrls(d, { [url]: "https://assets.example.test/signed-preview" });
    expect(preview.brand?.logo).toBe("https://assets.example.test/signed-preview");
    expect(d.brand.logo).toBe(url);
  });
});