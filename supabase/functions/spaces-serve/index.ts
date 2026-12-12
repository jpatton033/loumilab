import { admin } from "../_shared/auth.ts";
import { verifyServe } from "../_shared/spacesToken.ts";
import { contentType } from "../_shared/spacesSpec.ts";
import { routeFor, type RoutingRules } from "../_shared/spacesRouting.ts";
import { servingStateAllowed, servingNeedsIdentity } from "../_shared/spacesServing.ts";

/**
 * Serves files of one app version. Every request (not just the page) needs a valid
 * signed, expiring token in the path: /spaces-serve/<token>/<file>. Runs on the
 * backend's own origin, never on loumilab.com, and forces a sandboxed opaque origin.
 */
const base = {
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-popups",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "cross-origin",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: { ...base, "Access-Control-Allow-Headers": "*" } });
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: base });
  const parts = new URL(req.url).pathname.split("/spaces-serve/")[1]?.split("/") ?? [];
  const [token, ...rest] = parts;
  const claims = token ? await verifyServe(token) : null;
  if (!claims) return new Response("Link expired. Reload the app.", { status: 403, headers: base });
  const { data: app } = await admin.from("spaces_apps").select("id,status,visibility,sharing_scope,access_epoch").eq("id", claims.a).maybeSingle();
  const { data: suspended } = await admin.from("spaces_suspensions").select("app_id").eq("app_id", claims.a).maybeSingle();
  let allowed = servingStateAllowed(app,claims,!!suspended);
  if (allowed && servingNeedsIdentity(app!,!!claims.preview)) {
    const { data } = claims.u ? await admin.rpc(claims.preview ? "spaces_can_manage_app" : "spaces_can_view_app", { _app: claims.a, _uid: claims.u }) : { data: false };
    allowed = data === true;
  }
  const { data: version } = await admin.from("spaces_versions").select("id,manifest,has_compiled,status,retired_at").eq("id", claims.v).eq("app_id", claims.a).maybeSingle();
  if (!allowed || !version?.has_compiled || version.status !== "ready" || version.retired_at) return new Response("This link no longer has access. Reload Spaces.", { status: 403, headers: { ...base, "Cache-Control": "no-store" } });
  let path: string;
  try { path = decodeURIComponent(rest.join("/")) || "index.html"; } catch { return new Response("Bad path", { status: 400, headers: base }); }
  if (path.endsWith("/")) path += "index.html";
  if (path.split("/").includes("..") || path.includes("\\") || path.includes("\0")) return new Response("Bad path", { status: 400, headers: base });
  if (path === "__spaces/config.json") {
    const { data } = await admin.from("spaces_app_config").select("name,value").eq("app_id", claims.a).eq("environment", claims.preview ? "preview" : "production");
    return new Response(req.method === "HEAD" ? null : JSON.stringify(Object.fromEntries((data ?? []).map(x => [x.name,x.value]))), { headers: { ...base, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  const manifest = version.manifest as { routing?: string; entry?: string; routingRules?: RoutingRules } | null;
  const route = routeFor(path,manifest?.routingRules);
  if (route.redirect) return new Response(null,{status:route.status,headers:{...base,Location:`${new URL(req.url).pathname.split("/spaces-serve/")[0]}/spaces-serve/${token}/${route.redirect.replace(/^\//,"")}`,"Cache-Control":"no-store"}});
  path=route.path;
  let { data, error } = await admin.storage.from("spaces-artifacts").download(`sites/${claims.a}/${claims.v}/${path}`);
  if ((!data || error) && manifest?.routing === "spa" && !/\.[a-z0-9]+$/i.test(path)) {
    ({ data, error } = await admin.storage.from("spaces-artifacts").download(`sites/${claims.a}/${claims.v}/${manifest.entry ?? "index.html"}`));
    path = manifest.entry ?? "index.html";
  }
  if (error || !data) {
    if(manifest?.routingRules?.notFound){const {data:page}=await admin.storage.from("spaces-artifacts").download(`sites/${claims.a}/${claims.v}/${manifest.routingRules.notFound}`);if(page)return new Response(req.method==="HEAD"?null:page,{status:404,headers:{...base,"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});}
    return new Response("Not found", { status: 404, headers: base });
  }
  return new Response(req.method === "HEAD" ? null : data, {
    headers: { ...base, "Content-Type": contentType(path), "Cache-Control": "no-store" },
  });
});
