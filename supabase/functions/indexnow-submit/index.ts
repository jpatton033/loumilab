import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { cleanUrls, INDEXNOW_ENDPOINT, INDEXNOW_HOST, INDEXNOW_KEY, INDEXNOW_KEY_LOCATION, sitemapUrls } from "../_shared/indexnow.ts";

/** Admin-only: tells IndexNow search engines which loumilab.com pages are new or changed. */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Body = z.union([
  z.object({ all: z.literal(true) }),
  z.object({ urls: z.array(z.string().url().max(2000)).min(1).max(500) }),
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
  const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: claims, error: claimErr } = await userClient.auth.getClaims(authHeader.replace("Bearer ", ""));
  if (claimErr || !claims?.claims) return json({ error: "Unauthorized" }, 401);
  const userId = claims.claims.sub as string;

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const [appRole, superRole] = await Promise.all([
    admin.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
    admin.from("admin_roles").select("role").eq("user_id", userId).eq("role", "super_admin").maybeSingle(),
  ]);
  if (!appRole.data && !superRole.data) return json({ error: "Forbidden" }, 403);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);

  let urls: string[];
  if ("all" in parsed.data) {
    const res = await fetch(`https://${INDEXNOW_HOST}/sitemap.xml`);
    if (!res.ok) return json({ error: "Could not read the sitemap", status: res.status }, 502);
    urls = cleanUrls(sitemapUrls(await res.text()));
  } else {
    urls = cleanUrls(parsed.data.urls);
  }
  if (!urls.length) return json({ error: "No loumilab.com pages to submit" }, 400);

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: INDEXNOW_HOST, key: INDEXNOW_KEY, keyLocation: INDEXNOW_KEY_LOCATION, urlList: urls }),
  });
  if (!res.ok) {
    const details = await res.text();
    console.error(`IndexNow failed [${res.status}]: ${details}`);
    return json({ error: "IndexNow refused the request", status: res.status, details }, 502);
  }
  return json({ ok: true, submitted: urls.length, status: res.status });
});
