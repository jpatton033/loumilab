import { beforeEach, describe, expect, it } from "vitest";
import { CUSTOM_CONTEXTS, customAnalyticsContext, resolveCustomContext } from "@/data/customSolutions";
import { trackCustom, writeConsent } from "@/lib/tracking";

describe("custom solutions context", () => {
  it("CRM preselects a custom business module for crm", () => {
    expect(CUSTOM_CONTEXTS.module_crm.category).toBe("Custom business module");
    expect(CUSTOM_CONTEXTS.module_crm.module).toBe("crm");
  });
  it("Site Studio preselects custom website functionality", () => {
    expect(CUSTOM_CONTEXTS.site_studio.category).toBe("Custom website functionality");
  });
  it("Spaces preselects deployment assistance", () => {
    expect(CUSTOM_CONTEXTS.spaces.category).toBe("Deployment assistance");
  });
  it("rejects unknown or prototype contexts", () => {
    expect(resolveCustomContext("nope")).toBeNull();
    expect(resolveCustomContext("__proto__")).toBeNull();
    expect(resolveCustomContext("module_crm")).toBe("module_crm");
  });
  it("no context is ever marked as a paid feature request", () => {
    for (const c of Object.values(CUSTOM_CONTEXTS)) expect((c as { kind?: string }).kind).not.toBe("feature_request");
  });
});

describe("custom solutions tracking", () => {
  beforeEach(() => { localStorage.clear(); window.dataLayer = []; writeConsent("granted"); });
  it("drops free-text fields from events", () => {
    trackCustom("custom_inquiry_submitted", { ...customAnalyticsContext("module_crm"), description: "secret plan", email: "a@b.c" } as Record<string, string>);
    const e = (window.dataLayer as Record<string, unknown>[]).find((x) => x.event === "custom_inquiry_submitted");
    expect(e).toEqual({ event: "custom_inquiry_submitted", source: "module_crm", product: "sites", module: "crm", category: "Custom business module" });
  });
});
