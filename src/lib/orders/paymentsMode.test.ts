import { describe, expect, it } from "vitest";
import { inquiryCta, paymentsEligible, storefrontMode } from "./paymentsMode";
import { buildSnapshot } from "./setup";

const merchant = { id: "m", business_name: "Shop", contact_email: "a@b.co", industry_slug: "retail" };
const storefront = { id: "s", slug: "shop", status: "setup" as const, description: "We sell things", location: null, hours: null, logo_url: null, monogram: null, pickup_enabled: true, delivery_enabled: false };

describe("publishing does not depend on Stripe", () => {
  it("lets a selling site with an item publish with no Stripe account", () => {
    const s = buildSnapshot({ merchant, storefront, catalogCount: 1, payoutStatus: "not_started", sells: true });
    expect(s.canPublish).toBe(true);
    expect(s.status).toBe("ready");
    expect(s.tasks.find((t) => t.id === "payments")?.required).toBe(false);
  });
  it("lets a site that does not sell publish with no items and no fulfilment", () => {
    const s = buildSnapshot({ merchant, storefront: { ...storefront, pickup_enabled: false }, catalogCount: 0, payoutStatus: "not_started", sells: false });
    expect(s.canPublish).toBe(true);
  });
  it("still needs an item when selling is on, and a description always", () => {
    expect(buildSnapshot({ merchant, storefront, catalogCount: 0, payoutStatus: "payout_enabled", sells: true }).canPublish).toBe(false);
    expect(buildSnapshot({ merchant, storefront: { ...storefront, description: " " }, catalogCount: 1, payoutStatus: "payout_enabled", sells: false }).canPublish).toBe(false);
  });
  it("keeps a published site published when Stripe is restricted", () => {
    const s = buildSnapshot({ merchant, storefront: { ...storefront, status: "published" }, catalogCount: 1, payoutStatus: "restricted", sells: true });
    expect(s.isPublic).toBe(true);
    expect(s.status).toBe("published");
  });
});

describe("online payments need a fully enabled Stripe account", () => {
  it("is eligible only when payouts are enabled", () => {
    expect(paymentsEligible("payout_enabled")).toBe(true);
    for (const st of ["not_started", "onboarding", "pending_verification", "restricted", "disabled", null, undefined]) expect(paymentsEligible(st)).toBe(false);
  });
  it("shows no checkout without active payments", () => {
    expect(storefrontMode({ requestLed: false, paymentsActive: false })).toBe("inquiry");
    expect(storefrontMode({ requestLed: false, paymentsActive: true })).toBe("checkout");
    expect(storefrontMode({ requestLed: true, paymentsActive: false })).toBe("request");
  });
  it("defaults the button to Contact us", () => {
    expect(inquiryCta(undefined).label).toBe("Contact us");
    expect(inquiryCta("quote").label).toBe("Request a quote");
    expect(inquiryCta("inquire").label).toBe("Inquire about this product");
  });
});
