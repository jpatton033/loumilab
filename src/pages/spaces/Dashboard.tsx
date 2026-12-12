import { customerHost, customerHref, customerUrl } from "@/lib/siteAddress";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import SpacesDomains from "@/components/domains/SpacesDomains";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { fmtBytes, ROLE_RANK, slugify, spacesApi, useSessionUser, type Role } from "@/lib/spaces/client";
import { useDesignation } from "@/lib/spaces/designation";
import { OfficialBadge } from "@/components/spaces/OfficialBadge";
import { SpacesAccountLegal, SpacesAgreementPrompt } from "@/components/legal/SpacesLegal";
import { eventLabel, ActivityFeed, DeployHistory, DepsSummary, IncomingTransfers, LifecyclePanel, ROLE_LABEL, UsagePanel, WorkspaceSettings, type DepReport } from "@/components/spaces/AppOps";
import { BuildsPanel, GitHubImport, GitHubCallback } from "@/components/spaces/Builds";
import { DocumentationPanel, ConfigurationPanel, SharingPanel, NotificationCenter, OrganizationPanel } from "@/components/spaces/Management";
import SpacesLibrary from "./Library";
import { VersionCompare } from "@/components/spaces/VersionCompare";
import { AppIdentity } from "@/components/spaces/AppIdentity";
import { LIMITS, KIND_LABEL, STATUS_LABEL, type ArchiveKind, type VersionStatus } from "@/lib/spaces/spec";

type App = Tables<"spaces_apps">;
type Version = Tables<"spaces_versions">;
type Ws = Tables<"spaces_workspaces"> & { role: Role };
const sel = "h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground";
const BUILT = ["traditional", "ai-assisted", "hybrid", "open-source", "unspecified"];
const VIS: Record<string, string> = { private: "Private — admins and the creator", workspace: "Workspace — all members", link: "Anyone with the link" };

function useWorkspaces(uid?: string) {
  const [list, setList] = useState<Ws[] | null>(null);
  const [current, setCurrent] = useState<string | null>(() => localStorage.getItem("spaces.ws"));
  const load = useCallback(async () => {
    if (!uid) return;
    const { data: mem } = await supabase.from("spaces_members").select("workspace_id, role").eq("user_id", uid);
    const { data: ws } = await supabase.from("spaces_workspaces").select("*");
    const out = (ws ?? []).map((w) => {
      const direct=(mem??[]).find(m=>m.workspace_id===w.id)?.role as Role|undefined;
      const parent=(mem??[]).find(m=>m.workspace_id===w.parent_id)?.role as Role|undefined;
      const inherited=parent && ROLE_RANK[parent]>=3 ? "admin" : "viewer";
      return {...w,role:direct&&ROLE_RANK[direct]>=ROLE_RANK[inherited]?direct:inherited as Role};
    });
    setList(out);
    setCurrent((c) => (c && out.some((w) => w.id === c) ? c : out[0]?.id ?? null));
  }, [uid]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (current) localStorage.setItem("spaces.ws", current); }, [current]);
  return { list, current: list?.find((w) => w.id === current) ?? null, setCurrent, reload: load };
}

export default function SpacesDashboard() {
  const user = useSessionUser();
  const ws = useWorkspaces(user?.id);
  if (user === null) return <Navigate to="/spaces/sign-in?next=/spaces/app" replace />;
  if (user === undefined || ws.list === null) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading…</div>;
  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Dashboard | Loumilab Spaces" description="Manage your Spaces apps." path="/spaces/app" noindex />
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/spaces" className="font-hero text-lg font-semibold text-foreground">Spaces<span className="text-dot">.</span></Link>
          {ws.list.length > 0 && (
            <select aria-label="Workspace" className={sel} value={ws.current?.id} onChange={(e) => ws.setCurrent(e.target.value)}>
              {ws.list.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          )}
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <Link className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground" to="/spaces/app">Library</Link>
            <Link className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground" to="/spaces/app/discover">Discover</Link>
            <Link className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground" to="/spaces/app/notifications">Notifications</Link>
            {ws.current && <Link className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground" to="/spaces/app/workspace">Members</Link>}
            <Link className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground" to="/spaces/specification">Docs</Link>
            <Link className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground" to="/spaces/app/account">Account</Link>
            <Link className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground" to="/sign-out?portal=spaces">Sign out</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <SpacesAgreementPrompt workspaceId={ws.current?.id} />
        {!ws.current ? <CreateWorkspace onDone={async (id) => { ws.setCurrent(id); await ws.reload(); }} first /> : (
          <Routes>
            <Route index element={<Library ws={ws.current} uid={user.id} />} />
            <Route path="workspace" element={<Members ws={ws.current} uid={user.id} onChanged={ws.reload} onNew={async (id) => { ws.setCurrent(id); await ws.reload(); }} />} />
            <Route path="apps/:id" element={<AppDetail ws={ws.current} workspaces={ws.list} />} />
            <Route path="github" element={<GitHubCallback />} />
            <Route path="discover" element={<SpacesLibrary embedded />} />
            <Route path="notifications" element={<NotificationCenter />} />
            <Route path="organization" element={<OrganizationPanel ws={ws.current} workspaces={ws.list} onDone={ws.reload} />} />
            <Route path="account" element={<SpacesAccountLegal />} />
          </Routes>
        )}
      </main>
    </div>
  );
}

function CreateWorkspace({ onDone, first }: { onDone: (id: string) => void; first?: boolean }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState(first ? "personal" : "team");
  const go = async () => {
    const { data, error } = await supabase.rpc("spaces_create_workspace", { _name: name || "My workspace", _kind: kind });
    if (error) return toast.error(error.message);
    window.__lovableEvents?.track?.("project.spaces_workspace_created",{kind});
    onDone(data as string);
  };
  return (
    <div className={first ? "mx-auto max-w-lg py-16 text-center" : ""}>
      {first && <><h1 className="font-hero text-4xl font-semibold text-foreground">Create your first workspace.</h1><p className="mt-3 text-muted-foreground">A workspace holds your apps and the people who work on them.</p></>}
      <div className="mt-8 flex gap-2"><Input placeholder="Workspace name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /><select aria-label="Workspace type" className={sel} value={kind} onChange={(e) => setKind(e.target.value)}><option value="personal">Personal</option><option value="team">Team</option><option value="organization">Organization</option></select><Button onClick={go}>Create</Button></div>
    </div>
  );
}

/* ---------------- Library ---------------- */
function Library({ ws, uid }: { ws: Ws; uid: string }) {
  const [apps, setApps] = useState<App[] | null>(null);
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [q, setQ] = useState(""); const [folder, setFolder] = useState(""); const [view, setView] = useState<"active" | "archived" | "favorites">("active");
  const [open, setOpen] = useState(false);
  const load = useCallback(async () => {
    const [{ data }, { data: f }] = await Promise.all([
      supabase.from("spaces_apps").select("*").eq("workspace_id", ws.id).order("updated_at", { ascending: false }),
      supabase.from("spaces_favorites").select("app_id").eq("user_id", uid),
    ]);
    setApps(data ?? []); setFavs(new Set((f ?? []).map((x) => x.app_id)));
  }, [ws.id, uid]);
  useEffect(() => { load(); }, [load]);
  const folders = useMemo(() => [...new Set((apps ?? []).map((a) => a.folder).filter(Boolean))] as string[], [apps]);
  const shown = (apps ?? []).filter((a) =>
    (view === "favorites" ? favs.has(a.id) : a.status === view) && (!folder || a.folder === folder) &&
    (!q || [a.name, a.description, a.slug, ...a.tags].join(" ").toLowerCase().includes(q.toLowerCase())));
  const toggleFav = async (id: string) => {
    if (favs.has(id)) await supabase.from("spaces_favorites").delete().eq("user_id", uid).eq("app_id", id);
    else await supabase.from("spaces_favorites").insert({ user_id: uid, app_id: id });
    load();
  };
  const canCreate = ROLE_RANK[ws.role] >= 2;
  const live = (apps ?? []).filter((a) => a.current_version_id && a.status === "active").length;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Library · {ws.kind === "personal" ? "Personal" : ws.kind === "team" ? "Team" : "Organization"} workspace · {ROLE_LABEL[ws.role] ?? ws.role}</p><h1 className="mt-2 font-hero text-4xl font-semibold text-foreground">{ws.name}.</h1></div>
        {canCreate && <Button onClick={() => setOpen(true)}>New app</Button>}
      </div>
      <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border text-sm">
        {[["Apps", apps?.length ?? 0], ["Live", live], ["Archived", (apps ?? []).filter((a) => a.status === "archived").length]].map(([k, v]) => (
          <div key={k as string} className="bg-background p-5"><dt className="text-muted-foreground">{k}</dt><dd className="mt-1 font-hero text-2xl font-semibold text-foreground">{v}</dd></div>))}
      </dl>
      <div className="mt-8 flex flex-wrap gap-2">
        <Input className="max-w-xs" placeholder="Search apps, tags…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="View" className={sel} value={view} onChange={(e) => setView(e.target.value as typeof view)}><option value="active">Active</option><option value="favorites">Favorites</option><option value="archived">Archived</option></select>
        {folders.length > 0 && <select aria-label="Folder" className={sel} value={folder} onChange={(e) => setFolder(e.target.value)}><option value="">All folders</option>{folders.map((f) => <option key={f}>{f}</option>)}</select>}
      </div>
      {apps === null ? <p className="mt-10 text-sm text-muted-foreground">Loading…</p> : shown.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">{apps.length ? "No apps match." : canCreate ? "No apps yet. Create one, then upload a ZIP of your build." : "No apps you can open yet."}</div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a) => (
            <li key={a.id} className="glow-hover relative rounded-3xl border border-border bg-card p-6">
              <button aria-label={favs.has(a.id) ? "Remove favorite" : "Add favorite"} onClick={() => toggleFav(a.id)} className="absolute right-4 top-4 grid h-10 w-10 place-items-center text-lg text-muted-foreground hover:text-foreground">{favs.has(a.id) ? "★" : "☆"}</button>
              <Link to={`/spaces/app/apps/${a.id}`} className="block">
                <div className="flex items-center gap-3"><AppIdentity name={a.name} iconUrl={a.icon_url}/><p className="pr-10 font-hero text-xl font-semibold text-foreground">{a.name}</p></div>
                <p className="mt-1 text-xs text-muted-foreground">{a.current_version_id ? "Live" : "Not deployed"} · {a.visibility}{a.folder ? ` · ${a.folder}` : ""}</p>
                {a.description && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{a.description}</p>}
                {a.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{a.tags.map((t) => <span key={t} className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">{t}</span>)}</div>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <NewApp ws={ws} uid={uid} open={open} onOpenChange={setOpen} />
    </>
  );
}

function NewApp({ ws, uid, open, onOpenChange }: { ws: Ws; uid: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const nav = useNavigate();
  const [name, setName] = useState(""); const [slug, setSlug] = useState(""); const [built, setBuilt] = useState("unspecified"); const [vis, setVis] = useState("private");
  const save = async () => {
    const s = slug || slugify(name);
    if (!/^[a-z0-9]([a-z0-9-]{1,46}[a-z0-9])$/.test(s)) return toast.error("Address must be 3–48 lowercase letters, numbers or dashes.");
    const { data, error } = await supabase.from("spaces_apps").insert({ workspace_id: ws.id, name, slug: s, built_with: built, visibility: vis, created_by: uid }).select("id").single();
    if (error) return toast.error(error.code === "23505" ? "That address is taken." : error.message);
    window.__lovableEvents?.track?.("project.spaces_app_created");
    onOpenChange(false); nav(`/spaces/app/apps/${data.id}`);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>New app</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <label className="block text-sm">Name<Input className="mt-1" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setSlug(slugify(e.target.value)); }} /></label>
          <label className="block text-sm">Address name<Input className="mt-1" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} /></label><p className="text-xs text-muted-foreground">Your confirmed public web address appears after deployment. Private apps open inside Spaces.</p>
          <label className="block text-sm">How it was built<select className={`${sel} mt-1 w-full`} value={built} onChange={(e) => setBuilt(e.target.value)}>{BUILT.map((b) => <option key={b}>{b}</option>)}</select></label>
          <label className="block text-sm">Who can open it<select className={`${sel} mt-1 w-full`} value={vis} onChange={(e) => setVis(e.target.value)}>{Object.entries(VIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        <DialogFooter><Button onClick={save} disabled={!name.trim()}>Create app</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- App detail ---------------- */
type Ev = Tables<"spaces_passport_events">;

function AppDetail({ ws: activeWs, workspaces }: { ws: Ws; workspaces: Ws[] }) {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const [app, setApp] = useState<App | null | undefined>(undefined);
  const [versions, setVersions] = useState<Version[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [canManage, setCanManage] = useState(false);
  const designation = useDesignation(id);
  const load = useCallback(async () => {
    const { data: a } = await supabase.from("spaces_apps").select("*").eq("id", id).maybeSingle();
    setApp(a);
    if (!a) return;
    const [{ data: v }, { data: e }, { data: m }] = await Promise.all([
      supabase.from("spaces_versions").select("*").eq("app_id", id).order("number", { ascending: false }),
      supabase.from("spaces_passport_events").select("*").eq("app_id", id).order("created_at", { ascending: false }).limit(200),
      supabase.rpc("spaces_can_manage_app", { _app: id, _uid: (await supabase.auth.getUser()).data.user!.id }),
    ]);
    setVersions(v ?? []); setEvents(e ?? []); setCanManage(m === true);
  }, [id]);
  useEffect(() => { load(); }, [load]);
  if (app === undefined) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (app === null) return <p className="text-muted-foreground">This app doesn't exist or you don't have access. <Link className="underline" to="/spaces/app">Back to Library</Link></p>;
  const ws=workspaces.find(w=>w.id===app.workspace_id)??{...activeWs,id:app.workspace_id,name:"Shared application",role:"viewer" as Role};
  const live = versions.find((v) => v.id === app.current_version_id);
  const storage = versions.filter((v) => v.status !== "failed").reduce((s, v) => s + Number(v.total_bytes), 0);
  const exportZip = async () => {
    try { const r = await spacesApi<{ url: string }>({ action: "export", app_id: app.id }); window.location.href = r.url; load(); }
    catch (e) { toast.error((e as Error).message); }
  };
  const passport = async () => {
    try {
      const r = await spacesApi({ action: "passport", app_id: app.id });
      const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }));
      Object.assign(document.createElement("a"), { href: url, download: `${app.slug}-passport.json` }).click();
    } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <>
      <Link to="/spaces/app" className="text-sm text-muted-foreground hover:text-foreground">← Library</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div><div className="flex items-center gap-3"><AppIdentity name={app.name} iconUrl={app.icon_url}/><h1 className="font-hero text-4xl font-semibold text-foreground">{app.name}.</h1></div><p className="mt-2 text-sm text-muted-foreground">{app.slug} · {app.built_with} · {app.status}</p><div className="mt-2"><OfficialBadge d={designation} owner={ws.name} /></div></div>
        <div className="flex flex-wrap gap-2">
          {live && app.status === "active" && <Button asChild><a href={customerHref("space", app.slug)} target="_blank" rel="noreferrer">Open app</a></Button>}
          {canManage && versions.some(v=>v.has_compiled||v.source_path) && <Button variant="outline" onClick={exportZip}>Export</Button>}
        </div>
      </div>
      <EdgePanel app={app} canManage={canManage} onDone={load} />
      {app.description && <p className="mt-6 max-w-3xl text-muted-foreground">{app.description}</p>}<p className="mt-4 text-sm text-muted-foreground">Owned by {ws.name}. Created {new Date(app.created_at).toLocaleDateString()}. Source: {app.built_with}. Published application specification and retained source status appear in Versions and Builds.</p>
      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border text-sm sm:grid-cols-4">
        {[["Status", live ? "Live" : "Not deployed"], ["Live version", live ? `#${live.number}${(live.manifest as { version?: string } | null)?.version ? ` · ${(live.manifest as { version: string }).version}` : ""}` : "—"], ["Storage", fmtBytes(storage)], ["Last deploy", versions[0] ? new Date(versions[0].created_at).toLocaleString() : "—"]].map(([k, v]) => (
          <div key={k} className="bg-background p-5"><dt className="text-muted-foreground">{k}</dt><dd className="mt-1 font-medium text-foreground">{v}</dd></div>))}
      </dl>
      <Tabs defaultValue={canManage ? "deploy" : "documentation"} className="mt-10">
        <TabsList className="h-auto flex flex-wrap justify-start gap-1">{canManage && <TabsTrigger value="deploy">Deploy</TabsTrigger>}<TabsTrigger value="versions">Versions</TabsTrigger><TabsTrigger value="builds">Builds</TabsTrigger><TabsTrigger value="history">History</TabsTrigger><TabsTrigger value="usage">Usage</TabsTrigger><TabsTrigger value="documentation">Documentation</TabsTrigger>{canManage && <TabsTrigger value="configuration">Configuration</TabsTrigger>}<TabsTrigger value="sharing">Sharing</TabsTrigger><TabsTrigger value="passport">Passport</TabsTrigger><TabsTrigger value="domains">Domains</TabsTrigger>{canManage && <TabsTrigger value="settings">Settings</TabsTrigger>}</TabsList>
        <TabsContent value="documentation"><DocumentationPanel app={app} canManage={canManage} onDone={load} /></TabsContent>
        {canManage && <TabsContent value="configuration"><ConfigurationPanel appId={app.id} /></TabsContent>}
        <TabsContent value="sharing"><SharingPanel app={app} canManage={canManage} onDone={load} /></TabsContent>
        {canManage && <TabsContent value="deploy"><Deploy app={app} ws={ws} onDone={load} /></TabsContent>}
        <TabsContent value="versions">
          {canManage && <VersionCompare appId={app.id} versions={versions} />}
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {versions.length === 0 && <li className="p-5 text-sm text-muted-foreground">No versions yet.</li>}
            {versions.map((v) => {
              const val = v.validation as { errors?: string[]; warnings?: string[] };
              return (
                <li key={v.id} className="flex flex-wrap items-center gap-4 p-5 text-sm">
                  <span className="font-medium text-foreground">#{v.number}</span>
                  <span className={v.status === "failed" || v.approval_status === "rejected" ? "text-destructive" : "text-foreground"}>{v.retired_at ? "Retired version" : v.id === app.current_version_id ? "Live" : v.approval_status === "pending" ? "Pending approval" : v.approval_status === "rejected" ? "Turned down" : STATUS_LABEL[v.status as VersionStatus] ?? v.status}</span>
                  <span className="text-muted-foreground">{KIND_LABEL[v.kind as ArchiveKind] ?? v.kind} · Compiled files: {v.has_compiled ? "yes" : "no"}{v.source_path ? " · Source kept" : ""}</span>
                  <span className="text-muted-foreground">{v.file_count} files · {fmtBytes(Number(v.total_bytes))} · {new Date(v.created_at).toLocaleString()}</span>
                  {val?.errors?.length ? <span className="w-full text-xs text-destructive">{val.errors.slice(0, 3).join(" · ")}</span> : null}
                  <DepsSummary deps={v.deps as DepReport | null} />
                  <p className="w-full text-xs text-muted-foreground">Author: {v.created_by===app.created_by?"Application creator":"Authorized workspace member"}.</p>{v.notes && <p className="w-full text-muted-foreground">{v.notes}</p>}
                  {canManage && ROLE_RANK[ws.role]>=3 && v.id!==app.current_version_id && !v.retired_at && <Button size="sm" variant="ghost" onClick={async()=>{if(!window.confirm(`Retire version #${v.number}? It can still be exported, but no longer previewed or made live.`))return;try{await spacesApi({action:"retire_version",app_id:app.id,version_id:v.id});toast.success("Version retired.");load();}catch(e){toast.error((e as Error).message);}}}>Retire version</Button>}
                  {canManage && v.status === "ready" && v.has_compiled && !v.retired_at && <Button size="sm" variant="outline" asChild><Link target="_blank" to={`/spaces/a/${app.slug}?preview=${v.id}&app=${app.id}`}>Review version #{v.number}</Link></Button>}
                  {v.approval_status === "pending" && ROLE_RANK[ws.role] >= 3 && (
                    <span className="ml-auto flex gap-2">
                      <Button size="sm" onClick={async () => { try { await spacesApi({ action: "decide_approval", app_id: app.id, version_id: v.id, approve: true }); toast.success(`Version #${v.number} approved and live.`); } catch (e) { toast.error((e as Error).message); } load(); }}>Approve</Button>
                      <Button size="sm" variant="ghost" onClick={async () => { try { await spacesApi({ action: "decide_approval", app_id: app.id, version_id: v.id, approve: false }); toast("Turned down."); } catch (e) { toast.error((e as Error).message); } load(); }}>Turn down</Button>
                    </span>)}
                  {canManage && v.status === "ready" && !v.retired_at && v.id !== app.current_version_id && v.approval_status !== "pending" && v.approval_status !== "rejected" && !app.retired_at && (
                    <Button size="sm" variant="outline" className="ml-auto" onClick={async () => { try { await spacesApi({ action: "rollback", app_id: app.id, version_id: v.id }); toast.success(`Version #${v.number} is live.`); load(); } catch (e) { toast.error((e as Error).message); } }}>Make live</Button>)}
                </li>);
            })}
          </ul>
        </TabsContent>
        <TabsContent value="builds"><BuildsPanel appId={app.id} versions={versions} canManage={canManage} /></TabsContent>
        <TabsContent value="history"><DeployHistory events={events} /></TabsContent>
        <TabsContent value="usage"><UsagePanel app={app} /></TabsContent>
        <TabsContent value="passport">
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Permanent ID <span className="font-mono text-foreground">{app.id}</span> · created {new Date(app.created_at).toLocaleDateString()}</p><Button variant="outline" size="sm" onClick={passport}>Download passport.json</Button></div>
          <dl className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-border bg-border text-sm sm:grid-cols-2">
            {[
              ["Owner", designation?.official ? "Loumilab" : ws.name],
              ["Publisher", designation?.official ? `Loumilab${designation.product_name ? ` · ${designation.product_name}` : ""}` : ws.name],
              ["Hosting provider", "Hosted on Loumilab Spaces"],
              ["Loumilab verification", designation?.official ? `Official Loumilab Project · verified ${designation.verified_at ? new Date(designation.verified_at).toLocaleDateString() : ""}` : "Independent project (not an official Loumilab product)"],
            ].map(([k, v]) => (<div key={k} className="bg-background p-4"><dt className="text-muted-foreground">{k}</dt><dd className="mt-1 text-foreground">{v}</dd></div>))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">Ownership and hosting are separate: being hosted on Spaces doesn't make an app an official Loumilab product. Only Loumilab can verify official projects.</p>
          <ol className="mt-6 border-l border-border pl-6">
            {events.map((e) => (
              <li key={e.id} className="relative pb-6"><span className="absolute -left-[29px] top-1.5 h-2 w-2 rounded-full bg-foreground" />
                <p className="text-sm font-medium text-foreground">{eventLabel(e.kind)}</p>
                <p className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()} {summary(e.detail)}</p></li>))}
          </ol>
        </TabsContent>
        <TabsContent value="domains"><SpacesDomains appId={app.id} slug={app.slug} canManage={canManage} /></TabsContent>
        {canManage && <TabsContent value="settings"><Settings app={app} ws={ws} workspaces={workspaces} onSaved={load} onDeleted={() => nav("/spaces/app")} /></TabsContent>}
      </Tabs>
    </>
  );
}
const EDGE: Record<string, string> = { off: "Not on the web", deploying: "Deploying", pending: "Activating address", live: "Live on the web", failed: "Deploy failed" };
function EdgePanel({ app, canManage, onDone }: { app: App; canManage: boolean; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const url = `https://${app.slug}.spaces.loumilab.com`;
  const run = async (action: "edge_sync" | "edge_check") => {
    setBusy(true);
    try { const r = await spacesApi<{ edge_status: string; error?: string }>({ action, app_id: app.id }); r.edge_status === "live" ? toast.success("Live on the web.") : r.error ? toast.error(r.error) : toast(EDGE[r.edge_status] ?? r.edge_status); }
    catch (e) { toast.error((e as Error).message); }
    setBusy(false); onDone();
  };
  const st = app.edge_status ?? "off";
  const reason = !app.current_version_id ? "Publish a static version to put it on the web." : app.visibility !== "link" ? "Only apps set to \u201cAnyone with the link\u201d go on the public web. Private and workspace apps open inside Spaces." : app.status !== "active" ? "Archived apps are offline." : null;
  return (
    <div className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl border border-border p-5 text-sm">
      <div className="min-w-0 flex-1">
        <p className="text-muted-foreground">Web address · <span className={st === "failed" ? "text-destructive" : "text-foreground"}>{EDGE[st] ?? st}</span>{app.edge_checked_at ? ` · checked ${new Date(app.edge_checked_at).toLocaleString()}` : ""}</p>
        {st === "live" || st === "pending" ? <a href={url} target="_blank" rel="noreferrer" className="mt-1 block truncate font-medium text-foreground underline">{url.replace("https://", "")}</a> : <p className="mt-1 text-muted-foreground">{reason ?? app.edge_error ?? "Not published to the web yet."}</p>}
        {st === "failed" && app.edge_error && <p className="mt-1 text-xs text-destructive">{app.edge_error}</p>}
      </div>
      {canManage && st === "pending" && <Button size="sm" variant="outline" disabled={busy} onClick={() => run("edge_check")}>Check again</Button>}
      {canManage && !reason && st !== "live" && st !== "pending" && <Button size="sm" disabled={busy} onClick={() => run("edge_sync")}>{busy ? "Deploying…" : st === "failed" ? "Retry deploy" : "Put on the web"}</Button>}
    </div>
  );
}
const summary = (d: unknown) => {
  const o = (d ?? {}) as Record<string, unknown>;
  return Object.entries(o).filter(([, v]) => v !== null && v !== undefined && typeof v !== "object").map(([k, v]) => `· ${k}: ${v}`).join(" ");
};

function Deploy({ app, ws, onDone }: { app: App; ws: Ws; onDone: () => void }) {
  const [method, setMethod] = useState<"compiled" | "source" | "github">("compiled");
  const [file, setFile] = useState<File | null>(null); const [notes, setNotes] = useState(""); const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"publish" | "preserve">("publish");
  const [result, setResult] = useState<{ ok?: boolean; code?: string; published?: boolean; pending_approval?: boolean; status?: VersionStatus; kind?: ArchiveKind; reasons?: string[]; errors?: string[]; warnings?: string[]; deps?: DepReport } | null>(null);
  const [blockedPath, setBlockedPath] = useState<string | null>(null);
  const send = async (path: string, acceptRisk = false, noteOverride?: string) => {
    setBusy(true);
    try {
      const r = await spacesApi<NonNullable<typeof result>>({ action: "deploy", app_id: app.id, upload_path: path, mode, notes: noteOverride ?? (notes || undefined), accept_risk: acceptRisk || undefined });
      setResult(r);
      window.__lovableEvents?.track?.("project.spaces_import_result",{success:r.ok===true});
      if(r.published) window.__lovableEvents?.track?.("project.spaces_published");
      setBlockedPath(r.code === "deps_blocked" ? path : null);
      if (r.ok) toast.success(r.pending_approval ? "Sent for approval." : r.published ? "Published." : "Saved.");
    } catch (e) { setResult({ ok: false, errors: [(e as Error).message] }); setBlockedPath(null); }
    setBusy(false); onDone();
  };
  const go = async () => {
    if (!file) return;
    if (file.size > LIMITS.maxZipBytes) return toast.error("The ZIP is over 50 MB.");
    setBusy(true); setResult(null); setBlockedPath(null);
    window.__lovableEvents?.track?.("project.spaces_import_started",{method});
    const path = `uploads/${app.id}/${crypto.randomUUID()}.zip`;
    const { error } = await supabase.storage.from("spaces-artifacts").upload(path, file, { contentType: "application/zip" });
    if (error) { setBusy(false); return toast.error(error.message); }
    await send(path);
  };
  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="How to import">
        {([["compiled", "Compiled app"], ["source", "Source code ZIP"], ["github", "From GitHub"]] as const).map(([k, l]) => (
          <Button key={k} type="button" role="radio" aria-checked={method === k} size="sm" variant={method === k ? "default" : "outline"} onClick={() => setMethod(k)}>{l}</Button>))}
      </div>
      <p className="text-sm text-muted-foreground">{method === "compiled"
        ? <>Upload a ZIP of your built app (the folder with index.html, often dist/). Spaces checks it without running anything, and it can go live right away. A Spaces export ZIP works too. <Link to="/spaces/specification" className="underline">Read the rules</Link>.</>
        : method === "source" ? <>Upload a ZIP of your project's source code, such as a Lovable or Vite export. Spaces reads it without running anything, finds the framework, build command and output folder, and leaves out files that look like secrets. Automated builds are in development, so the source is saved and shown on the Builds tab until builds switch on.</>
        : <>Import a repository's latest commit on a branch. Spaces only gets read access to the repositories you choose.</>}</p>
      {method === "github" ? <GitHubImport appId={app.id} workspaceId={app.workspace_id} canConnect={ROLE_RANK[ws.role] >= 3} onImported={(path, n) => { setResult(null); send(path, false, n); }} /> : <>
      {method === "compiled" && <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="What to do with this upload">
        {([["publish", "Publish if it's a static app"], ["preserve", "Preserve only"]] as const).map(([k, l]) => (
          <Button key={k} type="button" role="radio" aria-checked={mode === k} size="sm" variant={mode === k ? "default" : "outline"} onClick={() => setMode(k)}>{l}</Button>))}
      </div>}
      <Input type="file" accept=".zip,application/zip" aria-label="ZIP file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <Textarea placeholder="Release notes (optional)" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <Button onClick={go} disabled={!file || busy}>{busy ? "Inspecting…" : method === "source" ? "Inspect source" : mode === "publish" ? "Inspect & publish" : "Inspect & preserve"}</Button>
      </>}
      {result && (
        <div className={`rounded-2xl border p-5 text-sm ${result.ok ? "border-border" : "border-destructive/50"}`}>
          <p className="font-medium text-foreground">{result.code === "deps_blocked" ? "Critical security issues found." : !result.ok ? "Not saved." : result.pending_approval ? "Waiting for approval." : result.published ? "Live." : `${STATUS_LABEL[result.status!] ?? "Saved"}.`}</p>
          {result.pending_approval && <p className="mt-1 text-muted-foreground">This workspace requires approval. An owner or administrator can approve it on the Versions tab.</p>}
          {result.deps && <div className="mt-2"><DepsSummary deps={result.deps} /></div>}
          {blockedPath && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="text-muted-foreground">Some packages this app uses have critical known vulnerabilities. Update them and upload again, or deploy anyway if you accept the risk.</p>
              {ROLE_RANK[ws.role]>=3 ? <Button size="sm" variant="destructive" disabled={busy} onClick={() => send(blockedPath, true)}>Deploy anyway</Button> : <p className="text-sm">Ask an owner or administrator to accept critical dependency risk.</p>}
            </div>)}
          {result.kind && <p className="mt-1 text-muted-foreground">Detected: {KIND_LABEL[result.kind]}</p>}
          {result.reasons?.map((r) => <p key={r} className="mt-2 text-foreground">{r}</p>)}
          {result.code !== "deps_blocked" && result.errors?.map((e) => <p key={e} className="mt-2 text-destructive">{e}</p>)}
          {result.warnings?.map((w) => <p key={w} className="mt-2 text-muted-foreground">Note: {w}</p>)}
        </div>
      )}
    </div>
  );
}

function Settings({ app, ws, workspaces, onSaved, onDeleted }: { app: App; ws: Ws; workspaces: Ws[]; onSaved: () => void; onDeleted: () => void }) {
  const [f, setF] = useState({ name: app.name, description: app.description ?? "", tags: app.tags.join(", "), folder: app.folder ?? "", visibility: app.visibility });
  const [confirm, setConfirm] = useState(""); const [del, setDel] = useState(false);
  const save = async (patch: Partial<App>) => {
    const { error } = await supabase.from("spaces_apps").update(patch).eq("id", app.id);
    if (error) return toast.error(error.message);
    toast.success("Saved.");
    if ("visibility" in patch || "status" in patch) { try { await spacesApi({ action: "edge_sync", app_id: app.id }); } catch (e) { toast.error((e as Error).message); } }
    onSaved();
  };
  return (
    <div className="max-w-2xl space-y-4">
      <label className="block text-sm">Name<Input className="mt-1" value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="block text-sm">Description<Textarea className="mt-1" value={f.description} maxLength={500} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <label className="block text-sm">Tags (comma separated)<Input className="mt-1" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} /></label>
      <label className="block text-sm">Folder<Input className="mt-1" value={f.folder} maxLength={60} onChange={(e) => setF({ ...f, folder: e.target.value })} /></label>
      <p className="text-sm text-muted-foreground">Use Sharing to change who can open this app. Public hosting is removed before private access takes effect.</p>
      <Button onClick={() => save({ name: f.name.trim(), description: f.description || null, folder: f.folder.trim() || null, tags: f.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 12) })}>Save</Button>
      <div className="mt-10 space-y-3 border-t border-border pt-8">
        {ROLE_RANK[ws.role] >= 3 ? <LifecyclePanel app={app} workspaces={workspaces} onDone={onSaved} />
          : <p className="text-sm text-muted-foreground">Ask an owner or administrator to retire this app.</p>}
        <p className="text-sm text-muted-foreground">Retirement preserves versions and audit history. Permanent deletion is not available during beta.</p>
      </div>
      <AlertDialog open={del} onOpenChange={setDel}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete {app.name}?</AlertDialogTitle><AlertDialogDescription>This removes the app, its versions and its Passport for everyone. Export it first if you may need it. Type <strong>{app.slug}</strong> to confirm.</AlertDialogDescription></AlertDialogHeader>
          <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={confirm !== app.slug} onClick={async () => { await supabase.from("spaces_apps").update({ status: "archived" }).eq("id", app.id); try { await spacesApi({ action: "edge_sync", app_id: app.id }); } catch { /* offline best effort */ } const { error } = await supabase.from("spaces_apps").delete().eq("id", app.id); if (error) toast.error(error.message); else onDeleted(); }}>Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------------- Members ---------------- */
function Members({ ws, uid, onNew, onChanged }: { ws: Ws; uid: string; onNew: (id: string) => void; onChanged: () => void }) {
  const [members, setMembers] = useState<Tables<"spaces_members">[]>([]);
  const [email, setEmail] = useState(""); const [role, setRole] = useState("developer"); const [link, setLink] = useState<string | null>(null);
  const admin = ROLE_RANK[ws.role] >= 3;
  const load = useCallback(async () => { const { data } = await supabase.from("spaces_members").select("*").eq("workspace_id", ws.id).order("created_at"); setMembers(data ?? []); }, [ws.id]);
  useEffect(() => { load(); }, [load]);
  const invite = async () => {
    const { data, error } = await supabase.rpc("spaces_create_invite", { _ws: ws.id, _email: email, _role: role });
    if (error) return toast.error(error.message);
    setLink(`${window.location.origin}/spaces/invite/${data}`); setEmail("");
  };
  return (
    <div className="max-w-3xl">
      <h1 className="font-hero text-4xl font-semibold text-foreground">Members.</h1>
      <Link className="mt-3 inline-block text-sm underline" to="/spaces/app/organization">Organization and cross-workspace inventory</Link>
      <p className="mt-2 text-sm text-muted-foreground">Owner: everything, including transfers in. Administrator: manage members, apps and approvals. Contributor: create and deploy apps. Viewer: open apps.</p>
      <IncomingTransfers wsId={ws.id} isOwner={ws.role === "owner"} onDone={onChanged} />
      <ul className="mt-8 divide-y divide-border rounded-2xl border border-border">
        {members.map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <span className="text-foreground">{m.email ?? "Member"}{m.user_id === uid ? " (you)" : ""}</span>
            {admin && m.role !== "owner" && m.user_id !== uid ? (
              <select aria-label="Role" className={`${sel} ml-auto`} value={m.role} onChange={async (e) => { const { error } = await supabase.from("spaces_members").update({ role: e.target.value }).eq("workspace_id", ws.id).eq("user_id", m.user_id); if (error) toast.error("You can't assign that role."); load(); }}>
                {(ws.role === "owner" ? ["admin", "developer", "viewer"] : ["developer", "viewer"]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>) : <span className="ml-auto text-muted-foreground">{ROLE_LABEL[m.role] ?? m.role}</span>}
            {m.role !== "owner" && (admin || m.user_id === uid) && <Button size="sm" variant="ghost" onClick={async () => { if (!window.confirm(m.user_id === uid ? "Leave this workspace?" : "Remove this member?")) return; await supabase.from("spaces_members").delete().eq("workspace_id", ws.id).eq("user_id", m.user_id); load(); }}>{m.user_id === uid ? "Leave" : "Remove"}</Button>}
          </li>))}
      </ul>
      {admin && (
        <div className="mt-10">
          <h2 className="font-hero text-2xl font-semibold text-foreground">Invite someone.</h2>
          <div className="mt-4 flex flex-wrap gap-2"><Input className="max-w-xs" type="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <select aria-label="Invite role" className={sel} value={role} onChange={(e) => setRole(e.target.value)}>{(ws.role === "owner" ? ["admin", "developer", "viewer"] : ["developer", "viewer"]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
            <Button onClick={invite} disabled={!email}>Create invite</Button></div>
          {link && <div className="mt-4 rounded-2xl border border-border p-4 text-sm"><p className="text-muted-foreground">Send this link to them. It works once, for that email, for 7 days.</p><div className="mt-2 flex gap-2"><Input aria-label="Invitation link" readOnly value={link} /><Button variant="outline" onClick={() => { navigator.clipboard.writeText(link); toast.success("Copied."); }}>Copy</Button></div></div>}
        </div>
      )}
      <WorkspaceSettings ws={ws} onSaved={onChanged} />
      {admin && <ActivityFeed wsId={ws.id} />}
      <div className="mt-14 border-t border-border pt-8"><h2 className="font-hero text-2xl font-semibold text-foreground">New workspace.</h2><CreateWorkspace onDone={onNew} /></div>
    </div>
  );
}
