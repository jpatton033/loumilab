// GitHub source import for Spaces (GitHub App, read-only contents + metadata).
// Tokens are short-lived installation tokens minted server-side; nothing reaches the browser or builds.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { SignJWT, importPKCS8 } from "npm:jose@5";
import { admin, requireUser } from "../_shared/auth.ts";
import { signServe, verifyServe } from "../_shared/spacesToken.ts";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const APP_ID = Deno.env.get("SPACES_GITHUB_APP_ID");
const APP_SLUG = Deno.env.get("SPACES_GITHUB_APP_SLUG");
const KEY = Deno.env.get("SPACES_GITHUB_PRIVATE_KEY");
const configured = !!(APP_ID && APP_SLUG && KEY);
const name = z.string().regex(/^[\w.-]{1,100}$/);

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), workspace_id: z.string().uuid() }),
  z.object({ action: z.literal("install_url"), workspace_id: z.string().uuid() }),
  z.object({ action: z.literal("callback"), installation_id: z.coerce.number().int().positive(), state: z.string().max(600) }),
  z.object({ action: z.literal("disconnect"), workspace_id: z.string().uuid(), installation_id: z.number().int().positive() }),
  z.object({ action: z.literal("repos"), workspace_id: z.string().uuid(), installation_id: z.number().int().positive() }),
  z.object({ action: z.literal("branches"), workspace_id: z.string().uuid(), installation_id: z.number().int().positive(), owner: name, repo: name }),
  z.object({ action: z.literal("import"), app_id: z.string().uuid(), installation_id: z.number().int().positive(), owner: name, repo: name, branch: z.string().regex(/^[\w./-]{1,200}$/).refine((b) => !b.includes("..")) }),
]);

async function appJwt() {
  const key = await importPKCS8(KEY!.replace(/\\n/g, "\n"), "RS256");
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({}).setProtectedHeader({ alg: "RS256" }).setIssuedAt(now - 60).setExpirationTime(now + 540).setIssuer(APP_ID!).sign(key);
}
const gh = (path: string, token: string, init: RequestInit = {}) =>
  fetch(`https://api.github.com${path}`, { ...init, headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "loumilab-spaces", ...(init.headers ?? {}) } });
async function installToken(id: number) {
  const r = await gh(`/app/installations/${id}/access_tokens`, await appJwt(), { method: "POST", body: JSON.stringify({ permissions: { contents: "read", metadata: "read" } }) });
  if (!r.ok) throw new Error("GitHub refused access to that installation.");
  return (await r.json()).token as string;
}
const rank = async (ws: string, uid: string) => Number((await admin.rpc("spaces_role_rank", { _ws: ws, _uid: uid })).data ?? 0);
const linked = async (ws: string, inst: number) => !!(await admin.from("spaces_github_connections").select("id").eq("workspace_id", ws).eq("installation_id", inst).maybeSingle()).data;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  let body: z.infer<typeof Body>;
  try { const p = Body.safeParse(await req.json()); if (!p.success) return json({ error: "Invalid request", fields: p.error.flatten().fieldErrors }, 400); body = p.data; }
  catch { return json({ error: "Invalid JSON" }, 400); }
  const user = await requireUser(req);
  if (!user) return json({ error: "Sign in required" }, 401);

  if (body.action === "status") {
    if (await rank(body.workspace_id, user.id) < 1) return json({ error: "Not allowed" }, 403);
    if (!configured) return json({ configured: false, connections: [] });
    const { data } = await admin.from("spaces_github_connections").select("installation_id,account_login,created_at").eq("workspace_id", body.workspace_id);
    return json({ configured: true, connections: data ?? [] });
  }
  if (!configured) return json({ error: "GitHub import isn't set up yet.", code: "not_configured" }, 503);

  if (body.action === "install_url") {
    if (await rank(body.workspace_id, user.id) < 3) return json({ error: "Only owners and administrators can connect GitHub." }, 403);
    const state = await signServe({ a: body.workspace_id, v: user.id, e: Math.floor(Date.now() / 1000) + 900 });
    return json({ url: `https://github.com/apps/${APP_SLUG}/installations/new?state=${encodeURIComponent(state)}` });
  }
  if (body.action === "callback") {
    const st = await verifyServe(body.state);
    if (!st || st.v !== user.id) return json({ error: "This GitHub link expired. Try connecting again." }, 400);
    if (await rank(st.a, user.id) < 3) return json({ error: "Not allowed" }, 403);
    const r = await gh(`/app/installations/${body.installation_id}`, await appJwt());
    if (!r.ok) return json({ error: "GitHub installation not found." }, 400);
    const inst = await r.json();
    await admin.from("spaces_github_connections").upsert({ workspace_id: st.a, installation_id: body.installation_id, account_login: inst.account?.login ?? null, connected_by: user.id }, { onConflict: "workspace_id,installation_id" });
    return json({ ok: true, workspace_id: st.a });
  }
  if (body.action === "disconnect") {
    if (await rank(body.workspace_id, user.id) < 3) return json({ error: "Not allowed" }, 403);
    await admin.from("spaces_github_connections").delete().eq("workspace_id", body.workspace_id).eq("installation_id", body.installation_id);
    return json({ ok: true });
  }
  if (body.action === "repos" || body.action === "branches") {
    if (await rank(body.workspace_id, user.id) < 2 || !await linked(body.workspace_id, body.installation_id)) return json({ error: "Not allowed" }, 403);
    const t = await installToken(body.installation_id);
    if (body.action === "repos") {
      const r = await gh(`/installation/repositories?per_page=100`, t); const j = await r.json();
      return json({ repos: (j.repositories ?? []).map((x: Record<string, unknown>) => ({ owner: (x.owner as { login: string }).login, name: x.name, private: x.private, default_branch: x.default_branch })) });
    }
    const r = await gh(`/repos/${body.owner}/${body.repo}/branches?per_page=100`, t);
    if (!r.ok) return json({ error: "Repository not available." }, 404);
    return json({ branches: (await r.json()).map((b: { name: string; commit: { sha: string } }) => ({ name: b.name, sha: b.commit.sha })) });
  }
  // import: fetch the branch head as a ZIP into the app's upload area; spaces-api deploy then inspects it like any upload.
  const { data: app } = await admin.from("spaces_apps").select("id,workspace_id").eq("id", body.app_id).maybeSingle();
  if (!app) return json({ error: "App not found" }, 404);
  if (!(await admin.rpc("spaces_can_manage_app", { _app: app.id, _uid: user.id })).data || !await linked(app.workspace_id, body.installation_id)) return json({ error: "Not allowed" }, 403);
  const t = await installToken(body.installation_id);
  const br = await gh(`/repos/${body.owner}/${body.repo}/branches/${encodeURIComponent(body.branch)}`, t);
  if (!br.ok) return json({ error: "Branch not found." }, 404);
  const sha = (await br.json()).commit.sha as string;
  const z1 = await gh(`/repos/${body.owner}/${body.repo}/zipball/${sha}`, t);
  if (!z1.ok) return json({ error: "Couldn't download the repository." }, 502);
  const bytes = new Uint8Array(await z1.arrayBuffer());
  if (bytes.length > 50 * 1024 * 1024) return json({ error: "Repository download is over 50 MB." }, 400);
  const path = `uploads/${app.id}/github-${sha.slice(0, 12)}-${crypto.randomUUID()}.zip`;
  const { error } = await admin.storage.from("spaces-artifacts").upload(path, bytes, { contentType: "application/zip" });
  if (error) return json({ error: "Couldn't store the download." }, 500);
  return json({ ok: true, upload_path: path, commit: sha, notes: `GitHub ${body.owner}/${body.repo}@${body.branch} ${sha.slice(0, 7)}` });
});
