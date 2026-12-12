import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { fmtBytes, spacesApi } from "@/lib/spaces/client";

type App = Tables<"spaces_apps">;
type Ev = Tables<"spaces_passport_events">;
const sel = "h-10 rounded-md border border-input bg-background px-3 text-sm";

/** Owner/admin/developer/viewer are stored values; these are the names people see. */
export const ROLE_LABEL: Record<string, string> = { owner: "Owner", admin: "Administrator", developer: "Contributor", viewer: "Viewer" };

const KIND: Record<string, string> = {
  created: "App created", deployed: "Deployed", deploy_failed: "Deploy failed", rolled_back: "Rolled back", imported: "Imported", preserved: "Preserved",
  exported: "Exported", updated: "Settings changed", edge_live: "Live on the web", edge_pending: "Address activating", edge_failed: "Web deploy failed", edge_off: "Taken off the web",
  approval_requested: "Waiting for approval", approval_granted: "Deploy approved", approval_rejected: "Deploy turned down",
  retired: "Retired", restored: "Restored", transfer_requested: "Transfer requested", transfer_cancelled: "Transfer cancelled",
  transfer_declined: "Transfer declined", transferred: "Moved to another workspace", transferred_out: "Moved out of this workspace",
  member_added: "Member joined", role_changed: "Role changed", member_removed: "Member removed",
};
export const eventLabel = (k: string) => KIND[k] ?? k.replace(/_/g, " ");
const DEPLOY_KINDS = ["deployed", "deploy_failed", "rolled_back", "imported", "preserved", "edge_live", "edge_pending", "edge_failed", "edge_off", "approval_requested", "approval_granted", "approval_rejected", "retired", "restored"];

const detailText = (d: unknown) => {
  const o = (d ?? {}) as Record<string, unknown>;
  const bits: string[] = [];
  if (o.app) bits.push(String(o.app));
  if (o.number) bits.push(`version #${o.number}`);
  if (o.email) bits.push(String(o.email));
  if (o.from && o.to) bits.push(`${ROLE_LABEL[String(o.from)] ?? o.from} → ${ROLE_LABEL[String(o.to)] ?? o.to}`);
  else if (o.to) bits.push(`to ${o.to}`);
  if (o.role && !o.to) bits.push(ROLE_LABEL[String(o.role)] ?? String(o.role));
  if (o.deps && o.deps !== "not_applicable") bits.push(`packages: ${DEPS[String(o.deps)]?.label ?? o.deps}`);
  if (o.risk_accepted) bits.push("critical issues accepted");
  return bits.join(" · ");
};

/* ---------- Dependency check badge ---------- */
export const DEPS: Record<string, { label: string; tone: string }> = {
  clean: { label: "No known issues", tone: "text-foreground" },
  warnings: { label: "Warnings", tone: "text-amber-500" },
  blocked: { label: "Critical issues", tone: "text-destructive" },
  not_applicable: { label: "No package list", tone: "text-muted-foreground" },
  unavailable: { label: "Check unavailable", tone: "text-muted-foreground" },
};
export type DepReport = { verdict: string; checked: number; findings: { package: string; version: string; id: string; summary: string; severity: string }[]; note?: string };
export function DepsSummary({ deps }: { deps: DepReport | null | undefined }) {
  const [open, setOpen] = useState(false);
  if (!deps) return null;
  const d = DEPS[deps.verdict] ?? { label: deps.verdict, tone: "" };
  return (
    <span className="w-full text-xs">
      <span className={d.tone}>Packages: {d.label}</span>
      <span className="text-muted-foreground"> · {deps.checked} checked{deps.findings.length ? ` · ${deps.findings.length} issue${deps.findings.length === 1 ? "" : "s"}` : ""}{deps.note ? ` · ${deps.note}` : ""}</span>
      {deps.findings.length > 0 && <button type="button" className="ml-2 underline" onClick={() => setOpen(!open)}>{open ? "Hide" : "Details"}</button>}
      {open && (
        <ul className="mt-2 space-y-1">
          {deps.findings.slice(0, 30).map((f) => (
            <li key={f.id + f.package + f.version}><span className={f.severity === "critical" ? "text-destructive" : "text-foreground"}>{f.severity}</span> · {f.package}@{f.version} · <a className="underline" href={`https://osv.dev/vulnerability/${f.id}`} target="_blank" rel="noreferrer">{f.id}</a>{f.summary ? ` — ${f.summary}` : ""}</li>))}
        </ul>)}
    </span>
  );
}

/* ---------- Deploy history ---------- */
export function DeployHistory({ events }: { events: Ev[] }) {
  const rows = events.filter((e) => DEPLOY_KINDS.includes(e.kind));
  if (!rows.length) return <p className="text-sm text-muted-foreground">No deploys yet.</p>;
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border">
      {rows.map((e) => {
        const log = ((e.detail as { log?: string[]; errors?: string[] } | null)?.log ?? (e.detail as { errors?: string[] } | null)?.errors ?? []) as string[];
        return (
          <li key={e.id} className="p-4 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className={/failed|rejected/.test(e.kind) ? "font-medium text-destructive" : "font-medium text-foreground"}>{eventLabel(e.kind)}</span>
              <span className="text-muted-foreground">{detailText(e.detail)}</span>
              <span className="ml-auto text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()}</span>
            </div>
            {log.length > 0 && <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-secondary p-3 text-xs text-muted-foreground">{log.join("\n")}</pre>}
          </li>);
      })}
    </ul>
  );
}

/* ---------- Usage ---------- */
export function UsagePanel({ app }: { app: App }) {
  const [data, setData] = useState<{ days: { day: string; requests: number; bytes: number }[]; note: string | null } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { spacesApi<typeof data>({ action: "usage", app_id: app.id }).then(setData).catch((e) => setErr((e as Error).message)); }, [app.id]);
  if (err) return <p className="text-sm text-destructive">{err}</p>;
  if (!data) return <p className="text-sm text-muted-foreground">Loading usage…</p>;
  const total = data.days.reduce((s, d) => ({ r: s.r + Number(d.requests), b: s.b + Number(d.bytes) }), { r: 0, b: 0 });
  const max = Math.max(1, ...data.days.map((d) => Number(d.requests)));
  return (
    <div className="max-w-3xl">
      <p className="text-sm text-muted-foreground">Requests to {app.slug}.spaces.loumilab.com over the last 30 days. Counted at the hosting edge, with no IP addresses or visitor identity. Apps that only open inside Spaces aren't counted here.</p>
      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border text-sm">
        <div className="bg-background p-4"><dt className="text-muted-foreground">Requests</dt><dd className="mt-1 font-medium text-foreground">{total.r.toLocaleString()}</dd></div>
        <div className="bg-background p-4"><dt className="text-muted-foreground">Data served</dt><dd className="mt-1 font-medium text-foreground">{fmtBytes(total.b)}</dd></div>
      </dl>
      {data.days.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No visits recorded yet.</p> : (
        <ul className="mt-4 space-y-1" aria-label="Requests per day">
          {data.days.map((d) => (
            <li key={d.day} className="flex items-center gap-3 text-xs">
              <span className="w-24 text-muted-foreground">{d.day}</span>
              <span className="h-2 rounded-full bg-foreground" style={{ width: `${Math.max(2, (Number(d.requests) / max) * 60)}%` }} />
              <span className="text-foreground">{Number(d.requests).toLocaleString()}</span>
            </li>))}
        </ul>)}
      {data.note && <p className="mt-3 text-xs text-muted-foreground">{data.note}</p>}
    </div>
  );
}

/* ---------- Retire / restore / transfer ---------- */
export function LifecyclePanel({ app, workspaces, onDone }: { app: App; workspaces: { id: string; name: string; role: string }[]; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [to, setTo] = useState("");
  const [pending, setPending] = useState<Tables<"spaces_app_transfers"> | null>(null);
  const loadT = useCallback(async () => {
    const { data } = await supabase.from("spaces_app_transfers").select("*").eq("app_id", app.id).eq("status", "pending").maybeSingle();
    setPending(data);
  }, [app.id]);
  useEffect(() => { loadT(); }, [loadT]);
  const targets = workspaces.filter((w) => w.id !== app.workspace_id && (w.role === "owner" || w.role === "admin"));
  const act = async (action: "retire" | "restore") => {
    if (action === "retire" && !window.confirm(`Retire ${app.name}? It goes offline now. You can restore it for 30 days; after that its address is freed. Versions and export stay available.`)) return;
    setBusy(true);
    try { await spacesApi({ action, app_id: app.id }); toast.success(action === "retire" ? "Retired." : "Restored."); } catch (e) { toast.error((e as Error).message); }
    setBusy(false); onDone();
  };
  const request = async () => {
    const { error } = await supabase.rpc("spaces_request_transfer", { _app: app.id, _to: to });
    if (error) return toast.error(error.message);
    toast.success("Transfer requested. The receiving workspace's owner must accept it.");
    setTo(""); loadT(); onDone();
  };
  const cancel = async () => { const { error } = await supabase.rpc("spaces_decide_transfer", { _transfer: pending!.id, _accept: false }); if (error) toast.error(error.message); loadT(); onDone(); };
  const canRestore = app.retired_at && app.purge_after && new Date(app.purge_after) > new Date();
  return (
    <div className="space-y-6 rounded-2xl border border-border p-5 text-sm">
      <div>
        <p className="font-medium text-foreground">{app.retired_at ? "Retired" : "Retire app"}</p>
        {app.retired_at ? (
          <p className="mt-1 text-muted-foreground">Retired {new Date(app.retired_at).toLocaleDateString()}. {canRestore ? `You can restore it until ${new Date(app.purge_after!).toLocaleDateString()}.` : "The restore window has passed and its address was freed. You can still export it."}</p>
        ) : <p className="mt-1 text-muted-foreground">Takes the app offline and holds its address for 30 days. Versions and export stay available.</p>}
        <div className="mt-3">{app.retired_at ? (canRestore && <Button size="sm" disabled={busy} onClick={() => act("restore")}>Restore app</Button>) : <Button size="sm" variant="outline" disabled={busy} onClick={() => act("retire")}>Retire app</Button>}</div>
      </div>
      {!app.retired_at && (
        <div className="border-t border-border pt-6">
          <p className="font-medium text-foreground">Transfer ownership</p>
          {pending ? (
            <div className="mt-2 flex flex-wrap items-center gap-3"><p className="text-muted-foreground">A transfer is waiting for the receiving owner to accept.</p><Button size="sm" variant="ghost" onClick={cancel}>Cancel transfer</Button></div>
          ) : targets.length === 0 ? <p className="mt-1 text-muted-foreground">Move this app to another workspace you own or administer. You don't manage any other workspace yet.</p> : (
            <>
              <p className="mt-1 text-muted-foreground">Move this app to another workspace you manage. Its owner must accept. The address and old links keep working, and the move is recorded in the Passport.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <select aria-label="Move to workspace" className={sel} value={to} onChange={(e) => setTo(e.target.value)}><option value="">Choose a workspace</option>{targets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
                <Button size="sm" disabled={!to} onClick={request}>Request transfer</Button>
              </div>
            </>)}
        </div>)}
    </div>
  );
}

/* ---------- Workspace: incoming transfers, settings, activity ---------- */
export function IncomingTransfers({ wsId, isOwner, onDone }: { wsId: string; isOwner: boolean; onDone: () => void }) {
  const [rows, setRows] = useState<(Tables<"spaces_app_transfers"> & { from?: string; app?: string })[]>([]);
  const load = useCallback(async () => {
    const { data } = await supabase.from("spaces_app_transfers").select("*").eq("to_workspace_id", wsId).eq("status", "pending");
    setRows(data ?? []);
  }, [wsId]);
  useEffect(() => { load(); }, [load]);
  if (!rows.length) return null;
  const decide = async (id: string, accept: boolean) => {
    const { error } = await supabase.rpc("spaces_decide_transfer", { _transfer: id, _accept: accept });
    if (error) return toast.error(error.message);
    toast.success(accept ? "App moved into this workspace." : "Transfer declined."); load(); onDone();
  };
  return (
    <div className="mt-8 rounded-2xl border border-border p-5 text-sm">
      <p className="font-medium text-foreground">Apps waiting to move into this workspace</p>
      <ul className="mt-3 space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3">
            <span className="text-muted-foreground">Requested {new Date(r.created_at).toLocaleDateString()}</span>
            {isOwner ? <><Button size="sm" onClick={() => decide(r.id, true)}>Accept</Button><Button size="sm" variant="ghost" onClick={() => decide(r.id, false)}>Decline</Button></> : <span className="text-muted-foreground">Only the workspace owner can accept.</span>}
          </li>))}
      </ul>
    </div>
  );
}

export function WorkspaceSettings({ ws, onSaved }: { ws: Tables<"spaces_workspaces"> & { role: string }; onSaved: () => void }) {
  const [name, setName] = useState(ws.name);
  const canEdit = ws.role === "owner" || ws.role === "admin";
  useEffect(() => setName(ws.name), [ws.name]);
  if (!canEdit) return null;
  const save = async (patch: Partial<Tables<"spaces_workspaces">>) => {
    const { error } = await supabase.from("spaces_workspaces").update(patch).eq("id", ws.id);
    if (error) return toast.error(error.message);
    toast.success("Saved."); onSaved();
  };
  return (
    <div className="mt-10 space-y-6">
      <h2 className="font-hero text-2xl font-semibold text-foreground">Workspace settings.</h2>
      <div className="flex flex-wrap gap-2"><Input className="max-w-xs" aria-label="Workspace name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /><Button variant="outline" disabled={!name.trim() || name === ws.name} onClick={() => save({ name: name.trim() })}>Rename</Button></div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1" checked={ws.require_approval} onChange={(e) => save({ require_approval: e.target.checked })} />
        <span><span className="font-medium text-foreground">Require approval for contributor deploys</span><span className="block text-muted-foreground">A contributor's new version waits as "Pending approval" until an owner or administrator approves it. Owners and administrators deploy straight away.</span></span>
      </label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={ws.allow_public} onChange={e=>save({allow_public:e.target.checked})}/><span>Allow public application publishing in this workspace. Existing public apps must be taken offline before disabling.</span></label>
      {ws.role === "owner" && <Button variant="outline" onClick={async()=>{if(!window.confirm(ws.archived_at?"Restore this workspace?":"Archive this workspace? Retire its active apps first; history stays available."))return;const {error}=await supabase.rpc("spaces_workspace_archive",{_ws:ws.id,_archive:!ws.archived_at});if(error)toast.error(error.message);else{toast.success("Workspace updated.");onSaved();}}}>{ws.archived_at?"Restore workspace":"Archive workspace"}</Button>}
    </div>
  );
}

export function ActivityFeed({ wsId }: { wsId: string }) {
  const [rows, setRows] = useState<Tables<"spaces_activity">[] | null>(null);
  const [filter,setFilter]=useState("");
  const shown=rows?.filter(r=>r.kind.toLowerCase().includes(filter.toLowerCase()))??[];
  const exportActivity=()=>{
    const cell=(v:string)=>`"${(/^[=+@-]/.test(v)?"'":"")+v.replace(/"/g,'""')}"`;
    const csv=["Timestamp,Event,Actor",...shown.map(r=>[r.created_at,r.kind,r.actor_id??"System"].map(cell).join(","))].join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="spaces-activity.csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  useEffect(() => { supabase.from("spaces_activity").select("*").eq("workspace_id", wsId).order("created_at", { ascending: false }).limit(200).then(({ data }) => setRows(data ?? [])); }, [wsId]);
  return (
    <div className="mt-14 border-t border-border pt-8">
      <h2 className="font-hero text-2xl font-semibold text-foreground">Activity.</h2>
      <p className="mt-2 text-sm text-muted-foreground">Members, roles, apps, deploys and approvals in this workspace. Entries can't be edited.</p>
      <div className="mt-4 flex gap-3"><Input aria-label="Filter activity events" placeholder="Filter by event" value={filter} onChange={e=>setFilter(e.target.value)} className="max-w-sm"/><Button variant="outline" disabled={!rows} onClick={exportActivity}>Export activity CSV</Button></div><p className="mt-2 text-xs text-muted-foreground">Latest 200 recorded events. Export includes timestamps, event types and actors, never configuration values.</p>
      {rows === null ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No activity yet.</p> : (
        <ol className="mt-4 divide-y divide-border rounded-2xl border border-border">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <span className="font-medium text-foreground">{eventLabel(r.kind)}</span>
              <span className="text-muted-foreground">{detailText(r.detail)}</span>
              <span className="ml-auto text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</span>
            </li>))}
        </ol>)}
    </div>
  );
}
