import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { unzipSync, zipSync, strToU8, strFromU8 } from "npm:fflate@0.8.2";
import { admin, requireUser } from "../_shared/auth.ts";
import { signServe } from "../_shared/spacesToken.ts";
import { agreementBlocks, AGREEMENT_REQUIRED } from "../_shared/spacesAgreement.ts";
import { detectBuild, validateBuildSettings, initialBuildStatus, isSensitive, BUILD_LIMITS, CANCELLABLE } from "../_shared/spacesSource.ts";
import { parsePackages, checkPackages } from "../_shared/spacesVulns.ts";
import { requiresReview } from "../_shared/spacesManagement.ts";
import { versionChanges, type FileManifest } from "../_shared/spacesVersions.ts";
import { syncEdge, recheckEdge, edgeUrl, fetchUsage } from "../_shared/spacesEdge.ts";
import { validateManifest, validateFiles, checkEntryHtml, contentType, LIMITS, SPEC_VERSION, classifyArchive, checkZipEntry, preservable, statusForKind, UNZIP_LIMITS, type Classification } from "../_shared/spacesSpec.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const BUCKET = "spaces-artifacts";
const store = () => admin.storage.from(BUCKET);

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("deploy"), app_id: z.string().uuid(), upload_path: z.string().max(300), mode: z.enum(["publish", "preserve"]).optional(), notes: z.string().max(500).optional(), accept_risk: z.boolean().optional() }),
  z.object({ action: z.literal("request_build"), app_id: z.string().uuid(), version_id: z.string().uuid(), settings: z.record(z.unknown()).optional() }),
  z.object({ action: z.literal("cancel_build"), app_id: z.string().uuid(), build_id: z.string().uuid() }),
  z.object({ action: z.literal("usage"), app_id: z.string().uuid() }),
  z.object({ action: z.literal("retire"), app_id: z.string().uuid() }),
  z.object({ action: z.literal("restore"), app_id: z.string().uuid() }),
  z.object({ action: z.literal("decide_approval"), app_id: z.string().uuid(), version_id: z.string().uuid(), approve: z.boolean() }),
  z.object({ action: z.literal("rollback"), app_id: z.string().uuid(), version_id: z.string().uuid() }),
  z.object({ action: z.literal("export"), app_id: z.string().uuid(), version_id: z.string().uuid().optional() }),
  z.object({ action: z.literal("passport"), app_id: z.string().uuid() }),
  z.object({ action: z.literal("open"), slug: z.string().max(60) }),
  z.object({ action: z.literal("preview"), app_id: z.string().uuid(), version_id: z.string().uuid() }),
  z.object({ action:z.literal("compare_versions"),app_id:z.string().uuid(),before:z.string().uuid(),after:z.string().uuid() }),
  z.object({ action:z.literal("retire_version"),app_id:z.string().uuid(),version_id:z.string().uuid() }),
  z.object({ action: z.literal("edge_sync"), app_id: z.string().uuid() }),
  z.object({ action: z.literal("edge_check"), app_id: z.string().uuid() }),
]);

async function canManage(app: string, uid: string) {
  const { data } = await admin.rpc("spaces_can_manage_app", { _app: app, _uid: uid });
  return data === true;
}
async function canView(app: string, uid: string) {
  const { data } = await admin.rpc("spaces_can_view_app", { _app: app, _uid: uid });
  return data === true;
}
const event = (app: { id: string; workspace_id: string }, kind: string, detail: unknown, actor: string | null) =>
  admin.from("spaces_passport_events").insert({ app_id: app.id, workspace_id: app.workspace_id, kind, detail, actor_id: actor });

async function buildPassport(appId: string) {
  const { data: app } = await admin.from("spaces_apps").select("*").eq("id", appId).single();
  const { data: versions } = await admin.from("spaces_versions").select("id,number,status,file_count,total_bytes,manifest,notes,created_at").eq("app_id", appId).order("number");
  const { data: events } = await admin.from("spaces_passport_events").select("kind,detail,created_at").eq("app_id", appId).order("created_at");
  return {
    passportVersion: "1.0", specVersion: SPEC_VERSION, generatedAt: new Date().toISOString(),
    app: { id: app.id, slug: app.slug, name: app.name, description: app.description, builtWith: app.built_with, tags: app.tags, createdAt: app.created_at, currentVersionId: app.current_version_id },
    versions: versions ?? [],
    history: events ?? [],
    ownership: await (async () => {
      const { data: d } = await admin.from("spaces_official_designations").select("product_name,verified_at,revoked_at").eq("app_id", appId).maybeSingle();
      const official = !!d && !d.revoked_at;
      return {
        verified: true,
        official,
        owner: official ? "Loumilab" : "Independent (workspace owner)",
        hostingProvider: "Loumilab Spaces",
        note: "Hosting on Loumilab Spaces does not make an app an official Loumilab product.",
        ...(official ? { product: d!.product_name, verificationAuthority: "Loumilab", verifiedAt: d!.verified_at } : {}),
      };
    })(),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  let body: z.infer<typeof Body>;
  try { const p = Body.safeParse(await req.json()); if (!p.success) return json({ error: "Invalid request" }, 400); body = p.data; }
  catch { return json({ error: "Invalid JSON" }, 400); }
  const user = await requireUser(req);

  if (body.action === "open") {
    const { data: app } = await admin.from("spaces_apps").select("id,name,visibility,status,current_version_id,workspace_id,sharing_scope,access_epoch").eq("slug", body.slug).maybeSingle();
    const { data: suspended } = app ? await admin.from("spaces_suspensions").select("app_id").eq("app_id",app.id).maybeSingle() : { data: null };
    const allowed = app && app.current_version_id && app.status === "active" &&
      !suspended && ((app.visibility === "link" && app.sharing_scope === "inherit") || (user && await canView(app.id, user.id)));
    if (!allowed) return json({ error: "This app is unavailable or private." }, 404);
    const token = await signServe({ a: app.id, v: app.current_version_id!, e: Math.floor(Date.now() / 1000) + 900, u: user?.id, epoch: app.access_epoch });
    const { data: ver } = await admin.from("spaces_versions").select("manifest").eq("id", app.current_version_id!).single();
    const entry = (ver?.manifest as { entry?: string } | null)?.entry ?? "index.html";
    return json({ name: app.name, base: `${Deno.env.get("SUPABASE_URL")}/functions/v1/spaces-serve/${token}/`, entry });
  }

  if (!user) return json({ error: "Sign in required" }, 401);
  const { data: app } = await admin.from("spaces_apps").select("*").eq("id", body.app_id).maybeSingle();
  if (!app) return json({ error: "App not found" }, 404);

  if (body.action === "passport") {
    if (!await canView(app.id, user.id)) return json({ error: "Not allowed" }, 403);
    return json(await buildPassport(app.id));
  }
  if (body.action === "usage") {
    if (!await canView(app.id, user.id)) return json({ error: "Not allowed" }, 403);
    let note: string | null = null;
    if (!app.slug.startsWith("retired-")) {
      try {
        const rows = await fetchUsage(app.slug);
        if (rows.length) await admin.from("spaces_usage_daily").upsert(rows.map((r) => ({ app_id: app.id, ...r })), { onConflict: "app_id,day" });
      } catch { note = "Latest numbers couldn't be loaded; showing saved totals."; }
    }
    const since = new Date(Date.now() - 29 * 86400_000).toISOString().slice(0, 10);
    const { data } = await admin.from("spaces_usage_daily").select("day,requests,bytes").eq("app_id", app.id).gte("day", since).order("day");
    return json({ days: data ?? [], note });
  }
  if (!await canManage(app.id, user.id)) return json({ error: "You don't have permission to manage this app." }, 403);
  const { data: suspension } = await admin.from("spaces_suspensions").select("app_id").eq("app_id",app.id).maybeSingle();
  if (suspension && body.action !== "export") return json({ error: "This application is suspended. Contact Loumilab." }, 403);
  if (body.action === "preview") {
    const { data: v } = await admin.from("spaces_versions").select("id,has_compiled,status,manifest,retired_at").eq("id",body.version_id).eq("app_id",app.id).maybeSingle();
    if (!v?.has_compiled || v.status !== "ready" || v.retired_at || app.status !== "active") return json({ error: "This version has no usable compiled preview." },400);
    const token = await signServe({ a:app.id,v:v.id,e:Math.floor(Date.now()/1000)+900,u:user.id,epoch:app.access_epoch,preview:true });
    return json({ name:app.name,base:`${Deno.env.get("SUPABASE_URL")}/functions/v1/spaces-serve/${token}/`,entry:(v.manifest as { entry?: string } | null)?.entry ?? "index.html" });
  }
  // Governed hosting actions require the current Spaces agreement once one is published and effective.
  const governed = body.action === "deploy" || body.action === "rollback" || body.action === "restore" || (body.action === "decide_approval" && body.approve) || (body.action === "edge_sync" && app.visibility === "link" && app.status === "active");
  if (governed && await agreementBlocks(user.id)) return json({ error: AGREEMENT_REQUIRED, code: "agreement_required" }, 403);
  const { data: rankData } = await admin.rpc("spaces_role_rank", { _ws: app.workspace_id, _uid: user.id });
  let rank = Number(rankData ?? 0);
  const { data: wsRow } = await admin.from("spaces_workspaces").select("require_approval,allow_public,archived_at,parent_id").eq("id", app.workspace_id).single();
  const { data: org } = wsRow?.parent_id ? await admin.from("spaces_workspaces").select("require_approval,allow_public,archived_at").eq("id",wsRow.parent_id).single() : { data:null };
  if(wsRow?.parent_id){const {data:parentRank}=await admin.rpc("spaces_role_rank",{_ws:wsRow.parent_id,_uid:user.id});rank=Math.max(rank,Number(parentRank??0));}
  if (wsRow?.archived_at && body.action !== "export") return json({ error: "Restore the workspace before changing this app." },400);
  if ((wsRow?.allow_public===false || org?.allow_public===false) && app.visibility === "link" && ["deploy","rollback","edge_sync","decide_approval"].includes(body.action)) return json({ error: "This workspace or organization does not allow public publication." },403);
  const needsApproval = requiresReview(!!wsRow?.require_approval || !!org?.require_approval,app.risk_level,rank);
  if(body.action==="compare_versions"){
    const {data:versions}=await admin.from("spaces_versions").select("id,file_manifest").eq("app_id",app.id).in("id",[body.before,body.after]);
    if(!versions?.some(v=>v.id===body.before)||!versions.some(v=>v.id===body.after))return json({error:"Choose two versions from this application."},400);
    return json(versionChanges(versions.find(v=>v.id===body.before)!.file_manifest as FileManifest|null,versions.find(v=>v.id===body.after)!.file_manifest as FileManifest|null));
  }
  if(body.action==="retire_version"){
    if(rank<3||body.version_id===app.current_version_id)return json({error:"Only administrators can retire unused versions. The current version cannot be retired."},403);
    const {data:v}=await admin.from("spaces_versions").select("id,number").eq("app_id",app.id).eq("id",body.version_id).maybeSingle();
    if(!v)return json({error:"Version not found."},404);
    const {error}=await admin.from("spaces_versions").update({retired_at:new Date().toISOString()}).eq("id",v.id);if(error)return json({error:"Version could not be retired."},500);
    await event(app,"version_retired",{number:v.number},user.id);return json({ok:true});
  }
  const entryOf = async (verId: string) => {
    const { data: v } = await admin.from("spaces_versions").select("manifest").eq("id", verId).single();
    return (v?.manifest as { entry?: string } | null)?.entry ?? "index.html";
  };

  if (body.action === "retire" || body.action === "restore") {
    if (rank < 3) return json({ error: "Only owners and administrators can retire or restore apps." }, 403);
    if (body.action === "retire") {
      if (app.retired_at) return json({ error: "This app is already retired." }, 400);
      const purge = new Date(Date.now() + 30 * 86400_000).toISOString();
      const edge = await syncEdge({ ...app, status: "archived" }, null);
      if (edge.error) return json({ error: "Retirement stopped because public hosting removal could not be confirmed." },502);
      const { error } = await admin.from("spaces_apps").update({ status: "archived", retired_at: new Date().toISOString(), purge_after: purge }).eq("id", app.id);
      if (error) return json({ error: "Could not retire the app." },500);
      await event(app, "retired", { address_held_until: purge, edge: edge.edge_status }, user.id);
      return json({ ok: true, purge_after: purge });
    }
    if (!app.retired_at) return json({ error: "This app isn't retired." }, 400);
    if (!app.purge_after || new Date(app.purge_after) <= new Date()) return json({ error: "The 30-day restore window has passed. You can still export this app." }, 400);
    await admin.from("spaces_apps").update({ status: "active", retired_at: null, purge_after: null }).eq("id", app.id);
    const edge = app.current_version_id ? await syncEdge({ ...app, status: "active" }, app.current_version_id, await entryOf(app.current_version_id)) : { edge_status: "off" };
    await event(app, "restored", { edge: edge.edge_status }, user.id);
    return json({ ok: true, edge });
  }

  if (body.action === "decide_approval") {
    if (rank < 3) return json({ error: "Only owners and administrators can approve deploys." }, 403);
    const { data: ver } = await admin.from("spaces_versions").select("id,number,status,approval_status,created_by,retired_at").eq("id", body.version_id).eq("app_id", app.id).maybeSingle();
    if (!ver || ver.approval_status !== "pending") return json({ error: "That deploy isn't waiting for approval." }, 400);
    if (body.approve && (app.retired_at || ver.retired_at || ver.status !== "ready")) return json({ error: "Restore the app and use a ready, non-retired version before approving." },400);
    await admin.from("spaces_versions").update({ approval_status: body.approve ? "approved" : "rejected", approval_decided_by: user.id, approval_decided_at: new Date().toISOString() }).eq("id", ver.id);
    if (!body.approve) { await event(app, "approval_rejected", { number: ver.number }, user.id); return json({ ok: true }); }
    if (app.retired_at) return json({ error: "Restore the app before approving a deploy." }, 400);
    await admin.from("spaces_apps").update({ current_version_id: ver.id }).eq("id", app.id);
    await event(app, "approval_granted", { number: ver.number }, user.id);
    const edge = await syncEdge(app, ver.id, await entryOf(ver.id));
    await event(app, "edge_" + edge.edge_status, { number: ver.number, url: edgeUrl(app.slug), log: edge.error ? [edge.error] : undefined }, user.id);
    return json({ ok: true, edge });
  }
  if (app.retired_at && (body.action === "deploy" || body.action === "rollback" || body.action === "edge_sync")) return json({ error: "This app is retired. Restore it first." }, 400);


  if (body.action === "deploy") {
    if (!body.upload_path.startsWith(`uploads/${app.id}/`) || body.upload_path.includes("..")) return json({ error: "Invalid upload" }, 400);
    const { data: blob, error } = await store().download(body.upload_path);
    if (error || !blob) return json({ error: "Upload not found" }, 404);
    if (blob.size > LIMITS.maxZipBytes) return json({ error: "ZIP is over 50 MB." }, 400);
    // Safe unpack: every entry header is checked before inflation (paths, depth, size, ratio, count, duplicates).
    const unzipErrors: string[] = []; const seen = new Set<string>(); let unpacked = 0, count = 0;
    let files: Record<string, Uint8Array>;
    try {
      files = unzipSync(new Uint8Array(await blob.arrayBuffer()), { filter: (f) => {
        if (f.name.endsWith("/")) return false;
        const e = checkZipEntry(f.name, f.size, f.originalSize);
        if (e) { unzipErrors.push(e); return false; }
        if (seen.has(f.name)) { unzipErrors.push(`Duplicate file name: ${f.name}`); return false; }
        seen.add(f.name); count++; unpacked += f.originalSize;
        if (count > UNZIP_LIMITS.maxEntries || unpacked > LIMITS.maxUnpackedBytes) { unzipErrors.push("Archive is too large once unpacked (150 MB / 10,000 files)."); return false; }
        return !/(^|\/)node_modules\//.test(f.name);
      } });
    } catch { return json({ error: "That file isn't a readable ZIP." }, 400); }
    const { data: last } = await admin.from("spaces_versions").select("number").eq("app_id", app.id).order("number", { ascending: false }).limit(1).maybeSingle();
    const number = (last?.number ?? 0) + 1;
    const fail = async (errors: string[], warnings: string[], extra: Record<string, unknown> = {}) => {
      await admin.from("spaces_versions").insert({ app_id: app.id, number, status: "failed", validation: { errors, warnings }, created_by: user.id, notes: body.notes, ...extra });
      await event(app, "deploy_failed", { number, errors: errors.slice(0, 5) }, user.id);
      await store().remove([body.upload_path]);
      return json({ ok: false, errors, warnings, ...extra }, 422);
    };
    if (unzipErrors.length) return await fail([...new Set(unzipErrors)].slice(0, 50), []);

    // Known-vulnerability check (reads package files only; never runs code).
    const depText = (p: string) => (files[p] && files[p].length < 8 * 1024 * 1024 ? strFromU8(files[p]) : null);
    const parsed = parsePackages(Object.keys(files), depText);
    const deps = await checkPackages(parsed.pkgs, parsed.source);
    if(deps.verdict === "blocked" && body.accept_risk && rank<3)return json({error:"An owner or administrator must accept critical dependency risk."},403);
    if (deps.verdict === "blocked" && !body.accept_risk) {
      return json({ ok: false, code: "deps_blocked", deps, error: "Critical security issues were found in this app's packages." }, 409);
    }

    const isExport = "passport.json" in files && Object.keys(files).some((p) => p.startsWith("app/"));
    const text = (p: string) => (files[p] && files[p].length < 512 * 1024 ? strFromU8(files[p]) : null);
    const cls: Classification = isExport
      ? { kind: "static", reasons: ["Spaces export package."], compiledRoot: "app/", services: [], framework: null }
      : classifyArchive(Object.keys(files), text);
    const buildPlan = isExport ? null : detectBuild(Object.keys(files), text);
    if (buildPlan) (cls as Classification & { build?: unknown }).build = buildPlan;
    const publish = body.mode !== "preserve" && cls.kind === "static";
    const errors: string[] = [], warnings: string[] = [];

    // Preservation copy (source, secrets removed) whenever the upload isn't only compiled output.
    const preserveSet = Object.fromEntries(Object.entries(files).filter(([p]) => preservable(p) && !isSensitive(p)));
    const hasSource = !isExport && Object.keys(files).some((p) => /(^|\/)package\.json$/.test(p) || !p.startsWith(cls.compiledRoot ?? "\0"));

    let manifest: Record<string, unknown> | null = null;
    let fv: ReturnType<typeof validateFiles> | null = null;
    let source: Record<string, Uint8Array> = {};
    if (publish) {
      const manifestKey = isExport ? "spaces.json" : Object.keys(files).find((p) => /(^|\/)spaces\.json$/.test(p) && p.split("/").length <= 2);
      let manifestRaw: unknown = null;
      if (manifestKey && files[manifestKey]) { try { manifestRaw = JSON.parse(strFromU8(files[manifestKey])); } catch { errors.push("spaces.json isn't valid JSON."); } }
      if (manifestRaw) { const r = validateManifest(manifestRaw); errors.push(...r.errors); warnings.push(...r.warnings); manifest = r.manifest as unknown as Record<string, unknown> ?? null; }
      else if (!errors.length) manifest = { specVersion:SPEC_VERSION,name:app.name,version:`0.0.${number}`,type:"static",entry:"index.html",builtWith:app.built_with,routing:"spa",description:app.description??undefined };
      const entry = (manifest?.entry as string) ?? "index.html";
      const root = cls.compiledRoot ?? "";
      source = Object.fromEntries(Object.entries(files).filter(([p]) => p.startsWith(root)).map(([p, d]) => [p.slice(root.length), d]));
      fv = validateFiles(Object.entries(source).map(([path, d]) => ({ path, size: d.length })), entry);
      errors.push(...fv.errors); warnings.push(...fv.warnings.filter((w) => !w.startsWith("This looks like source")));
      const entryBytes = fv.root !== null ? source[fv.root + entry] : undefined;
      if (entryBytes) warnings.push(...checkEntryHtml(strFromU8(entryBytes)));
      if (errors.length) return await fail(errors, warnings, { kind: cls.kind, classification: cls });
    }
    const status = publish ? "ready" : body.mode === "preserve" && cls.kind === "static" ? "preserved" : statusForKind(cls.kind);
    const total = fv ? fv.kept.reduce((s, f) => s + f.size, 0) : Object.values(preserveSet).reduce((s, d) => s + d.length, 0);
    const { data: ver, error: vErr } = await admin.from("spaces_versions").insert({
      app_id: app.id, number, status, kind: cls.kind, has_compiled: false, classification: cls,
      file_count: fv ? fv.kept.length : Object.keys(preserveSet).length, total_bytes: total, manifest,
      validation: { errors, warnings, imported: isExport, reasons: cls.reasons }, created_by: user.id, notes: body.notes,
      deps, approval_status: publish && needsApproval ? "pending" : "none",
    }).select("id").single();
    if (vErr || !ver) return json({ error: vErr?.code === "23505" ? "Another upload finished at the same time. Retry this upload; the live application was not changed." : "Could not record version" }, vErr?.code === "23505" ? 409 : 500);

    let source_path: string | null = null;
    if (hasSource || !publish) {
      source_path = `source/${app.id}/${ver.id}/source.zip`;
      const { error: sErr } = await store().upload(source_path, zipSync(preserveSet, { level: 6 }), { contentType: "application/zip", upsert: true });
      if (sErr) source_path = null;
    }
    if (publish && fv) {
      const fingerprints:FileManifest={};
      const queue = [...fv.kept];
      const worker = async () => {
        for (let f = queue.shift(); f; f = queue.shift()) {
          const { error: uErr } = await store().upload(`sites/${app.id}/${ver.id}/${f.path}`, source[fv!.root + f.path], { contentType: contentType(f.path), upsert: true });
          if (uErr) throw new Error(uErr.message);
          const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",source[fv!.root+f.path]));
          fingerprints[f.path]={bytes:f.size,sha256:Array.from(digest).map(x=>x.toString(16).padStart(2,"0")).join("")};
        }
      };
      try { await Promise.all(Array.from({ length: 8 }, worker)); }
      catch (e) {
        await admin.from("spaces_versions").update({ status: "failed", source_path, validation: { errors: ["Storing files failed: " + (e as Error).message], warnings } }).eq("id", ver.id);
        await store().remove([body.upload_path]);
        return json({ error: "Storing files failed. Try again." }, 500);
      }
      await admin.from("spaces_versions").update({file_manifest:fingerprints}).eq("id",ver.id);
    }
    const {error:readyError}=await admin.from("spaces_versions").update({ has_compiled: publish, source_path }).eq("id", ver.id);
    if(readyError)return json({error:"Files were stored, but the version could not be finalized. The previous production version remains unchanged."},500);
    await store().remove([body.upload_path]);
    if (publish && needsApproval) {
      await event(app, "approval_requested", { number, files: fv!.kept.length, deps: deps.verdict }, user.id);
      return json({ ok: true, published: false, pending_approval: true, status, kind: cls.kind, reasons: cls.reasons, version_id: ver.id, number, warnings, deps });
    }
    if (publish) {
      const {error:publishError}=await admin.from("spaces_apps").update({ current_version_id: ver.id }).eq("id", app.id);
      if(publishError)return json({error:"This version was saved, but could not be published. The previous production version remains unchanged."},500);
      await event(app, isExport ? "imported" : "deployed", { number, files: fv!.kept.length, bytes: total, version: manifest?.version ?? null, deps: deps.verdict, risk_accepted: deps.verdict === "blocked" || undefined, log: warnings.slice(0, 10) }, user.id);
      const edge = await syncEdge(app, ver.id, (manifest?.entry as string) ?? "index.html");
      await event(app, "edge_" + edge.edge_status, { number, url: edgeUrl(app.slug), log: edge.error ? [edge.error] : undefined }, user.id);
      return json({ ok: true, published: true, status, kind: cls.kind, reasons: cls.reasons, version_id: ver.id, number, warnings, edge, deps });
    } else await event(app, "preserved", { number, kind: cls.kind, files: Object.keys(preserveSet).length }, user.id);
    return json({ ok: true, published: publish, status, kind: cls.kind, reasons: cls.reasons, version_id: ver.id, number, warnings });
  }

  if (body.action === "request_build") {
    await admin.rpc("spaces_expire_unavailable_builds");
    const { data: ver } = await admin.from("spaces_versions").select("id,number,status,source_path,classification,total_bytes,notes").eq("id", body.version_id).eq("app_id", app.id).maybeSingle();
    if (!ver || ver.status !== "build_required" || !ver.source_path) return json({ error: "That version has no source to build." }, 400);
    const plan = (ver.classification as { build?: ReturnType<typeof detectBuild> } | null)?.build;
    if (!plan) return json({ error: "Upload the source again so Spaces can read its build settings." }, 400);
    const settings = body.settings ?? {};
    const sv = validateBuildSettings(settings);
    if (!sv.ok) return json({ error: sv.errors.join(" "), errors: sv.errors }, 400);
    const { count: wsActive } = await admin.from("spaces_builds").select("id", { count: "exact", head: true }).eq("workspace_id", app.workspace_id).in("status", ["queued", "building", "validating_artifacts"]);
    if ((wsActive ?? 0) >= BUILD_LIMITS.maxActivePerWorkspace) return json({ error: "This workspace already has the maximum number of builds running." }, 429);
    const { count: today } = await admin.from("spaces_builds").select("id", { count: "exact", head: true }).eq("app_id", app.id).gte("created_at", new Date(Date.now() - 86400_000).toISOString());
    if ((today ?? 0) >= BUILD_LIMITS.maxPerAppPerDay) return json({ error: "Daily build limit reached for this app." }, 429);
    const { data: open } = await admin.from("spaces_builds").select("id").eq("source_version_id", ver.id).in("status", CANCELLABLE).limit(1).maybeSingle();
    if (open) return json({ error: "A build for this version is already open.", build_id: open.id }, 409);
    // No execution provider is approved yet: nothing runs and nothing is reported as built.
    const provider = "none";
    const status = "failed";
    const failure = "No build execution service is enabled. Build the app on your computer, then upload the compiled output folder. Nothing has run.";
    const { data: b, error: bErr } = await admin.from("spaces_builds").insert({
      app_id: app.id, workspace_id: app.workspace_id, requested_by: user.id, source_version_id: ver.id, source_kind: /github/i.test(String((ver as Record<string, unknown>).notes ?? "")) ? "github" : "zip",
      settings: { ...plan, overrides: settings }, provider, status, failure, root_dir: plan.root, finished_at: new Date().toISOString(),
      source_bytes: Number(ver.total_bytes), log: [`Detected ${plan.frameworkLabel}.`, ...(status === "awaiting_service" ? ["Automated builds aren't switched on yet, so this build is waiting. Nothing has run."] : [])],
    }).select("id,status").single();
    if (bErr || !b) return json({ error: "Could not record the build." }, 500);
    await event(app, "build_requested", { number: ver.number, status }, user.id);
    return json({ ok: true, build: b });
  }
  if (body.action === "cancel_build") {
    const { data: b } = await admin.from("spaces_builds").select("id,status").eq("id", body.build_id).eq("app_id", app.id).maybeSingle();
    if (!b || !CANCELLABLE.includes(b.status)) return json({ error: "That build can't be cancelled." }, 400);
    await admin.from("spaces_builds").update({ status: "cancelled", finished_at: new Date().toISOString() }).eq("id", b.id);
    return json({ ok: true });
  }

  if (body.action === "rollback") {
    const { data: ver } = await admin.from("spaces_versions").select("id,number,status,approval_status,retired_at").eq("id", body.version_id).eq("app_id", app.id).maybeSingle();
    if (!ver || ver.status !== "ready" || ver.retired_at || ver.approval_status === "pending" || ver.approval_status === "rejected") return json({ error: "That version can't be restored." }, 400);
    if (needsApproval) return json({ error: "This workspace requires approval; ask an owner or administrator to roll back." }, 403);
    await admin.from("spaces_apps").update({ current_version_id: ver.id }).eq("id", app.id);
    await event(app, "rolled_back", { number: ver.number }, user.id);
    const { data: v2 } = await admin.from("spaces_versions").select("manifest").eq("id", ver.id).single();
    const edge = await syncEdge(app, ver.id, (v2?.manifest as { entry?: string } | null)?.entry ?? "index.html");
    return json({ ok: true, edge });
  }

  if (body.action === "edge_sync") {
    const { data: v } = app.current_version_id ? await admin.from("spaces_versions").select("manifest").eq("id", app.current_version_id).single() : { data: null };
    return json(await syncEdge(app, app.current_version_id, (v?.manifest as { entry?: string } | null)?.entry ?? "index.html"));
  }
  if (body.action === "edge_check") return json(await recheckEdge(app));

  // export
  const chosen = body.action === "export" ? body.version_id ?? app.current_version_id : app.current_version_id;
  const verQuery=admin.from("spaces_versions").select("*").eq("app_id",app.id);
  const { data: ver }=chosen?await verQuery.eq("id",chosen).maybeSingle():await verQuery.neq("status","failed").order("number",{ascending:false}).limit(1).maybeSingle();
  if(!ver || (!ver.has_compiled && !ver.source_path))return json({error:"No retained source or compiled files are available for this version."},400);
  const prefix = `sites/${app.id}/${ver.id}`;
  const out: Record<string, Uint8Array> = {};
  const walk = async (dir: string): Promise<void> => {
    for (let offset=0;;offset+=1000) {
    const { data, error } = await store().list(dir, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error("Could not read export files.");
    for (const item of data ?? []) {
      const full = `${dir}/${item.name}`;
      if (item.id === null) await walk(full);
      else { const { data: f } = await store().download(full); if (f) out["app/" + full.slice(prefix.length + 1)] = new Uint8Array(await f.arrayBuffer()); }
    }
    if (!data || data.length<1000) break;
    }
  };
  if(ver.has_compiled)await walk(prefix);
  const passport = await buildPassport(app.id);
  const manifest = ver.manifest ?? { specVersion: SPEC_VERSION, name: app.name, version: `0.0.${ver.number}`, type: "static", entry: "index.html", builtWith: app.built_with };
  if (ver.source_path) { const { data: src } = await store().download(ver.source_path); if (src) out["source.zip"] = new Uint8Array(await src.arrayBuffer()); }
  out["spaces.json"] = strToU8(JSON.stringify(manifest, null, 2));
  out["passport.json"] = strToU8(JSON.stringify(passport, null, 2));
  out["documentation.md"] = strToU8(app.documentation??"");
  const {data:configMeta}=await admin.from("spaces_app_config").select("environment,name,description").eq("app_id",app.id);
  out["public-config-metadata.json"]=strToU8(JSON.stringify(configMeta??[],null,2));
  out["README.md"] = strToU8(`# ${app.name}\n\nPortable export from Loumilab Spaces (${new Date().toISOString().slice(0, 10)}).\n\n- \`app/\` — the built application. Host it on any static web host (open app/index.html).\n- \`spaces.json\` — Spaces App Specification manifest.\n- \`passport.json\` — identity, versions and history.\n\nTo bring it back into Spaces, create an app and upload this ZIP on the Deploy tab.\n`);
  if(!ver.has_compiled)out["README.md"]=strToU8(`# ${app.name}\n\nSource-only export. Unpack source.zip to recover the retained source. No compiled application is present and this package cannot be published directly. External databases, credentials and service data are not included.\n`);
  const zip = zipSync(out, { level: 6 });
  const path = `exports/${app.id}/${Date.now()}.zip`;
  const { error: upErr } = await store().upload(path, zip, { contentType: "application/zip" });
  if (upErr) return json({ error: "Export failed" }, 500);
  const { data: signed } = await store().createSignedUrl(path, 600, { download: `${app.slug}-v${ver.number}.zip` });
  await event(app, "exported", { number: ver.number, bytes: zip.length }, user.id);
  return json({ url: signed?.signedUrl });
});
