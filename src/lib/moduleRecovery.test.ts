import { describe, expect, it, vi } from "vitest";
import { isModuleLoadError, recoverModuleLoad } from "./moduleRecovery";

function storage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}

describe("module loading recovery", () => {
  it("recognizes Safari's reported module error and other browser equivalents", () => {
    for (const message of ["Importing a module script failed.", "Failed to fetch dynamically imported module: /assets/page.js", "error loading dynamically imported module", "Unable to preload CSS for /assets/page.css"]) {
      expect(isModuleLoadError(new TypeError(message))).toBe(true);
    }
    expect(isModuleLoadError(new Error("Cannot read properties of undefined"))).toBe(false);
  });
  it("reloads once and refuses repeated failures within a minute", () => {
    const saved = storage();
    const reload = vi.fn();
    expect(recoverModuleLoad(saved, reload, 100_000)).toBe(true);
    expect(recoverModuleLoad(saved, reload, 100_001)).toBe(false);
    expect(recoverModuleLoad(saved, reload, 159_999)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(recoverModuleLoad(saved, reload, 160_000)).toBe(true);
  });
  it("does not risk a reload loop when session storage is unavailable", () => {
    const reload = vi.fn();
    expect(recoverModuleLoad({ getItem: () => { throw new Error("Blocked"); }, setItem: vi.fn() }, reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});