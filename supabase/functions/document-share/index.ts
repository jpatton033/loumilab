import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { admin } from "../_shared/auth.ts";

// Opens a business document from a share link. The link carries a random code;
// only its hash is stored, so the owner can end access at any time by removing
// the link or deleting the file. The storage link handed back lasts one minute.
const bucket = "merchant-documents";
const Token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const notFound = () => new Response(JSON.stringify({ error: "This link has expired or was removed." }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const sha256Hex = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "HEAD") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const parsed = Token.safeParse(new URL(req.url).searchParams.get("t"));
    if (!parsed.success) return notFound();
    const { data: share, error } = await admin
      .from("merchant_document_shares")
      .select("expires_at, merchant_id, merchant_documents!inner(name, storage_path, merchant_id)")
      .eq("token_hash", await sha256Hex(parsed.data))
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    const doc = share?.merchant_documents as unknown as { name: string; storage_path: string; merchant_id: string } | undefined;
    if (error || !share || !doc || doc.merchant_id !== share.merchant_id) return notFound();
    // Only files inside the sharing business's own folder may ever be served.
    if (!doc.storage_path.startsWith(`${share.merchant_id}/`) || doc.storage_path.includes("..")) return notFound();
    const { data, error: signError } = await admin.storage.from(bucket).createSignedUrl(doc.storage_path, 60, { download: doc.name });
    if (signError || !data) return notFound();
    return new Response(null, { status: 302, headers: { ...corsHeaders, Location: data.signedUrl, "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("document-share failed", err instanceof Error ? err.message : err);
    return notFound();
  }
});
