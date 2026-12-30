import { describe, expect, it } from "vitest";
import { deliverEvent, type EventLeaseStore } from "../../supabase/functions/_shared/eventDelivery";

describe("recoverable payment notifications", () => {
  it("retries failed work and acknowledges only completed events", async () => {
    let status: "available" | "busy" | "done" = "available";
    let calls = 0;
    const store: EventLeaseStore = {
      claim: async () => { if (status === "done") return "duplicate"; if (status === "busy") return "busy"; status = "busy"; return "claimed"; },
      finish: async (error) => { status = error ? "available" : "done"; },
    };
    expect(await deliverEvent(store, async () => { calls++; throw new Error("temporary outage"); })).toBe(500);
    expect(await deliverEvent(store, async () => { calls++; })).toBe(200);
    expect(await deliverEvent(store, async () => { calls++; })).toBe(200);
    expect(calls).toBe(2);
  });
  it("does not acknowledge overlapping unfinished delivery", async () => {
    expect(await deliverEvent({ claim: async () => "busy", finish: async () => { throw new Error("must not finish another worker"); } }, async () => { throw new Error("must not process"); })).toBe(503);
  });
  it("does not acknowledge failure to persist success", async () => {
    expect(await deliverEvent({ claim: async () => "claimed", finish: async (error) => { if (!error) throw new Error("write failed"); } }, async () => {})).toBe(500);
  });
});