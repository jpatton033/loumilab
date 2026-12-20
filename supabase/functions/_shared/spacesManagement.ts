import { looksSecret } from "./spacesSource.ts";

/** Public configuration is an opt-in runtime contract, not a private secret store. */
export function publicConfigErrors(entries: { name: string; value: string; description?: string }[]): string[] {
  const errors: string[] = [], names = new Set<string>();
  if (entries.length > 50) errors.push("Use no more than 50 public settings.");
  for (const e of entries) {
    if (!/^VITE_[A-Z0-9_]{1,60}$/.test(e.name)) errors.push("Names must start with VITE_ and use uppercase letters, numbers or underscores.");
    if (names.has(e.name)) errors.push("Each setting name must be unique.");
    names.add(e.name);
    if (e.value.length > 500 || looksSecret(e.value) || /SECRET|PASSWORD|PRIVATE_KEY|SERVICE_ROLE|ACCESS_TOKEN/.test(e.name)) errors.push("Private credentials cannot be stored as public settings.");
  }
  return errors;
}
export function shareVisibility(scope: string) { return scope === "public" ? "link" : scope === "workspace" || scope === "organization" ? "workspace" : "private"; }
export function requiresReview(workspaceApproval: boolean, risk: number, rank: number) { return rank < 3 && (workspaceApproval || risk === 3); }
/** Raising the risk label is open to any manager; lowering it would skip review, so only owners and administrators may. */
export function riskChangeAllowed(current: number, next: number, rank: number) { return next >= current || rank >= 3; }
export function cloneAllowed(listed: boolean, publisherPermission: boolean, compiled: boolean) { return listed && publisherPermission && compiled; }
