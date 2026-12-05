import { describe, it, expect } from "vitest";
import { portalForPath } from "@/lib/portal";

describe("Sites rename keeps old Orders links working", () => {
  it("treats both /sites and old /orders paths as the Sites portal", () => {
    expect(portalForPath("/sites/dashboard")).toBe("orders");
    expect(portalForPath("/orders/dashboard")).toBe("orders");
  });
});
