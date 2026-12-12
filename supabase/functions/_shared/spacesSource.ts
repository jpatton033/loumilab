/**
 * Spaces source inspection: deterministic build-plan detection from project files.
 * Pure TS, no imports, never executes code. Shared by spaces-api and tests.
 */
export const SOURCE_LIMITS = { maxZipBytes: 50 * 1024 * 1024, maxUnpackedBytes: 150 * 1024 * 1024, maxFiles: 10000 };
export const BUILD_LIMITS = { maxActivePerWorkspace: 3, maxPerAppPerDay: 20, timeoutMinutes: 15 };

export type Framework = "static" | "vite-react" | "vite-vue" | "vite" | "vanilla" | "unsupported";
export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";
export interface BuildPlan {
  framework: Framework;
  frameworkLabel: string;
  root: string;               // project root inside the archive ("" = archive root)
  nestedProjects: string[];   // other package.json folders found
  packageManager: PackageManager | null;
  lockfile: string | null;
  installCommand: string | null;
  buildCommand: string | null;
  outputDir: string | null;
  nodeVersion: string | null;
  publicEnv: string[];        // VITE_* names referenced (names only, never values)
  sensitiveFiles: string[];   // excluded from storage and builds
  needsBuild: boolean;
  supported: boolean;
  issues: string[];
  notes: string[];
}

const SKIP = /(^|\/)(node_modules|\.git|__MACOSX)\//;
const LOCKS: [string, PackageManager][] = [["bun.lockb", "bun"], ["bun.lock", "bun"], ["pnpm-lock.yaml", "pnpm"], ["yarn.lock", "yarn"], ["package-lock.json", "npm"]];
const INSTALL: Record<PackageManager, string> = { npm: "npm ci", pnpm: "pnpm install --frozen-lockfile", yarn: "yarn install --frozen-lockfile", bun: "bun install --frozen-lockfile" };
const RUN: Record<PackageManager, string> = { npm: "npm run", pnpm: "pnpm run", yarn: "yarn", bun: "bun run" };

/** Files that look like credentials. They are never stored, built or published. */
export const SENSITIVE = /(^|\/)(\.env(\.[\w.-]+)?|\.npmrc|\.netrc|\.pypirc|id_rsa|id_ed25519|.*\.pem|.*\.key|.*\.p12|.*\.pfx|credentials\.json|service[-_]?account.*\.json|\.aws\/credentials)$/i;
const ENV_EXAMPLE = /\.env\.(example|sample|template)$/i;
export const isSensitive = (p: string) => SENSITIVE.test(p) && !ENV_EXAMPLE.test(p);

/** Values that look like private secrets (used to reject spec/config input). */
export const looksSecret = (v: string) =>
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(v) || /\b(sk_live|sk_test|rk_live|ghp|gho|ghs|github_pat|xox[bpas])_[A-Za-z0-9_]{10,}/.test(v) ||
  /\bAKIA[0-9A-Z]{16}\b/.test(v) || /service_role/i.test(v);

const depth = (p: string) => p.split("/").length;

export function detectBuild(paths: string[], read: (p: string) => string | null): BuildPlan {
  const all = paths.filter((p) => !p.endsWith("/") && !SKIP.test(p));
  const sensitiveFiles = all.filter(isSensitive).slice(0, 20);
  const pkgs = all.filter((p) => /(^|\/)package\.json$/.test(p)).sort((a, b) => depth(a) - depth(b));
  const issues: string[] = [], notes: string[] = [];
  const base = (p: string) => p.slice(0, -"package.json".length);
  const empty = (fw: Framework, label: string, root: string): BuildPlan => ({
    framework: fw, frameworkLabel: label, root, nestedProjects: pkgs.slice(1).map(base), packageManager: null, lockfile: null,
    installCommand: null, buildCommand: null, outputDir: null, nodeVersion: null, publicEnv: [], sensitiveFiles, needsBuild: false, supported: fw !== "unsupported", issues, notes,
  });

  if (!pkgs.length) {
    const html = all.filter((p) => /(^|\/)index\.html$/.test(p)).sort((a, b) => depth(a) - depth(b))[0];
    if (!html) { issues.push("No index.html or package.json found."); return empty("unsupported", "Unrecognized project", ""); }
    return empty("static", "Static HTML, CSS and JavaScript", html.slice(0, -"index.html".length));
  }
  const pkgPath = pkgs[0], root = base(pkgPath);
  let pkg: Record<string, unknown> = {};
  try { pkg = JSON.parse(read(pkgPath) ?? "{}"); } catch { issues.push("package.json isn't valid JSON."); }
  const deps = { ...((pkg.dependencies as Record<string, string>) ?? {}), ...((pkg.devDependencies as Record<string, string>) ?? {}) };
  const has = (n: string) => n in deps;
  const rel = all.filter((p) => p.startsWith(root)).map((p) => p.slice(root.length));
  const scripts = (pkg.scripts as Record<string, string>) ?? {};

  const plan = empty("vanilla", "JavaScript project", root);
  if (pkgs.length > 1) notes.push(`Other projects found in: ${plan.nestedProjects.slice(0, 5).join(", ")}. Spaces uses ${root || "the top folder"}.`);

  const server = has("next") ? "Next.js" : has("nuxt") ? "Nuxt" : has("@remix-run/node") ? "Remix" : has("@sveltejs/kit") ? "SvelteKit"
    : has("@tanstack/react-start") ? "TanStack Start" : has("astro") && /output:\s*["']server/.test(read(root + "astro.config.mjs") ?? "") ? "Astro (server)" : null;
  const vite = has("vite") || rel.some((p) => /^vite\.config\.(t|j|mj|mt)s$/.test(p));
  if (server) { issues.push(`${server} apps need a server, which Spaces doesn't run yet.`); return { ...plan, framework: "unsupported", frameworkLabel: server, supported: false }; }
  if (has("express") || has("fastify") || has("koa") || rel.some((p) => /^(server|api)\//.test(p))) notes.push("Server code was found; only the frontend can be hosted. The server part won't run.");

  if (vite) { plan.framework = has("react") ? "vite-react" : has("vue") ? "vite-vue" : "vite"; plan.frameworkLabel = has("react") ? "React with Vite" : has("vue") ? "Vue with Vite" : "Vite"; }
  else if (scripts.build) plan.frameworkLabel = "JavaScript project with a build script";
  else { const idx = rel.includes("index.html"); return { ...plan, framework: idx ? "static" : "unsupported", frameworkLabel: idx ? "Static site with package.json" : "Unrecognized project", supported: idx, issues: idx ? issues : [...issues, "No build script and no index.html."] }; }

  const lock = LOCKS.find(([f]) => rel.includes(f));
  const pmField = typeof pkg.packageManager === "string" ? (pkg.packageManager.split("@")[0] as PackageManager) : null;
  plan.packageManager = lock?.[1] ?? (pmField && pmField in INSTALL ? pmField : "npm");
  plan.lockfile = lock?.[0] ?? null;
  if (!lock) issues.push("No lockfile found. Builds need one (package-lock.json, bun.lock, pnpm-lock.yaml or yarn.lock) so the exact same packages install each time.");
  plan.installCommand = INSTALL[plan.packageManager];
  plan.buildCommand = scripts.build ? `${RUN[plan.packageManager]} build` : null;
  if (!scripts.build) issues.push('package.json has no "build" script.');

  const cfgName = rel.find((p) => /^vite\.config\.(t|j|mj|mt)s$/.test(p));
  const cfg = cfgName ? read(root + cfgName) ?? "" : "";
  plan.outputDir = cfg.match(/outDir\s*:\s*["']([\w./-]+)["']/)?.[1]?.replace(/^\.\//, "") ?? "dist";
  if (plan.outputDir.includes("..")) { issues.push("The output folder points outside the project."); plan.outputDir = "dist"; }
  const engines = (pkg.engines as Record<string, string> | undefined)?.node;
  const nvm = read(root + ".nvmrc") ?? read(root + ".node-version");
  plan.nodeVersion = (nvm?.trim() || engines || "20").slice(0, 20);

  const env = new Set<string>();
  for (const p of rel) {
    if (!/^(src|app)\/.*\.(t|j)sx?$|^index\.html$/.test(p) && !ENV_EXAMPLE.test(p)) continue;
    const t = read(root + p); if (!t) continue;
    for (const m of t.matchAll(/\b(VITE_[A-Z0-9_]{1,60})\b/g)) env.add(m[1]);
    if (env.size > 50) break;
  }
  plan.publicEnv = [...env].sort();
  if (plan.publicEnv.length) notes.push("These public settings are built into the site and visible to every visitor. Never put private keys in them.");
  if (has("@supabase/supabase-js")) notes.push("This app uses Supabase. Deploying the frontend doesn't set up, migrate or secure that backend.");
  if (rel.some((p) => p === "src/integrations/supabase/client.ts")) notes.push("Looks like a Lovable export.");
  plan.needsBuild = true;
  plan.supported = issues.every((i) => !/server|Unrecognized/.test(i)) ;
  return plan;
}

/** User edits to build settings: validated, allow-listed shapes only. */
export function validateBuildSettings(s: Record<string, unknown>): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const cmd = /^(npm (ci|install|run [\w:-]+)|pnpm (install( --frozen-lockfile)?|run [\w:-]+)|yarn( install( --frozen-lockfile)?| [\w:-]+)?|bun (install( --frozen-lockfile)?|run [\w:-]+))$/;
  for (const k of ["installCommand", "buildCommand"]) if (s[k] != null && !(typeof s[k] === "string" && cmd.test(s[k] as string))) errors.push(`${k} must be a standard package-manager command.`);
  if (s.outputDir != null && !(typeof s.outputDir === "string" && /^[\w][\w./-]{0,80}$/.test(s.outputDir) && !s.outputDir.includes(".."))) errors.push("outputDir must be a folder inside the project.");
  if (s.root != null && !(typeof s.root === "string" && /^([\w.-]+\/){0,6}$/.test(s.root) && !s.root.includes(".."))) errors.push("root must be a folder path ending in /.");
  if (s.nodeVersion != null && !(typeof s.nodeVersion === "string" && /^(1[8-9]|2[0-4])(\.\d+){0,2}$/.test(s.nodeVersion))) errors.push("nodeVersion must be 18–24.");
  if (s.publicEnv != null) {
    if (!(typeof s.publicEnv === "object" && !Array.isArray(s.publicEnv))) errors.push("publicEnv must be an object.");
    else for (const [k, v] of Object.entries(s.publicEnv as Record<string, unknown>)) {
      if (!/^VITE_[A-Z0-9_]{1,60}$/.test(k)) errors.push(`${k}: public settings must start with VITE_.`);
      else if (typeof v !== "string" || v.length > 500) errors.push(`${k}: value must be text under 500 characters.`);
      else if (looksSecret(v)) errors.push(`${k}: this looks like a private key. Private keys can't go into a website.`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export const BUILD_STATUS_LABEL: Record<string, string> = {
  received: "Received", validating: "Validating", awaiting_configuration: "Needs settings", awaiting_service: "Waiting for build service",
  queued: "Queued", building: "Building", validating_artifacts: "Checking output", completed: "Build completed",
  awaiting_approval: "Awaiting approval", ready: "Ready to deploy", deployed: "Deployed", failed: "Failed", cancelled: "Cancelled",
};
export const ACTIVE_BUILD = ["received", "validating", "queued", "building", "validating_artifacts"];
export const CANCELLABLE = ["received", "validating", "awaiting_configuration", "awaiting_service", "queued", "building"];

/** Which status a new build request lands in. No provider ⇒ honest "awaiting_service", never a fake success. */
export function initialBuildStatus(plan: Pick<BuildPlan, "supported" | "issues" | "needsBuild">, providerConfigured: boolean): string {
  if (!plan.supported || !plan.needsBuild) return "failed";
  if (plan.issues.length) return "awaiting_configuration";
  return providerConfigured ? "queued" : "awaiting_service";
}
