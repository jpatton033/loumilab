import { beforeEach, describe, expect, it } from "vitest";
import { validateDesign } from "./schema";
import { findTemplate } from "./templates";
import { PENDING_DESIGN_KEY, PENDING_DESIGN_TTL, SHOWCASE, STYLE_PRESETS, PREVIEW_START, applyStyle, arrange, readPendingDesign, setPendingDesign } from "./presets";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k),
    clear: () => store.clear(), key: () => null, length: 0,
  } as Storage;
});

describe("one design system", () => {
  it("every showcase website is a design the builder accepts", () => {
    for (const s of SHOWCASE) expect(validateDesign(s.design(), { sells: s.key !== "form" }).success, s.key).toBe(true);
  });
  it("every style preset produces a valid design", () => {
    for (const p of STYLE_PRESETS) expect(validateDesign(applyStyle(PREVIEW_START(), p)).success).toBe(true);
  });
  it("older saved designs without the new style fields still load", () => {
    const d = findTemplate("bakery").build();
    const { buttonStyle: _b, contentWidth: _c, ...oldTheme } = d.theme;
    expect(validateDesign({ ...d, theme: oldTheme }).success).toBe(true);
  });
  it("rearranging keeps header first and footer last", () => {
    const d = arrange(PREVIEW_START(), ["products", "hero"]);
    expect(d.sections[0].type).toBe("header");
    expect(d.sections.at(-1)?.type).toBe("footer");
  });
});

describe("preview design hand-off", () => {
  it("round-trips a preview design", () => {
    const d = PREVIEW_START();
    expect(setPendingDesign(d)).toBe(true);
    expect(readPendingDesign()?.theme).toEqual(d.theme);
  });
  it("discards a draft older than 24 hours", () => {
    setPendingDesign(PREVIEW_START());
    expect(readPendingDesign(Date.now() + PENDING_DESIGN_TTL + 1000)).toBeNull();
  });
  it("discards a tampered draft", () => {
    const d = PREVIEW_START();
    d.sections[1].props.heading = "<script>alert(1)</script>";
    store.set(PENDING_DESIGN_KEY, JSON.stringify({ design: d, savedAt: Date.now() }));
    expect(readPendingDesign()).toBeNull();
  });
  it("refuses a design whose products section is hidden", () => {
    const d = PREVIEW_START();
    d.sections = d.sections.map((s) => (s.type === "products" ? { ...s, hidden: true } : s));
    expect(setPendingDesign(d)).toBe(false);
  });
});

import { PALETTES as _P, applyPalette as _ap, withSetupDetails, setupProducts } from "./presets";
describe("store setup preview", () => {
  it("keeps the chosen palette and shows the merchant's name and items", () => {
    const forest = _P.find((p) => p.key === "forest")!;
    const d = withSetupDetails(_ap(PREVIEW_START(), forest), { name: "Rosa's Tamales", description: "Fresh tamales every Friday." });
    expect(d.theme.accent).toBe("#2f6b3a");
    const hero = d.sections.find((s) => s.type === "hero")!;
    expect(hero.props.heading).toBe("Rosa's Tamales");
    expect(hero.props.body).toBe("Fresh tamales every Friday.");
    expect(setupProducts([{ name: "Pork tamales, dozen", price: "24" }, { name: "", price: "5" }, { name: "Catering", price: "" }]))
      .toEqual([{ id: "0-Pork tamales, dozen", name: "Pork tamales, dozen", price: "$24" }, { id: "1-Catering", name: "Catering", price: "Quote" }]);
  });
});

describe("setup preview shows the visitor's business, not the sample's", () => {
  it("replaces the sample's tagline, eyebrow and footer name once a name is typed", () => {
    const sample = SHOWCASE.find((x) => x.key === "beauty")!.design();
    const d = withSetupDetails(sample, { name: "Rosa's Salon", description: "", category: "Hair and nails", location: "Austin, TX" });
    const text = JSON.stringify(d.sections.filter((x) => ["header", "hero", "footer"].includes(x.type)));
    expect(text).not.toContain("Crown Studio");
    expect(text).not.toContain("Brooklyn");
    expect(text).toContain("Hair and nails");
    expect(text).toContain("Austin, TX");
  });
  it("leaves the sample untouched until a name is typed", () => {
    const sample = SHOWCASE.find((x) => x.key === "beauty")!.design();
    expect(withSetupDetails(sample, { name: "", description: "" })).toEqual(sample);
  });
});

describe("editorial starting designs", () => {
  it.each(["atelier", "bloom", "form", "gather"])("round-trips the complete %s design through setup", key => {
    const d = SHOWCASE.find(s => s.key === key)!.design();
    expect(setPendingDesign(d)).toBe(true);
    expect(readPendingDesign()).toEqual(d);
    expect(store.get("loumilab.orders.pendingTemplate")).toBe(d.template);
  });
  it("FORM does not introduce a cart or commerce section", () => {
    const d = SHOWCASE.find(s => s.key === "form")!.design();
    expect(d.sections.some(s => s.type === "products")).toBe(false);
    expect(validateDesign(d, { sells: false }).success).toBe(true);
    expect(validateDesign(d).success).toBe(false);
  });
  it("expiry clears the paired template hint", () => {
    setPendingDesign(PREVIEW_START());
    expect(readPendingDesign(Date.now() + PENDING_DESIGN_TTL + 1)).toBeNull();
    expect(store.has("loumilab.orders.pendingTemplate")).toBe(false);
  });
});

describe("editorial samples become the visitor’s business", () => {
  it.each(["atelier", "bloom", "form", "gather"])("replaces %s branding without replacing its style", key => {
    const d = SHOWCASE.find(s => s.key === key)!.design();
    const own = withSetupDetails(d, { name: "My New Studio", description: "Our work" });
    expect(own.brand?.name).toBe("My New Studio");
    expect(own.theme).toEqual(d.theme);
    expect(own.sections.find(s => s.type === "hero")?.props.heading).toBe("My New Studio");
  });
});

import { editElement } from "./personalization";
describe("editorial starting designs remain editable", () => {
 it.each(["atelier", "bloom", "form", "gather"])("edits %s headline and photograph without replacing its layout", key => {
  const d = SHOWCASE.find(s => s.key === key)!.design();
  const hero = d.sections.find(s => s.type === "hero")!;
  const words = editElement(d, { pageId: null, sectionId: hero.id, field: "heading" }, "Our new direction.");
  const photo = SHOWCASE.find(s => s.key === (key === "atelier" ? "bloom" : "atelier"))!.design().sections.find(s => s.type === "hero")!.props.image!;
  const image = editElement(words, { pageId: null, sectionId: hero.id, field: "image" }, photo);
  expect(image.sections.find(s => s.id === hero.id)?.props.image).toBe(photo);
  expect(image.sections.find(s => s.id === hero.id)?.props.heading).toBe("Our new direction.");
  expect(image.theme).toEqual(d.theme);
  expect(image.pages).toEqual(d.pages);
  expect(validateDesign(image, { sells: key !== "form" }).success).toBe(true);
 });
});
