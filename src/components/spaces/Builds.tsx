import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { spacesApi } from "@/lib/spaces/client";
import { BUILD_STATUS_LABEL, CANCELLABLE, type BuildPlan } from "../../../supabase/functions/_shared/spacesSource";

type Build = Tables<"spaces_builds">;
type Version = Tables<"spaces_versions">;
const sel = "h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground";

async function gh<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("spaces-github", { body });
  if (error) { let m = error.message; try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) m = j.error; } catch { /* keep */ } throw new Error(m); }
  return data as T;
}

const planOf = (v: Version) => (v.classification as { build?: BuildPlan } | null)?.build ?? null;

export function BuildPlanCard({ plan }: { plan: BuildPlan }) {
  const rows: [string, string | null][] = [["Project", plan.frameworkLabel], ["Folder", plan.root || "top level"], ["Package manager", plan.packageManager], ["Install", plan.installCommand], ["Build", plan.buildCommand], ["Output folder", plan.outputDir], ["Node", plan.nodeVersion]];
  return (
    <div className="w-full rounded-2xl border border-border p-4 text-xs">
      <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-mono text-foreground">{v}</dd></div>)}</dl>
      {plan.publicEnv.length > 0 && <p className="mt-2 text-muted-foreground">Public settings it reads: <span className="font-mono text-foreground">{plan.publicEnv.join(", ")}</span></p>}
      {plan.sensitiveFiles.length > 0 && <p className="mt-2 text-muted-foreground">Left out as possible secrets: {plan.sensitiveFiles.join(", ")}</p>}
      {plan.issues.map((i) => <p key={i} className="mt-2 text-destructive">{i}</p>)}
      {plan.notes.map((n) => <p key={n} className="mt-2 text-muted-foreground">{n}</p>)}
    </div>
  );
}

export function BuildsPanel({ appId, versions, canManage }: { appId: string; versions: Version[]; canManage: boolean }) {
  const [builds, setBuilds] = useState<Build[]>([]);
  const load = async () => { const { data } = await supabase.from("spaces_builds").select("*").eq("app_id", appId).order("created_at", { ascending: false }).limit(50); setBuilds(data ?? []); };
  useEffect(() => { load(); }, [appId]);
  const sources = versions.filter((v) => v.status === "build_required" && v.source_path && planOf(v));
  const request = async (v: Version) => { try { const r = await spacesApi<{ build: { status: string } }>({ action: "request_build", app_id: appId, version_id: v.id }); toast(BUILD_STATUS_LABEL[r.build.status] ?? r.build.status); } catch (e) { toast.error((e as Error).message); } load(); };
  const cancel = async (b: Build) => { try { await spacesApi({ action: "cancel_build", app_id: appId, build_id: b.id }); toast("Cancelled."); } catch (e) { toast.error((e as Error).message); } load(); };
  return (
    <div className="space-y-8">
      <p className="max-w-2xl rounded-2xl border border-border p-4 text-sm text-muted-foreground"><strong className="text-foreground">Automated builds are unavailable.</strong> Spaces reads your source and works out how to build it, but no build execution service is enabled. A request is recorded as failed immediately, not left in a queue. Nothing runs. Build on your own computer and upload the output folder instead.</p>
      <section>
        <h3 className="text-sm font-medium text-foreground">Source versions</h3>
        <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
          {sources.length === 0 && <li className="p-5 text-sm text-muted-foreground">No source uploads yet. Upload a source ZIP or import from GitHub on the Deploy tab.</li>}
          {sources.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-3 p-5 text-sm">
              <span className="font-medium text-foreground">#{v.number}</span><span className="text-muted-foreground">{v.notes ?? "Source ZIP"}</span>
              {canManage && <Button size="sm" variant="outline" className="ml-auto" onClick={() => request(v)}>Request build</Button>}
              <BuildPlanCard plan={planOf(v)!} />
            </li>))}
        </ul>
      </section>
      <section>
        <h3 className="text-sm font-medium text-foreground">Build history</h3>
        <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
          {builds.length === 0 && <li className="p-5 text-sm text-muted-foreground">No builds yet.</li>}
          {builds.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 p-5 text-sm">
              <span className={b.status === "failed" ? "text-destructive" : "text-foreground"}>{BUILD_STATUS_LABEL[b.status] ?? b.status}</span>
              <span className="text-muted-foreground">{b.source_kind === "github" ? `GitHub${b.commit_sha ? ` · ${b.commit_sha.slice(0, 7)}` : ""}` : "Source ZIP"} · {new Date(b.created_at).toLocaleString()}</span>
              {canManage && CANCELLABLE.includes(b.status) && <Button size="sm" variant="ghost" className="ml-auto" onClick={() => cancel(b)}>Cancel</Button>}
              {b.failure && <p className="w-full text-xs text-destructive">{b.failure}</p>}
              {b.log.length > 0 && <pre className="w-full whitespace-pre-wrap rounded-xl bg-muted p-3 text-xs text-muted-foreground">{b.log.join("\n")}</pre>}
            </li>))}
        </ul>
      </section>
    </div>
  );
}

type Conn = { installation_id: number; account_login: string | null };
type Repo = { owner: string; name: string; private: boolean; default_branch: string };

/** Import from GitHub: hands a stored ZIP path to the normal inspect flow. */
export function GitHubImport({ appId, workspaceId, canConnect, onImported }: { appId: string; workspaceId: string; canConnect: boolean; onImported: (path: string, notes: string) => void }) {
  const [st, setSt] = useState<{ configured: boolean; connections: Conn[] } | null>(null);
  const [repos, setRepos] = useState<Repo[]>([]); const [repo, setRepo] = useState(""); const [branches, setBranches] = useState<string[]>([]); const [branch, setBranch] = useState(""); const [busy, setBusy] = useState(false);
  const inst = st?.connections[0]?.installation_id;
  useEffect(() => { gh<typeof st>({ action: "status", workspace_id: workspaceId }).then(setSt).catch(() => setSt({ configured: false, connections: [] })); }, [workspaceId]);
  useEffect(() => { if (inst) gh<{ repos: Repo[] }>({ action: "repos", workspace_id: workspaceId, installation_id: inst }).then((r) => setRepos(r.repos)).catch((e) => toast.error(e.message)); }, [inst, workspaceId]);
  useEffect(() => {
    const r = repos.find((x) => `${x.owner}/${x.name}` === repo); if (!r || !inst) return;
    gh<{ branches: { name: string }[] }>({ action: "branches", workspace_id: workspaceId, installation_id: inst, owner: r.owner, repo: r.name }).then((b) => { setBranches(b.branches.map((x) => x.name)); setBranch(r.default_branch); }).catch((e) => toast.error(e.message));
  }, [repo]);
  if (!st) return <p className="text-sm text-muted-foreground">Checking GitHub…</p>;
  if (!st.configured) return <p className="rounded-2xl border border-border p-4 text-sm text-muted-foreground"><strong className="text-foreground">Connect GitHub — setup pending.</strong> GitHub import is built but Loumilab hasn't finished registering the Spaces GitHub app yet. Until then, download your repository as a ZIP and upload it as source code.</p>;
  if (!inst) return canConnect
    ? <Button variant="outline" onClick={async () => { try { const r = await gh<{ url: string }>({ action: "install_url", workspace_id: workspaceId }); window.location.href = r.url; } catch (e) { toast.error((e as Error).message); } }}>Connect GitHub</Button>
    : <p className="text-sm text-muted-foreground">Ask a workspace owner or administrator to connect GitHub.</p>;
  const go = async () => {
    const r = repos.find((x) => `${x.owner}/${x.name}` === repo); if (!r) return;
    setBusy(true);
    try { const out = await gh<{ upload_path: string; notes: string }>({ action: "import", app_id: appId, installation_id: inst, owner: r.owner, repo: r.name, branch }); onImported(out.upload_path, out.notes); }
    catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Connected to GitHub{st.connections[0].account_login ? ` as ${st.connections[0].account_login}` : ""}. Spaces can only read the repositories you chose.</p>
      <select className={`${sel} w-full`} aria-label="Repository" value={repo} onChange={(e) => setRepo(e.target.value)}><option value="">Choose a repository</option>{repos.map((r) => <option key={`${r.owner}/${r.name}`} value={`${r.owner}/${r.name}`}>{r.owner}/{r.name}{r.private ? " (private)" : ""}</option>)}</select>
      {branches.length > 0 && <select className={`${sel} w-full`} aria-label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)}>{branches.map((b) => <option key={b}>{b}</option>)}</select>}
      <div className="flex gap-2">
        <Button disabled={!repo || !branch || busy} onClick={go}>{busy ? "Importing…" : "Import"}</Button>
        {canConnect && <Button variant="ghost" onClick={async () => { await gh({ action: "disconnect", workspace_id: workspaceId, installation_id: inst }); setSt({ ...st, connections: [] }); }}>Disconnect</Button>}
      </div>
    </div>
  );
}

/** GitHub sends people back here after they install the app. */
export function GitHubCallback() {
  const [p] = useSearchParams(); const nav = useNavigate();
  useEffect(() => {
    const id = p.get("installation_id"), state = p.get("state"), code = p.get("code");
    if (!id || !state || !code) { nav("/spaces/app", { replace: true }); return; }
    gh({ action: "callback", installation_id: Number(id), state, code }).then(() => toast.success("GitHub connected.")).catch((e) => toast.error(e.message)).finally(() => nav("/spaces/app", { replace: true }));
  }, []);
  return <p className="p-10 text-sm text-muted-foreground">Connecting GitHub…</p>;
}
