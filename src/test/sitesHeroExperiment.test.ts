import { describe, expect, it } from "vitest";
import { daysToTarget, experimentStatus, sampleSizePerVariant, twoProportionTest } from "@/lib/experiments/stats";
import { variantTotals, type RawReport } from "@/lib/experiments/report";
import { baseVariant, browserFamily, consentPermits, rememberedVariant, type HeroConfig } from "@/lib/experiments/sitesHero";

const running: HeroConfig = { id: "exp-1", status: "running", default_variant: "a", applied_variant: null };
const granted = (notice: string) => ({ choice: "granted" as const, at: "", notice });

describe("Sites hero test: who is enrolled and what they see", () => {
  it("keeps a visitor on the version they were given while the same test runs", () => {
    expect(rememberedVariant(running, { exp: "exp-1", variant: "b", visitor: "v" })).toBe("b");
  });
  it("does not carry a version over to another test, a paused test or an applied result", () => {
    expect(rememberedVariant(running, { exp: "older", variant: "b", visitor: "v" })).toBeNull();
    expect(rememberedVariant({ ...running, status: "paused" }, { exp: "exp-1", variant: "b", visitor: "v" })).toBeNull();
    expect(rememberedVariant({ ...running, applied_variant: "a" }, { exp: "exp-1", variant: "b", visitor: "v" })).toBeNull();
  });
  it("shows the cinematic hero by default and an applied version to everyone", () => {
    expect(baseVariant(null)).toBe("a");
    expect(baseVariant({ ...running, status: "completed", default_variant: "a", applied_variant: "b" })).toBe("b");
  });
  it("never enrols a visitor who refused, and needs acceptance of the current notice in consent regions", () => {
    expect(consentPermits(false, null)).toBe(true);
    expect(consentPermits(false, { choice: "denied", at: "", notice: "2026-12-23" })).toBe(false);
    expect(consentPermits(true, null)).toBe(false);
    expect(consentPermits(true, granted("2026-10-14"))).toBe(false);
    expect(consentPermits(true, granted("2026-12-23"))).toBe(true);
  });
  it("recognises the in-app browsers the ads open in", () => {
    expect(browserFamily("Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 Instagram 300.0")).toBe("instagram");
    expect(browserFamily("Mozilla/5.0 (iPhone) AppleWebKit Mobile [FBAN/FBIOS;FBAV/440.0]")).toBe("facebook");
    expect(browserFamily("Mozilla/5.0 (iPhone) AppleWebKit Version/17.5 Mobile Safari/604.1")).toBe("safari");
  });
});

describe("Sites hero test: statistics", () => {
  it("plans the sample at 95% confidence and 80% power", () => {
    // Classic check: 10% to 12% needs about 3,841 per version.
    expect(sampleSizePerVariant(0.1, 0.2)).toBeGreaterThan(3800);
    expect(sampleSizePerVariant(0.1, 0.2)).toBeLessThan(3900);
    expect(sampleSizePerVariant(0, 1)).toBeNull();
    expect(daysToTarget(1000, 100)).toBe(20);
  });
  it("finds a clear difference significant and an even split not", () => {
    expect(twoProportionTest(100, 1000, 150, 1000).p).toBeLessThan(0.01);
    expect(twoProportionTest(100, 1000, 100, 1000).p).toBeCloseTo(1, 5);
  });
  const base = { status: "running" as const, minDays: 30, target: 1000, nA: 400, nB: 400, xA: 4, xB: 40, days: 10 };
  it("never calls a result significant before the planned sample and 30 days are reached", () => {
    expect(experimentStatus(base).label).toBe("Collecting data");
    expect(experimentStatus({ ...base, days: 45 }).label).toBe("Directional improvement");
    expect(experimentStatus({ ...base, days: 45 }).significant).toBe(false);
    expect(experimentStatus({ ...base, nA: 1000, nB: 1000, days: 10 }).significant).toBe(false);
  });
  it("calls it significant only once the plan is reached and the test passes", () => {
    expect(experimentStatus({ ...base, nA: 1000, nB: 1000, days: 45 }).label).toBe("Statistically significant");
    expect(experimentStatus({ ...base, nA: 1000, nB: 1000, xA: 10, xB: 11, days: 45 }).label).toBe("Insufficient data");
  });
  it("does not declare a winner just because 30 days have passed", () => {
    expect(experimentStatus({ ...base, xA: 1, xB: 2, days: 31 }).label).toBe("Insufficient data");
  });
});

describe("Sites hero test: report", () => {
  const raw: RawReport = {
    verified: { a: { assigned: 100, engaged: 30, registered: 5, sites_created: 4, sites_published: 2, trials: 3, checkouts_completed: 1, subscriptions_active: 1, paying: 1, revenue_cents: 1500 } },
    events: [{ variant: "a", event: "hero_viewed", n: 90 }, { variant: "a", event: "video_started", n: 70 }, { variant: "a", event: "video_fallback", n: 20 }],
    fallbacks: [], perf: [], first_assigned: null, options: { countries: [], browsers: [], sources: [], campaigns: [] },
  };
  it("does not count a free trial as a paying customer", () => {
    const t = variantTotals(raw, "a");
    expect(t.trials).toBe(3);
    expect(t.paying).toBe(1);
  });
  it("keeps visitors who fell back to the still under their assigned version", () => {
    const t = variantTotals(raw, "a");
    expect(t.assigned).toBe(100);
    expect(t.videoPlays + t.fallbacks).toBe(90);
    expect(t.leftWithoutAction).toBe(60);
  });
  it("returns zeros for a version with no visitors yet", () => {
    expect(variantTotals(raw, "b").assigned).toBe(0);
  });
});
