import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { admin, requireUser } from "../_shared/auth.ts";
import { scoreChecks, type Check } from "../_shared/securityChecks.ts";

/** Cybersecurity add-on: public DNS, TLS and header checks for the merchant's own domain. Read-only, nothing is changed. */
const Body = z.object({ domain: z.string().min(3).max(253).regex(/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i) });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function txt(name: string): Promise<string[]> {
  const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=TXT`, { headers: { accept: "application/dns-json" } });
  const j = await r.json().catch(() => ({}));
  return ((j.Answer ?? []) as { data: string }[]).map((a) => a.data.replace(/^"|"$/g, "").replace(/"\s*"/g, ""));
}
async function hasType(name: string, type: string) {
  const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: "application/dns-json" } });
  const j = await r.json().catch(() => ({}));
  return (j.Answer ?? []).length > 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const user = await requireUser(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    const p = Body.safeParse(await req.json().catch(() => null));
    if (!p.success) return json({ error: "Enter a domain like yourbusiness.com" }, 400);
    const domain = p.data.domain.toLowerCase().replace(/^www\./, "");
    const { data: m } = await admin.from("merchants").select("id").eq("owner_id", user.id).maybeSingle();
    if (!m) return json({ error: "No business profile yet." }, 404);
    const { data: ent } = await admin.rpc("sites_module_entitled", { _merchant: m.id, _module: "security" });
    if (!ent) return json({ error: "Turn on the Cybersecurity add-on first." }, 402);
    const { data: recent } = await admin.from("security_scans").select("id").eq("merchant_id", m.id).gte("created_at", new Date(Date.now() - 3600e3).toISOString());
    if ((recent?.length ?? 0) >= 10) return json({ error: "You've run 10 checks this hour. Try again later." }, 429);

    const checks: Check[] = [];
    const root = await txt(domain);
    const spf = root.find((t) => t.toLowerCase().startsWith("v=spf1"));
    checks.push({ id: "spf", label: "SPF (who may send your email)", status: !spf ? "fail" : /[-~]all/.test(spf) ? "pass" : "warn", detail: spf ?? "No SPF record found." });
    const dmarc = (await txt(`_dmarc.${domain}`)).find((t) => t.toLowerCase().startsWith("v=dmarc1"));
    const pol = dmarc?.match(/p=(\w+)/i)?.[1]?.toLowerCase();
    checks.push({ id: "dmarc", label: "DMARC (blocks fake email from your domain)", status: !dmarc ? "fail" : pol === "none" ? "warn" : "pass", detail: dmarc ?? "No DMARC record found." });
    const selectors = ["google", "selector1", "selector2", "default", "k1", "resend", "s1"];
    let dkim = "";
    for (const s of selectors) { const t = (await txt(`${s}._domainkey.${domain}`)).find((x) => /v=dkim1|k=rsa|p=/i.test(x)); if (t) { dkim = s; break; } }
    checks.push({ id: "dkim", label: "DKIM (email signatures)", status: dkim ? "pass" : "warn", detail: dkim ? `Found for selector "${dkim}".` : "Not found on common selectors — your provider may use another." });
    checks.push({ id: "mx", label: "Mail servers (MX)", status: (await hasType(domain, "MX")) ? "pass" : "warn", detail: "Whether the domain can receive email." });
    checks.push({ id: "caa", label: "CAA (who may issue certificates)", status: (await hasType(domain, "CAA")) ? "pass" : "info", detail: "Optional extra protection." });

    let headers: Headers | null = null;
    try {
      const r = await fetch(`https://${domain}`, { redirect: "follow", signal: AbortSignal.timeout(10000) });
      headers = r.headers; await r.body?.cancel();
      checks.push({ id: "https", label: "HTTPS certificate", status: "pass", detail: "The site loads securely." });
    } catch { checks.push({ id: "https", label: "HTTPS certificate", status: "fail", detail: "The site didn't load over HTTPS." }); }
    try {
      const r = await fetch(`http://${domain}`, { redirect: "manual", signal: AbortSignal.timeout(8000) });
      const loc = r.headers.get("location") ?? ""; await r.body?.cancel();
      checks.push({ id: "redirect", label: "HTTP redirects to HTTPS", status: r.status >= 300 && r.status < 400 && loc.startsWith("https://") ? "pass" : "warn", detail: loc || `Status ${r.status}` });
    } catch { checks.push({ id: "redirect", label: "HTTP redirects to HTTPS", status: "info", detail: "Couldn't check." }); }
    const H: [string, string, string][] = [
      ["strict-transport-security", "HSTS", "Tells browsers to always use HTTPS."],
      ["content-security-policy", "Content Security Policy", "Limits what scripts can run."],
      ["x-content-type-options", "X-Content-Type-Options", "Stops file-type guessing."],
      ["referrer-policy", "Referrer-Policy", "Limits what links reveal."],
    ];
    for (const [h, label, detail] of H) checks.push({ id: h, label, status: headers ? (headers.get(h) ? "pass" : "warn") : "info", detail });
    const frame = headers && (headers.get("x-frame-options") || /frame-ancestors/i.test(headers.get("content-security-policy") ?? ""));
    checks.push({ id: "framing", label: "Clickjacking protection", status: headers ? (frame ? "pass" : "warn") : "info", detail: "Stops other sites embedding yours." });

    const score = scoreChecks(checks);
    const { data: row } = await admin.from("security_scans").insert({ merchant_id: m.id, domain, score, results: checks }).select("id, created_at").single();
    return json({ id: row?.id, domain, score, checks });
  } catch (e) {
    console.error("sites-security-scan", e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
