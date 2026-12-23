import { describe, expect, it } from "vitest";
import { creationFunnel, paidFunnel, type RawFunnels } from "./funnel";

const raw = (over: Partial<RawFunnels["records"]> = {}): RawFunnels => ({
  browsing: { visitors: 294, continued: 16, designs: 1, creation: 3, signup: 1, pricing: 0 },
  sources: ["facebook"],
  records: { accounts: 1, sites_created: 1, sites_published: 0, trials_started: 2, checkouts_started: 1, checkouts_completed: 1, first_payments: 0, revenue_cents: 0, ...over },
  now: { free_accounts: 5, websites: 5, published: 1, active_trials: 0, paying: 0 },
});

describe("Sites funnels", () => {
  it("shows step-to-step conversion and abandonment", () => {
    const s = creationFunnel(raw());
    expect(s[1].fromPrevious).toBeCloseTo(16 / 294);
    expect(s[1].dropped).toBeCloseTo(1 - 16 / 294);
    expect(s[0].fromPrevious).toBeNull();
  });
  it("skips optional steps: site creation is measured against the step before designs", () => {
    const s = creationFunnel(raw());
    expect(s[2].fromPrevious).toBeNull();
    expect(s[3].fromPrevious).toBeCloseTo(3 / 16);
  });
  it("shows no rate when a stage was reached by another path", () => {
    const s = creationFunnel(raw({ accounts: 4 }));
    expect(s.find((x) => x.label === "Accounts registered")!.fromPrevious).toBeNull();
  });
  it("never counts a free trial as a payment", () => {
    const s = paidFunnel(raw({ trials_started: 7, first_payments: 0 }));
    expect(s.find((x) => x.label.startsWith("Trials"))!.label).toContain("not paying");
    expect(s.find((x) => x.label === "First successful payments")!.n).toBe(0);
  });
});
