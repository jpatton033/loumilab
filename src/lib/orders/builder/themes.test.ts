import { describe, expect, it } from "vitest";
import { SITE_THEMES, applySiteTheme } from "./themes";
import { SHOWCASE } from "./presets";
import { validateDesign } from "./schema";
import { defaultSection } from "./templates";

describe("Sites themes", () => {
  it("offers exactly the six named themes", () => {
    expect(SITE_THEMES.map((t) => t.name)).toEqual(["Essential", "Editorial", "Studio", "Local", "Signature", "Expressive"]);
  });
  it("switching theme keeps every section's content and order", () => {
    const d = SHOWCASE[0].design();
    for (const t of SITE_THEMES) {
      const out = applySiteTheme(d, t.key);
      expect(validateDesign(out).success).toBe(true);
      expect(out.theme.layout).toBe(t.key);
      expect(out.sections.map((s) => s.id)).toEqual(d.sections.map((s) => s.id));
      out.sections.forEach((s, i) => {
        const { layout: _a, ...rest } = s.props; const { layout: _b, ...orig } = d.sections[i].props;
        expect(rest).toEqual(orig);
      });
    }
  });
  it("new sections are valid", () => {
    const d = SHOWCASE[0].design();
    d.sections.splice(1, 0, ...(["announcement", "portfolio", "steps", "countdown"] as const).map(defaultSection));
    expect(validateDesign(d).success).toBe(true);
  });
});
