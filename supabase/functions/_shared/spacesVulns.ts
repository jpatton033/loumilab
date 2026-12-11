// Known-vulnerability check for Spaces uploads (npm packages, OSV.dev). Pure rules + one fetch helper.
// Customer code is never run: we only read package.json / package-lock.json text.
export type Severity = "critical" | "high" | "moderate" | "low" | "unknown";
export type Verdict = "clean" | "warnings" | "blocked" | "not_applicable" | "unavailable";
export interface Pkg { name: string; version: string; exact: boolean }
export interface Finding { package: string; version: string; id: string; summary: string; severity: Severity }
export interface DepReport { verdict: Verdict; checked: number; findings: Finding[]; source: string | null; checkedAt: string; note?: string }

export const MAX_PACKAGES = 1000;
const NAME = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i;

/** "^1.2.3" -> 1.2.3 (approximate); exact versions come from the lock file. */
export function cleanVersion(range: string): string | null {
  const m = String(range).trim().match(/(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z.-]+)?/);
  return m ? m[0] : null;
}

/** Packages from the shallowest package-lock.json (exact) or package.json (approximate). */
export function parsePackages(paths: string[], read: (p: string) => string | null): { pkgs: Pkg[]; source: string | null } {
  const shallow = (re: RegExp) => paths.filter((p) => re.test(p) && !p.includes("node_modules/")).sort((a, b) => a.split("/").length - b.split("/").length)[0];
  const lock = shallow(/(^|\/)package-lock\.json$/);
  const out = new Map<string, Pkg>();
  const add = (name: string, version: string | null, exact: boolean) => {
    if (!version || !NAME.test(name) || out.size >= MAX_PACKAGES) return;
    out.set(`${name}@${version}`, { name, version, exact });
  };
  if (lock) {
    try {
      const j = JSON.parse(read(lock) ?? "{}");
      if (j.packages) for (const [k, v] of Object.entries(j.packages as Record<string, { version?: string }>)) {
        if (!k) continue; const name = k.split("node_modules/").pop()!; add(name, v?.version ?? null, true);
      } else if (j.dependencies) for (const [name, v] of Object.entries(j.dependencies as Record<string, { version?: string }>)) add(name, v?.version ?? null, true);
      if (out.size) return { pkgs: [...out.values()], source: lock };
    } catch { /* fall through */ }
  }
  const pkg = shallow(/(^|\/)package\.json$/);
  if (!pkg) return { pkgs: [], source: null };
  try {
    const j = JSON.parse(read(pkg) ?? "{}");
    for (const [n, r] of Object.entries({ ...j.dependencies, ...j.devDependencies } as Record<string, string>)) add(n, cleanVersion(r), false);
  } catch { return { pkgs: [], source: pkg }; }
  return { pkgs: [...out.values()], source: pkg };
}

export function normSeverity(s: unknown): Severity {
  const v = String(s ?? "").toLowerCase();
  if (v === "critical") return "critical";
  if (v === "high") return "high";
  if (v === "moderate" || v === "medium") return "moderate";
  if (v === "low") return "low";
  return "unknown";
}

/** Critical findings block deploying until the owner confirms; anything else warns. */
export function verdictFor(checked: number, findings: Finding[], failed = false): Verdict {
  if (failed) return "unavailable";
  if (!checked) return "not_applicable";
  if (findings.some((f) => f.severity === "critical")) return "blocked";
  return findings.length ? "warnings" : "clean";
}

export async function checkPackages(pkgs: Pkg[], source: string | null, fetcher: typeof fetch = fetch): Promise<DepReport> {
  const checkedAt = new Date().toISOString();
  if (!pkgs.length) return { verdict: "not_applicable", checked: 0, findings: [], source, checkedAt };
  try {
    const hits: { pkg: Pkg; id: string }[] = [];
    for (let i = 0; i < pkgs.length; i += 500) {
      const batch = pkgs.slice(i, i + 500);
      const r = await fetcher("https://api.osv.dev/v1/querybatch", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queries: batch.map((p) => ({ package: { name: p.name, ecosystem: "npm" }, version: p.version })) }) });
      if (!r.ok) throw new Error(`OSV ${r.status}`);
      const j = await r.json() as { results: { vulns?: { id: string }[] }[] };
      j.results.forEach((res, k) => (res.vulns ?? []).forEach((v) => hits.push({ pkg: batch[k], id: v.id })));
    }
    const ids = [...new Set(hits.map((h) => h.id))].slice(0, 60);
    const detail = new Map<string, { summary: string; severity: Severity }>();
    await Promise.all(ids.map(async (id) => {
      try {
        const r = await fetcher(`https://api.osv.dev/v1/vulns/${encodeURIComponent(id)}`);
        const v = r.ok ? await r.json() : {};
        detail.set(id, { summary: String(v.summary ?? v.details ?? "").slice(0, 200), severity: normSeverity(v.database_specific?.severity) });
      } catch { detail.set(id, { summary: "", severity: "unknown" }); }
    }));
    const findings: Finding[] = hits.filter((h) => detail.has(h.id)).map((h) => ({ package: h.pkg.name, version: h.pkg.version, id: h.id, ...detail.get(h.id)! }));
    const exact = pkgs.every((p) => p.exact);
    return { verdict: verdictFor(pkgs.length, findings), checked: pkgs.length, findings: findings.slice(0, 200), source, checkedAt,
      ...(exact ? {} : { note: "No lock file, so versions are approximate." }) };
  } catch (e) {
    return { verdict: "unavailable", checked: pkgs.length, findings: [], source, checkedAt, note: `The vulnerability service didn't answer (${(e as Error).message}).` };
  }
}
