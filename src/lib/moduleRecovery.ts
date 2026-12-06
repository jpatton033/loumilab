const RECOVERY_KEY = "loumilab:module-recovery";
const RECOVERY_WINDOW = 60_000;

export function isModuleLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Unable to preload CSS|Loading chunk .* failed/i.test(message);
}

/** Refresh stale asset references once, without trapping an offline visitor in a reload loop. */
export function recoverModuleLoad(
  storage: Pick<Storage, "getItem" | "setItem">,
  reload: () => void,
  now = Date.now(),
): boolean {
  try {
    const previous = storage.getItem(RECOVERY_KEY);
    if (previous !== null && now - Number(previous) < RECOVERY_WINDOW) return false;
    storage.setItem(RECOVERY_KEY, String(now));
  } catch {
    // Without a persistent guard it isn't safe to automatically reload.
    return false;
  }
  reload();
  return true;
}

export function recoverCurrentModuleLoad(): boolean {
  try {
    return recoverModuleLoad(window.sessionStorage, () => window.location.reload());
  } catch {
    return false;
  }
}