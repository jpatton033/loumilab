import { describe, expect, it } from "vitest";
import { SITES_PLANS } from "../../supabase/functions/_shared/sitesPlans";
import {
  annualMonthlyEquivalentCents, annualSavingsCents, normalizedMrrCents, trialDaysLeft,
  trialEligibility, trialEmailSchedule, trialEndsAt,
} from "../../supabase/functions/_shared/sitesTrials";

describe("annual pricing", () => {
  it("keeps monthly prices unchanged", () => {
    expect(SITES_PLANS.plus.monthlyPriceCents).toBe(1500);
    expect(SITES_PLANS.pro.monthlyPriceCents).toBe(2900);
  });
  it("bills Plus $144 a year, $12/month equivalent, saving $36", () => {
    expect(SITES_PLANS.plus.annualPriceCents).toBe(14400);
    expect(annualMonthlyEquivalentCents("plus")).toBe(1200);
    expect(annualSavingsCents("plus")).toBe(3600);
  });
  it("bills Pro $278.40 a year, $23.20/month equivalent, saving $69.60", () => {
    expect(SITES_PLANS.pro.annualPriceCents).toBe(27840);
    expect(annualMonthlyEquivalentCents("pro")).toBe(2320);
    expect(annualSavingsCents("pro")).toBe(6960);
  });
  it("Free stays $0 with no annual saving", () => expect(annualSavingsCents("free")).toBe(0));
  it("counts a $144 yearly plan as $12 of MRR", () => {
    expect(normalizedMrrCents(14400, "year")).toBe(1200);
    expect(normalizedMrrCents(1500, "month")).toBe(1500);
  });
});

describe("trials", () => {
  const start = new Date("2026-12-11T12:00:00Z");
  it("lasts exactly seven days", () => {
    expect(trialEndsAt(start).toISOString()).toBe("2026-12-18T12:00:00.000Z");
    expect(trialDaysLeft(trialEndsAt(start), start)).toBe(7);
    expect(trialDaysLeft(trialEndsAt(start), new Date("2026-12-19T00:00:00Z"))).toBe(0);
  });
  it("allows a first trial", () =>
    expect(trialEligibility({ businessHasTrial: false, accountHasTrial: false, hasPaidSubscription: false }).ok).toBe(true));
  it("refuses a second trial, even switching Plus to Pro", () => {
    expect(trialEligibility({ businessHasTrial: true, accountHasTrial: false, hasPaidSubscription: false })).toEqual({ ok: false, reason: "already_trialed" });
    expect(trialEligibility({ businessHasTrial: false, accountHasTrial: true, hasPaidSubscription: false })).toEqual({ ok: false, reason: "already_trialed" });
  });
  it("refuses a trial to a business already paying", () =>
    expect(trialEligibility({ businessHasTrial: false, accountHasTrial: false, hasPaidSubscription: true })).toEqual({ ok: false, reason: "paid_plan" }));
  it("schedules emails on day 1, 4, 6 and at the end", () => {
    const s = trialEmailSchedule(start, trialEndsAt(start)).map((e) => e.sendAt.toISOString().slice(0, 10));
    expect(s).toEqual(["2026-12-11", "2026-12-14", "2026-12-16", "2026-12-18"]);
  });
});
