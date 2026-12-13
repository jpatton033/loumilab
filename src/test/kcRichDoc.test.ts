import { describe, it, expect } from "vitest";
import { parseDelimited, looksTabular, validateChart, toEmbedUrl, safeHref, safeImageSrc, toNumber } from "@/lib/kc/richDoc";

describe("KC rich doc rules", () => {
  it("parses spreadsheet TSV and quoted CSV", () => {
    expect(parseDelimited("Year\tRevenue\n2024\t$1,200\n")).toEqual([["Year", "Revenue"], ["2024", "$1,200"]]);
    expect(parseDelimited('a,b\n"x, y",2')).toEqual([["a", "b"], ["x, y", "2"]]);
    expect(looksTabular("a\tb\n1\t2")).toBe(true);
    expect(looksTabular("just text\nmore")).toBe(false);
  });
  it("reads numbers without inventing them", () => {
    expect(toNumber("$1,200")).toBe(1200);
    expect(toNumber("12%")).toBe(12);
    expect(toNumber("(5)")).toBe(-5);
    expect(toNumber("n/a")).toBeNull();
  });
  it("rejects charts with no numeric data or bad shapes", () => {
    expect(validateChart({ type: "bar", columns: ["Only"], rows: [["a"]] }).ok).toBe(false);
    expect(validateChart({ type: "bar", columns: ["A", "B"], rows: [["x", "n/a"]] }).ok).toBe(false);
    expect(validateChart({ type: "pie", columns: ["A", "B"], rows: [["x", "-1"]] }).ok).toBe(false);
    const ok = validateChart({ type: "line", columns: ["Year", "Sales"], rows: [["2024", "10"], ["2025", ""]] });
    expect(ok.ok && ok.spec.rows).toEqual([["2024", 10], ["2025", null]]);
  });
  it("only allows YouTube/Vimeo embeds", () => {
    expect(toEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(toEmbedUrl("https://vimeo.com/123456789")).toBe("https://player.vimeo.com/video/123456789");
    expect(toEmbedUrl("https://evil.com/embed/x")).toBeNull();
    expect(toEmbedUrl("http://youtu.be/dQw4w9WgXcQ")).toBeNull();
  });
  it("blocks unsafe links and image sources", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("//evil.com")).toBeNull();
    expect(safeHref("/resources")).toBe("/resources");
    expect(safeImageSrc("data:image/png;base64,AAA")).toBeNull();
    expect(safeImageSrc("blob:https://x/1")).toBeNull();
    expect(safeImageSrc("https://cdn/x.png")).toBe("https://cdn/x.png");
  });
});

import { sanitizePastedHtml } from "@/lib/kc/pasteSanitize";
describe("paste sanitizer", () => {
  it("removes scripts, handlers, iframes and javascript links but keeps structure", () => {
    const { html, dropped } = sanitizePastedHtml(
      '<h1 onclick="x()">T</h1><script>alert(1)</script><iframe src="https://x"></iframe><p><a href="javascript:alert(1)">bad</a> <span style="font-weight:700">b</span></p><table><tr><td colspan="2">c</td></tr></table><img src="x" onerror="alert(1)">',
    );
    expect(html).not.toMatch(/script|onclick|onerror|iframe|javascript:/i);
    expect(html).toContain("<h2>T</h2>");
    expect(html).toContain("<strong>b</strong>");
    expect(html).toContain('colspan="2"');
    expect(dropped).toBe(1);
  });
});
