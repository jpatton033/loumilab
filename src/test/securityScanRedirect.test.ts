import { describe, expect, it } from "vitest";
import { withinDomain } from "../../supabase/functions/sites-security-scan/domain";

describe("security check redirects stay on the verified domain", () => {
  it("allows the domain itself and its subdomains", () => {
    expect(withinDomain("example.com", "example.com")).toBe(true);
    expect(withinDomain("WWW.Example.com", "example.com")).toBe(true);
    expect(withinDomain("shop.example.com.", "example.com")).toBe(true);
  });
  it("refuses any other host, including look-alikes", () => {
    expect(withinDomain("other.com", "example.com")).toBe(false);
    expect(withinDomain("notexample.com", "example.com")).toBe(false);
    expect(withinDomain("example.com.attacker.net", "example.com")).toBe(false);
  });
});
