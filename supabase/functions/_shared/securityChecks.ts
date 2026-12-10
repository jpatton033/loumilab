export type Check = { id: string; label: string; status: "pass" | "warn" | "fail" | "info"; detail: string };

/** 0–100: pass = full credit, warn = half, fail = none; info checks don't count. */
export function scoreChecks(checks: Check[]): number {
  const scored = checks.filter((c) => c.status !== "info");
  if (!scored.length) return 0;
  const pts = scored.reduce((s, c) => s + (c.status === "pass" ? 2 : c.status === "warn" ? 1 : 0), 0);
  return Math.round((pts / (scored.length * 2)) * 100);
}
