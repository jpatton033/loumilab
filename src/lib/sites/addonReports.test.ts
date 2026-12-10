import { describe, expect, it } from "vitest";
import { periodChange, salesByProduct, trend } from "./addonReports";
import { scoreChecks } from "../../../supabase/functions/_shared/securityChecks";

describe("add-on reports", () => {
  it("ranks products by revenue", () => {
    const r = salesByProduct([{ name: "A", quantity: 2, line_total_cents: 1000 }, { name: "B", quantity: 1, line_total_cents: 3000 }, { name: "A", quantity: 1, line_total_cents: 500 }]);
    expect(r).toEqual([{ name: "B", units: 1, revenue: 3000 }, { name: "A", units: 3, revenue: 1500 }]);
  });
  it("buckets only paid orders by month", () => {
    const r = trend([{ total_cents: 100, paid_at: "2026-11-03T10:00:00Z", created_at: "" }, { total_cents: 50, paid_at: null, created_at: "" }, { total_cents: 200, paid_at: "2026-12-01T00:00:00Z", created_at: "" }], "month");
    expect(r).toEqual([{ period: "2026-11", orders: 1, revenue: 100 }, { period: "2026-12", orders: 1, revenue: 200 }]);
  });
  it("compares with the previous period", () => {
    const now = new Date("2026-12-10T00:00:00Z");
    const o = (d: string, c: number) => ({ total_cents: c, paid_at: d, created_at: d });
    expect(periodChange([o("2026-12-05T00:00:00Z", 300), o("2026-11-28T00:00:00Z", 200)], 7, now)).toEqual({ current: 300, previous: 200, pct: 50 });
  });
  it("scores security checks, ignoring info", () => {
    expect(scoreChecks([{ id: "a", label: "", status: "pass", detail: "" }, { id: "b", label: "", status: "warn", detail: "" }, { id: "c", label: "", status: "info", detail: "" }])).toBe(75);
  });
});
