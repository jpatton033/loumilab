import { beforeEach, describe, expect, it } from "vitest";
import { trackSiteCreated, trackSitePublished, writeConsent } from "@/lib/tracking";

const pushed = () =>
  (window.dataLayer ?? []).filter(
    (entry): entry is Record<string, unknown> =>
      typeof entry === "object" && entry !== null && "event" in (entry as object),
  );

const findEvent = (name: string) => pushed().find((entry) => entry.event === name);

describe("Sites lifecycle tracking", () => {
  beforeEach(() => {
    localStorage.clear();
    window.dataLayer = [];
    // Advertising consent granted: this is what loads the Google tag.
    writeConsent("granted");
  });

  it("sends site_created carrying only the method", () => {
    trackSiteCreated({ method: "store_details" });
    expect(findEvent("site_created")).toEqual({ event: "site_created", method: "store_details" });
  });

  it("sends site_published carrying only the method", () => {
    trackSitePublished({ method: "onboarding_publish" });
    expect(findEvent("site_published")).toEqual({ event: "site_published", method: "onboarding_publish" });
  });

  it("sends neither event when advertising consent is denied", () => {
    writeConsent("denied");
    window.dataLayer = [];
    trackSiteCreated({ method: "store_details" });
    trackSitePublished({ method: "onboarding_publish" });
    expect(
      pushed().filter((entry) => entry.event === "site_created" || entry.event === "site_published"),
    ).toEqual([]);
  });
});
