import { describe, expect, it } from "vitest";
import {
  buildBrandedEmail,
  buildBrandedEmailText,
  cleanPastedHtml,
  emailPreheader,
  prepareEmailBody,
  secureAllLinks,
  secureLoumilabUrl,
} from "@/lib/admin/mailFrame";
import * as serverFrame from "../../supabase/functions/_shared/admin-mail-frame";
import { junkRiskSignals } from "@/lib/admin/spamRisk";

// Shape of the New Year greeting that landed in junk on 31 Dec 2026.
const SAMPLE =
  '<p><span style="font-family: Times New Roman; font-size: 20px;">Dear Loumilab Community,</span></p>' +
  '<p style="line-height: normal;"><span style="font-family: Times New Roman; font-size: 20px;">As we close another chapter and welcome 2027, we want to take a moment to thank you for being part of the Loumilab journey.</span></p>' +
  '<p style="line-height: normal;"><span style="font-family: TimesNewRomanPS-BoldMT; font-size: 20px;"><strong>The Loumilab Team</strong></span><span style="font-family: Times New Roman; font-size: 12px;"><br></span>' +
  '<a target="_blank" rel="noopener noreferrer" href="http://loumilab.com"><span style="color: rgb(0, 0, 238); font-family: Times New Roman; font-size: 20px;"><u>loumilab.com</u></span></a>' +
  '<span style="font-family: Times New Roman; font-size: 20px;">\u2060</span></p>';

describe("Loumilab Mail body preparation", () => {
  const out = prepareEmailBody(SAMPLE);

  it("gives every paragraph its own spacing", () => {
    const paragraphs = out.match(/<p\b[^>]*>/g) ?? [];
    expect(paragraphs).toHaveLength(3);
    paragraphs.forEach((p) => expect(p).toContain("margin:0 0 14px"));
  });

  it("removes device-only formatting and hidden characters", () => {
    expect(out).not.toMatch(/line-height:\s*normal/);
    expect(out).not.toContain("TimesNewRomanPS-BoldMT");
    expect(out).not.toMatch(/rgb\(0, 0, 238\)/);
    expect(out).not.toMatch(/[\u200B\u2060\uFEFF]/);
    expect(out).not.toMatch(/<span[^>]*>\s*<\/span>/);
    expect(out).toContain("<strong>The Loumilab Team</strong>");
  });

  it("keeps a chosen font but adds a fallback", () => {
    expect(out).toContain("font-family:'Times New Roman',serif");
  });

  it("uses the secure Loumilab address and brand link colour", () => {
    expect(out).toContain('href="https://loumilab.com"');
    expect(out).not.toContain("http://loumilab.com");
    expect(out).toMatch(/<a [^>]*style="color:#0b72f3;text-decoration:underline"/);
  });

  it("leaves other sites' links and chosen formatting alone", () => {
    const html = prepareEmailBody('<p style="text-align: center"><a href="http://example.org/a">x</a></p><ul><li><p>one</p></li></ul>');
    expect(html).toContain('href="http://example.org/a"');
    expect(html).toContain("text-align:center");
    expect(html).toMatch(/<li style="margin:0 0 6px"><p style="margin:0">/);
  });
});

describe("Loumilab Mail paste clean-up", () => {
  it("drops foreign fonts, sizes and colours but keeps emphasis, links and alignment", () => {
    const cleaned = cleanPastedHtml(
      '<p class="p1" style="margin: 0; font: 20px Times; text-align: center"><span style="font-family: Times; font-size: 20px; font-weight: bold; color: #00e">Hi\u200B</span> <a href="https://loumilab.com">site</a></p>',
    );
    expect(cleaned).not.toMatch(/font-family|font-size|color|class=|\u200B/);
    expect(cleaned).toContain("font-weight:bold");
    expect(cleaned).toContain("text-align:center");
    expect(cleaned).toContain('href="https://loumilab.com"');
  });

  it("keeps formatting copied inside the editor", () => {
    const own = '<p data-pm-slice="1 1 []"><span style="font-size: 20px">Hi</span></p>';
    expect(cleanPastedHtml(own)).toBe(own);
  });
});

describe("Loumilab Mail frame and text version", () => {
  it("separates paragraphs with a blank line and writes links out once", () => {
    const text = buildBrandedEmailText({ bodyHtml: SAMPLE });
    expect(text).toContain("Dear Loumilab Community,\n\nAs we close another chapter");
    expect(text).toContain("The Loumilab Team\nhttps://loumilab.com");
    expect(text).not.toMatch(/^[ \t]+\S/m);
    expect(text).toContain("write to hello@loumilab.com.");
    expect(text).not.toMatch(/\n{3,}/);
  });

  it("frames the prepared body in a table layout with a preview line", () => {
    const html = buildBrandedEmail({ bodyHtml: SAMPLE });
    expect(html).toContain('role="presentation"');
    expect(html).toContain("Dear Loumilab Community, As we close another chapter");
    expect(html).not.toContain("TimesNewRomanPS-BoldMT");
    expect(emailPreheader(SAMPLE).length).toBeLessThanOrEqual(121);
  });

  it("is the same code for the preview and the send", () => {
    expect(buildBrandedEmail).toBe(serverFrame.buildBrandedEmail);
  });
});

describe("pre-send check", () => {
  const body = `<p>${"A real sentence with enough words to pass the length check. ".repeat(5)}</p>`;
  it("flags pasted formatting, oversized type and an off-brand sender name", () => {
    const signals = junkRiskSignals("A New Year, Together | Loumilab", SAMPLE + body.replace("<p>", '<p><span style="font-size: 20px">').replace("</p>", "</span></p>"), "James");
    expect(signals.some((s) => s.includes("http://"))).toBe(false);
    expect(signals.some((s) => s.includes("Clear formatting"))).toBe(true);
    expect(signals.some((s) => s.includes("large type"))).toBe(true);
    expect(signals.some((s) => s.includes('"James"'))).toBe(true);
  });
  it("ignores a Loumilab http link, since sending switches it to https", () => {
    const withLink = body + '<p><a href="http://loumilab.com">loumilab.com</a> <a href="http://www.loumilab.com/sites">Sites</a></p>';
    expect(junkRiskSignals("A New Year, Together", withLink, "Loumilab")).toEqual([]);
    expect(prepareEmailBody(withLink)).not.toContain("http://");
  });
  it("names another site's http link and can switch it to https", () => {
    const withLink = body + '<p><a href="http://example.org/page">a page</a> <a href="http://loumilab.com.evil.test">x</a></p>';
    const signals = junkRiskSignals("A New Year, Together", withLink, "Loumilab");
    expect(signals).toHaveLength(1);
    expect(signals[0]).toContain("http://example.org/page");
    expect(signals[0]).toContain("http://loumilab.com.evil.test");
    expect(junkRiskSignals("A New Year, Together", secureAllLinks(withLink), "Loumilab")).toEqual([]);
  });
  it("saves a typed Loumilab link as https and leaves other addresses alone", () => {
    expect(secureLoumilabUrl("http://loumilab.com")).toBe("https://loumilab.com");
    expect(secureLoumilabUrl("http://Loumilab.com/orders")).toBe("https://Loumilab.com/orders");
    expect(secureLoumilabUrl("http://example.org")).toBe("http://example.org");
    expect(cleanPastedHtml('<a href="http://loumilab.com">x</a>')).toContain('href="https://loumilab.com"');
  });
  it("stays quiet for a clean message from Loumilab", () => {
    expect(junkRiskSignals("A New Year, Together", body, "James at Loumilab")).toEqual([]);
  });
});
