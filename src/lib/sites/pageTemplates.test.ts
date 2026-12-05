import { describe, it, expect } from "vitest";
import { validateDesign, type Design } from "@/lib/orders/builder/schema";
import { legacyToDesign } from "@/lib/orders/builder/templates";
import { createPage, pageSections, pageSlugProblem, PAGE_STARTERS, siteNav, uniqueSlug } from "./pageTemplates";

const base = (): Design => legacyToDesign({ name: "Sunrise Bakery", description: "", industry_slug: "bakery" } as never, "bakery");
const biz = { name: "Sunrise Bakery", email: "hi@sunrise.test" };

describe("site pages", () => {
  it("older designs without pages still validate as Home only", () => {
    const d = base();
    expect(d.pages).toBeUndefined();
    expect(validateDesign(d).success).toBe(true);
  });
  it("every page starter produces a valid design", () => {
    let d = base();
    for (const s of PAGE_STARTERS) d = { ...d, pages: [...(d.pages ?? []), createPage(s.kind, d, biz)] };
    expect(d.pages).toHaveLength(PAGE_STARTERS.length);
    expect(validateDesign(d).success).toBe(true);
  });
  it("rejects reserved, malformed and duplicate page addresses", () => {
    const d = base();
    const about = createPage("about", d, biz);
    const withAbout = { ...d, pages: [about] };
    expect(pageSlugProblem("checkout", withAbout)).toMatch(/reserved/);
    expect(pageSlugProblem("About Us", withAbout)).toMatch(/lowercase/);
    expect(pageSlugProblem("about", withAbout)).toMatch(/already/);
    expect(pageSlugProblem("about", withAbout, about.id)).toBeNull();
    expect(uniqueSlug("about", withAbout)).toBe("about-2");
    expect(validateDesign({ ...d, pages: [about, { ...about, id: "page-x" }] }).success).toBe(false);
    expect(validateDesign({ ...d, pages: [{ ...about, slug: "cart" }] }).success).toBe(false);
  });
  it("selling sites still need visible products on Home, not on other pages", () => {
    const d = { ...base(), pages: [createPage("about", base(), biz)] };
    const noProducts = { ...d, sections: d.sections.filter((s) => s.type !== "products") };
    expect(validateDesign(noProducts, { sells: true }).success).toBe(false);
    expect(validateDesign(noProducts, { sells: false }).success).toBe(true);
  });
  it("pages share Home's header and footer; hidden pages aren't shown publicly", () => {
    const d0 = base();
    const about = createPage("about", d0, biz);
    const terms = createPage("terms", d0, biz);
    const d = { ...d0, pages: [about, { ...terms, hidden: true }] };
    const secs = pageSections(d, "about")!;
    expect(secs[0].type).toBe("header");
    expect(secs[secs.length - 1].type).toBe("footer");
    expect(pageSections(d, "terms")).toBeNull();
    expect(siteNav(d).header.map((p) => p.slug)).toEqual(["about"]);
    expect(siteNav(d).footer).toHaveLength(0);
  });
});
