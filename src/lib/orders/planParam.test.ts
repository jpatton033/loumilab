import { describe, expect, it } from "vitest";
import { billingFromParams, planSlugFromParams } from "./planParam";

const q = (s: string) => new URLSearchParams(s);

describe("plan carried into site creation", () => {
  it("keeps the plan a pricing button chose", () => {
    expect(planSlugFromParams(q("plan=business"))).toBe("business");
    expect(planSlugFromParams(q("plan=starter"))).toBe("starter");
    expect(planSlugFromParams(q("plan=free"))).toBe("launch");
    expect(planSlugFromParams(q("plan=Pro"))).toBe("business");
  });
  it("a trial link selects that paid plan", () => {
    expect(planSlugFromParams(q("trial=plus&billing=month"))).toBe("starter");
    expect(planSlugFromParams(q("trial=pro"))).toBe("business");
  });
  it("names no plan when the link has none or an unknown one", () => {
    expect(planSlugFromParams(q("step=6"))).toBeNull();
    expect(planSlugFromParams(q("plan=enterprise"))).toBeNull();
  });
  it("keeps monthly billing through sign-in, where the link no longer carries it", () => {
    expect(billingFromParams(q("step=6"), "month")).toBe("month");
    expect(billingFromParams(q("billing=year"), "month")).toBe("year");
    expect(billingFromParams(q(""), null)).toBe("year");
  });
});
