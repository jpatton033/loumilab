import { describe, expect, it } from "vitest";
import { hashShareToken, newShareToken, shareExpiry } from "@/lib/sites/documentShare";

describe("business document share links", () => {
  it("creates an unguessable code and stores only its hash", async () => {
    const a = newShareToken();
    const b = newShareToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
    const hash = await hashShareToken(a);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(a);
  });
  it("lasts 1, 7 or 30 days and nothing longer", () => {
    const from = new Date("2026-12-30T00:00:00Z");
    expect(shareExpiry(30, from)).toBe("2027-01-29T00:00:00.000Z");
    expect(shareExpiry(1, from)).toBe("2026-12-31T00:00:00.000Z");
    expect(() => shareExpiry(31, from)).toThrow();
    expect(() => shareExpiry(365, from)).toThrow();
  });
});
