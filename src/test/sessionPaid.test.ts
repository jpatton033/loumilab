import { describe, expect, it } from "vitest";
import { isSessionPaid } from "../../supabase/functions/_shared/sessionPaid";

describe("order payment confirmation", () => {
  it("treats an order as paid only when the payment has cleared", () => {
    expect(isSessionPaid({ payment_status: "paid" })).toBe(true);
    expect(isSessionPaid({ payment_status: "no_payment_required" })).toBe(true);
  });
  it("does not treat a finished checkout with a pending payment as paid", () => {
    expect(isSessionPaid({ payment_status: "unpaid" })).toBe(false);
    expect(isSessionPaid({})).toBe(false);
  });
});
