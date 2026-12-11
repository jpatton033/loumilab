import { describe, it, expect } from "vitest";
import { cleanVersion, parsePackages, verdictFor, checkPackages, type Finding } from "../../../supabase/functions/_shared/spacesVulns";

const f = (severity: Finding["severity"]): Finding => ({ package: "x", version: "1.0.0", id: "GHSA-1", summary: "", severity });

describe("Spaces dependency check", () => {
  it("blocks on a critical issue, warns otherwise, clean when none", () => {
    expect(verdictFor(3, [f("critical"), f("low")])).toBe("blocked");
    expect(verdictFor(3, [f("high")])).toBe("warnings");
    expect(verdictFor(3, [])).toBe("clean");
  });
  it("is not applicable without packages and never blocks when the service fails", () => {
    expect(verdictFor(0, [])).toBe("not_applicable");
    expect(verdictFor(3, [f("critical")], true)).toBe("unavailable");
  });
  it("prefers exact lock-file versions over package.json ranges", () => {
    const files: Record<string, string> = {
      "package.json": JSON.stringify({ dependencies: { lodash: "^4.17.0" } }),
      "package-lock.json": JSON.stringify({ packages: { "": {}, "node_modules/lodash": { version: "4.17.20" } } }),
    };
    const r = parsePackages(Object.keys(files), (p) => files[p]);
    expect(r.pkgs).toEqual([{ name: "lodash", version: "4.17.20", exact: true }]);
  });
  it("falls back to approximate package.json versions", () => {
    expect(cleanVersion("^1.2.3")).toBe("1.2.3");
    expect(cleanVersion("latest")).toBeNull();
    const files: Record<string, string> = { "app/package.json": JSON.stringify({ dependencies: { react: "~18.2.0", bad: "latest" } }) };
    expect(parsePackages(Object.keys(files), (p) => files[p]).pkgs).toEqual([{ name: "react", version: "18.2.0", exact: false }]);
  });
  it("reports unavailable instead of failing the upload when OSV errors", async () => {
    const r = await checkPackages([{ name: "a", version: "1.0.0", exact: true }], "package.json", (async () => new Response("", { status: 503 })) as typeof fetch);
    expect(r.verdict).toBe("unavailable");
  });
  it("maps OSV severities into the report", async () => {
    const fake = (async (url: string) => String(url).includes("querybatch")
      ? new Response(JSON.stringify({ results: [{ vulns: [{ id: "GHSA-c" }] }] }))
      : new Response(JSON.stringify({ summary: "Bad", database_specific: { severity: "CRITICAL" } }))) as unknown as typeof fetch;
    const r = await checkPackages([{ name: "a", version: "1.0.0", exact: true }], "package-lock.json", fake);
    expect(r.verdict).toBe("blocked");
    expect(r.findings[0]).toMatchObject({ package: "a", id: "GHSA-c", severity: "critical" });
  });
});
