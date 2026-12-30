import { describe, expect, it } from "vitest";
import { SHOWCASE } from "./presets";
import { validateDesign } from "./schema";

describe("design refinements", () => {
  it("every sample website is publishable by a merchant as-is", () => {
    for (const site of SHOWCASE) expect(validateDesign(site.design(), { sells: site.key !== "form" }).success, site.key).toBe(true);
  });
  it("designs saved before the refinements still load", () => {
    const old = SHOWCASE[0].design();
    old.sections = old.sections.map((s) => ({ ...s, props: { heading: s.props.heading, body: s.props.body } }));
    expect(validateDesign(old).success).toBe(true);
  });
  it("rejects out-of-range photo darkening", () => {
    const d = SHOWCASE[0].design();
    d.sections[1].props.overlay = 95;
    expect(validateDesign(d).success).toBe(false);
  });
});
