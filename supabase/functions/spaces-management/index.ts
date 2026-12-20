import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { zipSync } from "npm:fflate@0.8.2";
import { admin, requireUser } from "../_shared/auth.ts";
import { publicConfigErrors, shareVisibility, cloneAllowed, riskChangeAllowed } from "../_shared/spacesManagement.ts";
import { syncEdge } from "../_shared/spacesEdge.ts";
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
const id=z.string().uuid();
const Body=z.discriminatedUnion("action",[
 z.object({action:z.literal("save_details"),app_id:id,name:z.string().trim().min(1).max(80),description:z.string().max(500),documentation:z.string().max(50000),risk_level:z.number().int().min(1).max(3)}),
 z.object({action:z.literal("save_config"),app_id:id,environment:z.enum(["production","preview"]),entries:z.array(z.object({name:z.string().max(65),value:z.string().max(500),description:z.string().max(300).optional()})).max(50)}),
 z.object({action:z.literal("share"),app_id:id,scope:z.enum(["private","selected","workspace","organization","public"]),user_ids:z.array(id).max(100).default([])}),
 z.object({action:z.literal("list"),app_id:id,tier:z.enum(["workspace","organization","public"]),category:z.string().trim().min(1).max(60),allow_clone:z.boolean()}),
 z.object({action:z.literal("unlist"),app_id:id}),
 z.object({action:z.literal("clone"),app_id:id,target_id:id}),
 z.object({action:z.literal("report"),app_id:id,reason:z.string().trim().min(10).max(1000)}),
 z.object({action:z.literal("notifications")}),
 z.object({action:z.literal("mark_read"),notification_id:id}),
 z.object({action:z.literal("admin_overview")}),
 z.object({action:z.literal("suspend"),app_id:id,reason:z.string().trim().min(10).max(1000)}),
 z.object({action:z.literal("unsuspend"),app_id:id}),
 z.object({action:z.literal("review_report"),report_id:id,status:z.enum(["reviewed","dismissed"])}),
]);
async function check(app:string,uid:string,manage=false){const {data,error}=await admin.rpc(manage?"spaces_can_manage_app":"spaces_can_view_app",{_app:app,_uid:uid});return !error&&data===true;}
async function record(app:{id:string;workspace_id:string},uid:string,kind:string,detail:unknown={}){ const {error}=await admin.from("spaces_passport_events").insert({app_id:app.id,workspace_id:app.workspace_id,actor_id:uid,kind,detail}); if(error)throw error; }
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
 const user=await requireUser(req);if(!user)return json({error:"Sign in required"},401);
 let body:z.infer<typeof Body>;try{const parsed=Body.safeParse(await req.json());if(!parsed.success)return json({error:"Check the supplied fields."},400);body=parsed.data;}catch{return json({error:"Invalid request"},400);}
 try{
 if(body.action==="notifications"){const {data,error}=await admin.from("spaces_notifications").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);if(error)throw error;return json({notifications:data});}
 if(body.action==="mark_read"){const {error}=await admin.from("spaces_notifications").update({read_at:new Date().toISOString()}).eq("id",body.notification_id).eq("user_id",user.id);if(error)throw error;return json({ok:true});}
 const isAdminAction=["admin_overview","suspend","unsuspend","review_report"].includes(body.action);
 if(isAdminAction){const caller=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:req.headers.get("Authorization")!}},auth:{persistSession:false}});const {data}=await caller.rpc("has_admin_role",{_user_id:user.id,_role:"super_admin"});if(data!==true)return json({error:"Platform administrator required"},403);}
 if(body.action==="admin_overview"){
 const [apps,workspaces,reports,suspensions,versions]=await Promise.all([admin.from("spaces_apps").select("id,name,slug,workspace_id,status,visibility,edge_status,current_version_id,created_at").order("created_at",{ascending:false}).limit(500),admin.from("spaces_workspaces").select("id,name,kind,parent_id").limit(500),admin.from("spaces_abuse_reports").select("id,app_id,reason,status,created_at").order("created_at",{ascending:false}).limit(100),admin.from("spaces_suspensions").select("app_id,reason,created_at"),admin.from("spaces_versions").select("app_id,total_bytes,status").limit(5000)]);
 if([apps,workspaces,reports,suspensions,versions].some(r=>r.error))throw new Error("Unable to load operational records.");
 return json({apps:apps.data,workspaces:workspaces.data,reports:reports.data,suspensions:suspensions.data,stored_version_bytes:(versions.data??[]).reduce((s,v)=>s+Number(v.total_bytes),0),note:"Recorded version bytes; excludes ZIP archives, exports and provider overhead. Lists are capped, not full-platform totals."});}
 if(body.action==="review_report"){const {error}=await admin.from("spaces_abuse_reports").update({status:body.status}).eq("id",body.report_id);if(error)throw error;return json({ok:true});}
 const {data:app,error}=await admin.from("spaces_apps").select("*").eq("id",body.app_id).maybeSingle();if(error)throw error;if(!app)return json({error:"App not found"},404);
 if(body.action==="report"){
 const {data:listed}=await admin.rpc("spaces_library_visible",{_app:app.id,_uid:user.id});if(!listed&&!await check(app.id,user.id))return json({error:"App unavailable"},404);
 const {error}=await admin.from("spaces_abuse_reports").insert({app_id:app.id,reporter_id:user.id,reason:body.reason});if(error)throw error;return json({ok:true});}
 if(body.action==="clone"){
 const {data:visible}=await admin.rpc("spaces_library_visible",{_app:app.id,_uid:user.id});const {data:listing}=await admin.from("spaces_library_listings").select("allow_clone").eq("app_id",app.id).maybeSingle();
 if(!cloneAllowed(visible===true,listing?.allow_clone===true,!!app.current_version_id))return json({error:"The publisher has not allowed this template to be copied."},403);
 if(!await check(body.target_id,user.id,true))return json({error:"Choose an app you manage."},403);
 const {data:target}=await admin.from("spaces_apps").select("current_version_id,visibility").eq("id",body.target_id).single();if(target?.visibility!=="private")return json({error:"Template copies must start in a private application."},400);if(target?.current_version_id)return json({error:"Use a new app; an existing live app is never replaced by cloning."},409);
 const out:Record<string,Uint8Array>={};const bucket=admin.storage.from("spaces-artifacts");const prefix=`sites/${app.id}/${app.current_version_id}`;
 const walk=async(dir:string):Promise<void>=>{for(let offset=0;;offset+=1000){const {data,error}=await bucket.list(dir,{limit:1000,offset,sortBy:{column:"name",order:"asc"}});if(error)throw error;for(const item of data??[]){const path=`${dir}/${item.name}`;if(item.id===null)await walk(path);else{const {data:file,error}=await bucket.download(path);if(error||!file)throw new Error("Template files unavailable");out[path.slice(prefix.length+1)]=new Uint8Array(await file.arrayBuffer());}}if(!data||data.length<1000)break;}};
 await walk(prefix);delete out["__spaces/config.json"];if(!Object.keys(out).length)throw new Error("No compiled template files.");
 const upload_path=`uploads/${body.target_id}/${crypto.randomUUID()}.zip`;const {error}=await bucket.upload(upload_path,zipSync(out),{contentType:"application/zip"});if(error)throw error;return json({upload_path,note:"Only publisher-authorized compiled files are copied. No source archive, configuration records or external service data is copied. Review the template for embedded external URLs before publication."});}
 if(!isAdminAction&&!await check(app.id,user.id,true))return json({error:"Application manager required"},403);
 if(body.action==="suspend"){
 const edge=await syncEdge({...app,status:"archived"},null);if(edge.error)return json({error:"Could not confirm the public app is offline. Suspension has not been completed."},502);
 const {error}=await admin.from("spaces_suspensions").upsert({app_id:app.id,reason:body.reason,suspended_by:user.id});if(error)throw error;await record(app,user.id,"suspended");return json({ok:true});}
 if(body.action==="unsuspend"){const {error}=await admin.from("spaces_suspensions").delete().eq("app_id",app.id);if(error)throw error;await record(app,user.id,"unsuspended");return json({ok:true,note:"Suspension removed. A manager can retry public hosting."});}
 const {data:suspended}=await admin.from("spaces_suspensions").select("app_id").eq("app_id",app.id).maybeSingle();if(suspended)return json({error:"Suspended applications cannot be changed."},403);
 if(body.action==="save_details"){const {data:rank}=await admin.rpc("spaces_role_rank",{_ws:app.workspace_id,_uid:user.id});if(!riskChangeAllowed(app.risk_level,body.risk_level,Number(rank??0)))return json({error:"Only an owner or administrator can lower the risk level."},403);const {error}=await admin.from("spaces_apps").update({name:body.name,description:body.description,documentation:body.documentation,risk_level:body.risk_level}).eq("id",app.id);if(error)throw error;await record(app,user.id,"documentation_changed");return json({ok:true});}
 if(body.action==="save_config"){
 const errors=publicConfigErrors(body.entries);if(errors.length)return json({error:errors.join(" ")},400);
 // Upsert first; delete removed names only after successful write. Values never enter the audit trail.
 if(body.entries.length){const {error}=await admin.from("spaces_app_config").upsert(body.entries.map(e=>({...e,description:e.description??"",app_id:app.id,environment:body.environment,updated_at:new Date().toISOString()})));if(error)throw error;}
 const {data:old}=await admin.from("spaces_app_config").select("name").eq("app_id",app.id).eq("environment",body.environment);
 const removed=(old??[]).filter(e=>!body.entries.some(n=>n.name===e.name)).map(e=>e.name);if(removed.length){const {error}=await admin.from("spaces_app_config").delete().eq("app_id",app.id).eq("environment",body.environment).in("name",removed);if(error)throw error;}
 const {error}=await admin.from("spaces_config_events").insert({app_id:app.id,environment:body.environment,name:"Settings updated",actor_id:user.id});if(error)throw error;
 await record(app,user.id,"configuration_changed",{environment:body.environment,count:body.entries.length});
 if(body.environment==="production"&&app.visibility==="link"&&app.current_version_id){const {data:v}=await admin.from("spaces_versions").select("manifest").eq("id",app.current_version_id).single();const edge=await syncEdge(app,app.current_version_id,(v?.manifest as {entry?:string}|null)?.entry??"index.html");if(edge.error)return json({error:"Settings were saved, but public delivery could not be updated. Retry hosting before relying on them."},502);}
 return json({ok:true});}
 if(body.action==="share"){
 const {data:ws}=await admin.from("spaces_workspaces").select("kind,parent_id,allow_public").eq("id",app.workspace_id).single();
 const {data:org}=ws?.parent_id?await admin.from("spaces_workspaces").select("allow_public").eq("id",ws.parent_id).single():{data:null};
 if(body.scope==="organization"&&!ws?.parent_id&&ws?.kind!=="organization")return json({error:"Attach this workspace to an organization first."},400);
 if(body.scope==="public"&&(ws?.allow_public===false||org?.allow_public===false))return json({error:"This workspace or organization prohibits public publishing."},403);
 if(body.scope!=="public"&&app.visibility==="link"){const edge=await syncEdge({...app,visibility:"private"},null);if(edge.error)return json({error:"Could not confirm the old public address is offline. Sharing was not changed."},502);}
 // Always revoke old explicit grants before changing scope; a failure stays fail-closed.
 const {error:del}=await admin.from("spaces_app_access").delete().eq("app_id",app.id);if(del)throw del;
 if(body.scope==="selected"&&body.user_ids.length){const {error}=await admin.from("spaces_app_access").insert([...new Set(body.user_ids)].map(user_id=>({app_id:app.id,user_id})));if(error)throw error;}
 const {error}=await admin.from("spaces_apps").update({visibility:shareVisibility(body.scope),sharing_scope:["selected","organization"].includes(body.scope)?body.scope:"inherit"}).eq("id",app.id);if(error)throw error;
 await record(app,user.id,"sharing_changed",{scope:body.scope});return json({ok:true,note:"Sharing updated. Public hosting can be activated separately after review."});}
 if(body.action==="unlist"){const {error}=await admin.from("spaces_library_listings").delete().eq("app_id",app.id);if(error)throw error;await record(app,user.id,"library_removed");return json({ok:true});}
 if(body.action==="list"){
 if(!app.current_version_id||app.status!=="active")return json({error:"Publish an active compiled application first."},400);
 if(body.tier==="public"&&(app.visibility!=="link"||app.sharing_scope!=="inherit"||app.edge_status!=="live"))return json({error:"Public Library apps must have confirmed live public hosting."},400);
 if(body.tier==="workspace"&&(app.visibility!=="workspace"||app.sharing_scope!=="inherit"))return json({error:"Choose workspace sharing first."},400);
 if(body.tier==="organization"&&app.sharing_scope!=="organization")return json({error:"Choose organization sharing first."},400);
 const {error}=await admin.from("spaces_library_listings").upsert({app_id:app.id,tier:body.tier,category:body.category,allow_clone:body.allow_clone,published_by:user.id,published_at:new Date().toISOString()});if(error)throw error;await record(app,user.id,"library_published",{tier:body.tier});return json({ok:true});}
 return json({error:"Unsupported action"},400);
 }catch(error){console.error("Spaces management operation failed",error instanceof Error?error.message:"operation error");return json({error:"The change could not be completed. Refresh and try again."},500);}
});
