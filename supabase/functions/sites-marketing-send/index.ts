import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { admin, requireUser } from "../_shared/auth.ts";
import { sendManagedEmail } from "../_shared/managed-email.ts";

/** Sends a draft Marketing campaign once to opted-in subscribers. Claimed atomically via status draft → sending. */
const Body = z.object({ campaign_id: z.string().uuid(), origin: z.string().url().max(300) });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const MAX = 2000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const user = await requireUser(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    const p = Body.safeParse(await req.json().catch(() => null));
    if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
    const origin = new URL(p.data.origin).origin;
    if (!/^https:\/\/([a-z0-9-]+\.)*(loumilab\.com|lovable\.app)$/.test(origin) && !/^http:\/\/localhost(:\d{1,5})?$/.test(origin)) return json({ error: "Invalid origin" }, 400);

    const { data: c } = await admin.from("marketing_campaigns").select("id, merchant_id, subject, body, status").eq("id", p.data.campaign_id).maybeSingle();
    if (!c) return json({ error: "Campaign not found" }, 404);
    const { data: m } = await admin.from("merchants").select("id, business_name, contact_email, owner_id").eq("id", c.merchant_id).maybeSingle();
    if (!m || m.owner_id !== user.id) return json({ error: "Not authorised" }, 403);
    const { data: ent } = await admin.rpc("sites_module_entitled", { _merchant: m.id, _module: "marketing" });
    const { data: on } = await admin.from("merchant_modules").select("enabled").eq("merchant_id", m.id).eq("module_key", "marketing").maybeSingle();
    if (!ent || !on?.enabled) return json({ error: "Turn on the Marketing add-on first." }, 402);

    const { data: claimed } = await admin.from("marketing_campaigns").update({ status: "sending", updated_at: new Date().toISOString() }).eq("id", c.id).eq("status", "draft").select("id");
    if (!claimed?.length) return json({ error: "This campaign was already sent." }, 409);

    const { data: subs } = await admin.from("marketing_subscribers").select("email, unsubscribe_token").eq("merchant_id", m.id).is("unsubscribed_at", null).limit(MAX);
    let sent = 0;
    const paragraphs = esc(c.body).split(/\n{2,}/).map((x) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6">${x.replace(/\n/g, "<br>")}</p>`).join("");
    for (const s of subs ?? []) {
      const unsub = `${origin}/sites/unsubscribe/${s.unsubscribe_token}`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a">${paragraphs}<hr style="border:none;border-top:1px solid #e5e5e5;margin:24px 0"><p style="font-size:12px;color:#777">You're receiving this because you signed up for updates from ${esc(m.business_name)}. <a href="${unsub}">Unsubscribe</a>.</p></div>`;
      const r = await sendManagedEmail({ to: s.email, subject: c.subject, html, displayName: m.business_name, replyTo: m.contact_email ?? undefined, label: "sites_marketing", idempotencyKey: `mkt-${c.id}-${s.unsubscribe_token}` });
      if (r.ok) sent++;
    }
    await admin.from("marketing_campaigns").update({ status: "sent", sent_at: new Date().toISOString(), recipient_count: sent }).eq("id", c.id);
    return json({ ok: true, sent });
  } catch (e) {
    console.error("sites-marketing-send", e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
