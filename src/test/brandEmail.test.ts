import { describe, expect, it } from "vitest";
import { brand, brandButton, brandShell, htmlToText } from "../../supabase/functions/_shared/brand-email";
import { buildBrandedEmail, buildBrandedEmailText } from "@/lib/admin/mailFrame";

describe("shared Loumilab email look", () => {
  const html = brandShell({ preview: "We got it", heading: "Thanks & welcome", body: '<p style="margin:0 0 12px">First.</p><p style="margin:0 0 12px">Second.</p>' + brandButton("https://loumilab.com/x", "Open"), label: "Sites", footer: "Payments securely powered by Stripe." });

  it("uses the wordmark with the blue dot, a white card and a charcoal button", () => {
    expect(html).toContain(`LOUMILAB<span style="color:${brand.blue}">.</span>`);
    expect(html).toContain("SITES");
    expect(html).toContain(`background-color:${brand.charcoal};color:#ffffff`);
    expect(html).not.toMatch(/<td[^>]*background(-color)?:#18181b/);
    expect(html).toContain("Thanks &amp; welcome");
    expect(html).toContain("We got it");
  });

  it("uses the same blue and wordmark as Loumilab Mail", () => {
    const mail = buildBrandedEmail({ bodyHtml: "<p>Hello there</p>" });
    expect(mail).toContain(`LOUMILAB<span style="color:${brand.blue}">.</span>`);
  });

  it("writes a readable text version with blank lines between paragraphs", () => {
    const text = htmlToText(html);
    expect(text).toContain("Thanks & welcome\n\nFirst.\n\nSecond.");
    expect(text).toContain("Open (https://loumilab.com/x)");
    expect(text).not.toMatch(/\n{3,}/);
    expect(text).not.toMatch(/^[ \t]+\S/m);
  });
});

describe("The Dot. invitation in Loumilab Mail", () => {
  it("is kept and names the newsletter", () => {
    const frame = { bodyHtml: "<p>Hello there</p>" };
    expect(buildBrandedEmail(frame)).toContain("Newsletter — A Loumilab Brief");
    expect(buildBrandedEmail(frame)).toContain("Subscribe to The Dot. Newsletter");
    expect(buildBrandedEmailText(frame)).toContain("The Dot. Newsletter — A Loumilab Brief");
  });
});
