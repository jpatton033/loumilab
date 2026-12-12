import { describe, it, expect } from "vitest";
import { detectBuild, validateBuildSettings, initialBuildStatus, isSensitive } from "../../../supabase/functions/_shared/spacesSource";

const proj = (files: Record<string, string>) => detectBuild(Object.keys(files), (p) => files[p] ?? null);
const lovable = {
  "app/package.json": JSON.stringify({ scripts: { build: "vite build" }, dependencies: { react: "18", "@supabase/supabase-js": "2" }, devDependencies: { vite: "5" } }),
  "app/bun.lockb": "x", "app/vite.config.ts": "export default {}", "app/index.html": "<div id=root>",
  "app/src/main.tsx": "import.meta.env.VITE_SUPABASE_URL; import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY",
  "app/src/integrations/supabase/client.ts": "", "app/.env": "SECRET=1", "app/.env.example": "",
};

describe("source detection", () => {
  it("detects a Lovable export as React with Vite", () => {
    const p = proj(lovable);
    expect(p.framework).toBe("vite-react"); expect(p.root).toBe("app/");
    expect(p.packageManager).toBe("bun"); expect(p.installCommand).toBe("bun install --frozen-lockfile");
    expect(p.buildCommand).toBe("bun run build"); expect(p.outputDir).toBe("dist");
    expect(p.publicEnv).toEqual(["VITE_SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_URL"]);
    expect(p.sensitiveFiles).toEqual(["app/.env"]);
    expect(p.issues).toEqual([]);
  });
  it("reads a custom outDir and flags a missing lockfile", () => {
    const p = proj({ "package.json": JSON.stringify({ scripts: { build: "vite build" }, devDependencies: { vite: "5", vue: "3" } }), "vite.config.js": "build:{ outDir: 'public_html' }" });
    expect(p.framework).toBe("vite-vue"); expect(p.outputDir).toBe("public_html");
    expect(p.issues.join()).toMatch(/lockfile/);
    expect(initialBuildStatus(p, false)).toBe("awaiting_configuration");
  });
  it("refuses server frameworks", () => {
    const p = proj({ "package.json": JSON.stringify({ dependencies: { next: "14" } }) });
    expect(p.supported).toBe(false); expect(initialBuildStatus(p, true)).toBe("failed");
  });
  it("treats plain HTML as static with no build", () => {
    const p = proj({ "site/index.html": "<h1>" });
    expect(p.framework).toBe("static"); expect(p.needsBuild).toBe(false);
  });
  it("never reports success without a build service", () => {
    expect(initialBuildStatus(proj(lovable), false)).toBe("awaiting_service");
    expect(initialBuildStatus(proj(lovable), true)).toBe("queued");
  });
  it("spots credential files but not examples", () => {
    expect(isSensitive("a/.env.production")).toBe(true); expect(isSensitive("key.pem")).toBe(true);
    expect(isSensitive(".env.example")).toBe(false);
  });
});

describe("build settings", () => {
  it("accepts standard commands and public values", () => {
    expect(validateBuildSettings({ buildCommand: "npm run build", outputDir: "dist", nodeVersion: "20", publicEnv: { VITE_API: "https://x.dev" } }).ok).toBe(true);
  });
  it("rejects shell injection, path escapes and private keys", () => {
    const r = validateBuildSettings({ buildCommand: "npm run build && curl evil", outputDir: "../etc", publicEnv: { VITE_KEY: "sk_live_abcdefghijklmnop", SECRET: "x" } });
    expect(r.ok).toBe(false); expect(r.errors.length).toBe(4);
  });
});

import { validateManifest } from "../../../supabase/functions/_shared/spacesSpec";
describe("spec 1.1", () => {
  const base = { name: "A", version: "1.0.0", type: "static", entry: "index.html" };
  it("keeps 1.0 manifests valid", () => { expect(validateManifest({ ...base, specVersion: "1.0" }).ok).toBe(true); });
  it("accepts 1.1 build fields", () => {
    expect(validateManifest({ ...base, specVersion: "1.1", routing: "spa", runtime: { type: "static", node: "20" }, source: { type: "github" }, publicConfig: [{ name: "VITE_API" }] }).ok).toBe(true);
  });
  it("rejects secret values and config values", () => {
    expect(validateManifest({ ...base, specVersion: "1.1", description: "sk_live_abcdefghijklmn" }).ok).toBe(false);
    expect(validateManifest({ ...base, specVersion: "1.1", publicConfig: [{ name: "VITE_X", value: "y" }] }).ok).toBe(false);
  });
});
