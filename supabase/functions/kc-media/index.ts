import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { admin } from "../_shared/auth.ts";

// Public delivery for Knowledge Center, homepage showcase and The Dot. media.
// A file is served only while published content still uses it, through a link
// that lasts minutes. Drafts, templates and fresh uploads are never public;
// signed-in admins read those straight from storage.
const bucket = "kc-media";
const Path = z.string().max(300).regex(/^[A-Za-z0-9_-]+(\/[A-Za-z0-9._-]+)+$/).refine((p) => !p.includes(".."));
const notFound = () => new Response(JSON.stringify({ error: "File not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "HEAD") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const parsed = Path.safeParse(new URL(req.url).searchParams.get("path"));
    if (!parsed.success) return notFound();
    const path = parsed.data;
    const { data: allowed, error } = await admin.rpc("kc_media_public", { _path: path });
    if (error || !allowed) return notFound();
    const { data, error: signError } = await admin.storage.from(bucket).createSignedUrl(path, 300);
    if (signError || !data) return notFound();
    return new Response(null, { status: 302, headers: { ...corsHeaders, Location: data.signedUrl, "Cache-Control": "public, max-age=240" } });
  } catch (err) {
    console.error("kc-media failed", err instanceof Error ? err.message : err);
    return notFound();
  }
});
