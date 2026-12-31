import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { brandShell } from "../_shared/brand-email.ts";
import { z } from "npm:zod@3";
import { admin, requireUser } from "../_shared/auth.ts";
import { sendManagedEmail } from "../_shared/managed-email.ts";
import { normalizeInquiryForm, validateInquiry } from "../_shared/inquiryForm.ts";
import { REQUEST_TYPE_LABELS } from "../_shared/itemActions.ts";

/**
 * Inquiries and requests for Loumilab Sites.
 *
 * submit         — public. A visitor's form is validated against the business's
 *                  saved form, stored as a request, then both emails are sent.
 * customer_reply — public, by the visitor's private link. Messaging plans only.
 * reply          — signed-in owner replies inside the platform. Messaging plans only.
 *
 * Nothing here creates an order or a marketing signup.
 */
const SITE = "https://loumilab.com";

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("submit"),
    slug: z.string().min(1).max(120),
    product_id: z.string().uuid().nullish(),
    request_type: z.enum(["quote", "inquire", "service", "contact"]),
    values: z.record(z.union([z.string().max(4100), z.number(), z.boolean(), z.null()])),
    /** Honeypot: real visitors never fill this in. */
    website: z.string().max(200).optional(),
  }),
  z.object({ action: z.literal("customer_reply"), token: z.string().uuid(), body: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal("reply"), job_id: z.string().uuid(), body: z.string().trim().min(1).max(2000) }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const line = (label: string, value: string) =>
  `<tr><td style="padding:6px 12px 6px 0;color:#71717a;font-size:14px;vertical-align:top;white-space:nowrap">${esc(label)}</td><td style="padding:6px 0;font-size:14px;white-space:pre-wrap">${esc(value)}</td></tr>`;
const shell = (heading: string, title: string, body: string, foot: string) =>
  heading === "Loumilab Sites" ? brandShell({ heading: title, body, label: "Sites", footer: foot }) :
  `<!doctype html><html><body style="margin:0;padding:24px;background:#ffffff;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;border:1px solid #e4e4e7;border-radius:18px;overflow:hidden">
  <tr><td style="background:#18181b;padding:20px 28px;color:#ffffff;font-size:14px;font-weight:600">${esc(heading)}</td></tr>
  <tr><td style="padding:28px"><h1 style="margin:0 0 14px;font-size:20px;font-weight:600">${esc(title)}</h1>${body}</td></tr>
  <tr><td style="background:#fafafa;padding:16px 28px;font-size:12px;color:#71717a;border-top:1px solid #e4e4e7">${esc(foot)}</td></tr></table></body></html>`;
const button = (href: string, label: string) =>
  `<p style="margin:22px 0 0"><a href="${href}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600">${esc(label)}</a></p>`;

const limited = async (key: string, max: number, seconds = 3600) => {
  const { data } = await admin.rpc("check_and_increment_rate_limit", { _key: key, _max_count: max, _window_seconds: seconds });
  return data === true;
};
const messagingOn = async (merchantId: string) => {
  const { data } = await admin.rpc("merchant_messaging_enabled", { _merchant_id: merchantId });
  return data === true;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Please check the form and try again." }, 400);
    const input = parsed.data;
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    if (input.action === "submit") {
      // Bots that fill the hidden field get a normal-looking answer and nothing is stored.
      if (input.website) return json({ ok: true });
      if (await limited(`site_inquiry:ip:${ip}`, 12)) return json({ error: "Too many requests. Please try again later." }, 429);

      const { data: store } = await admin.from("merchant_storefronts")
        .select("id, merchant_id, name, slug, is_published, inquiry_form").eq("slug", input.slug).maybeSingle();
      if (!store || !store.is_published) return json({ error: "This website isn't taking requests right now." }, 404);
      const { data: merchant } = await admin.from("merchants")
        .select("id, business_name, contact_email, site_type, inquiry_notify, inquiry_notify_email").eq("id", store.merchant_id).maybeSingle();
      if (!merchant) return json({ error: "This website isn't taking requests right now." }, 404);

      let product: { id: string; name: string } | null = null;
      if (input.product_id) {
        const { data } = await admin.from("merchant_products").select("id, name")
          .eq("id", input.product_id).eq("storefront_id", store.id).eq("is_active", true).maybeSingle();
        if (!data) return json({ error: "That item is no longer available." }, 409);
        product = data;
      }

      const form = normalizeInquiryForm(store.inquiry_form, merchant.site_type);
      // The item always comes from the catalog when the visitor opened the form from one.
      const result = validateInquiry(form, product ? { ...input.values, item: product.name } : input.values);
      if (!result.ok) return json({ error: Object.values(result.errors)[0], fields: result.errors }, 400);
      const d = result.data;
      const title = (product?.name ?? d.item ?? REQUEST_TYPE_LABELS[input.request_type]).slice(0, 160);

      const { data: job, error } = await admin.from("merchant_jobs").insert({
        merchant_id: merchant.id, product_id: product?.id ?? null, request_type: input.request_type, title,
        customer_name: d.name.slice(0, 120), customer_email: d.email, customer_phone: d.phone,
        service_address: d.address, problem_description: d.message, quantity: d.quantity,
        preferred_date: d.preferred_date, form_responses: d.responses, status: "request", request_status: "new",
      }).select("id, public_token").single();
      if (error || !job) {
        // Rate-limit and email checks in the database carry a message meant for the visitor.
        const visitor = error?.code === "22023" ? error.message : "We couldn't send your request. Please try again.";
        if (error?.code !== "22023") console.error("Inquiry insert failed:", error?.code);
        return json({ error: visitor }, error?.code === "22023" ? (/valid email/i.test(visitor) ? 400 : 429) : 500);
      }

      const type = REQUEST_TYPE_LABELS[input.request_type];
      const details = [
        line("Type", type), line("About", title),
        d.quantity ? line("Quantity", String(d.quantity)) : "",
        d.preferred_date ? line("Preferred date", d.preferred_date) : "",
      ].join("");
      const sends: Promise<unknown>[] = [];
      const to = merchant.inquiry_notify_email || merchant.contact_email;
      if (merchant.inquiry_notify && to) {
        const full = details + line("Name", d.name) + line("Email", d.email)
          + (d.phone ? line("Phone", d.phone) : "") + (d.address ? line("Address", d.address) : "")
          + (d.message ? line("Message", d.message) : "")
          + d.responses.map((r) => line(r.label, typeof r.value === "boolean" ? (r.value ? "Yes" : "No") : r.value)).join("");
        sends.push(sendManagedEmail({
          to, replyTo: d.email, displayName: "Loumilab Sites", label: "sites-inquiry-owner",
          subject: `New ${type.toLowerCase()}: ${title}`, idempotencyKey: `inquiry-owner-${job.id}`,
          html: shell("Loumilab Sites", `New ${type.toLowerCase()} from ${d.name}`,
            `<table role="presentation" cellpadding="0" cellspacing="0">${full}</table>${button(`${SITE}/sites/dashboard?tab=inquiries`, "Open Inquiries & Requests")}<p style="margin:16px 0 0;font-size:13px;color:#71717a">Reply to this email to answer ${esc(d.name)} directly.</p>`,
            `Sent because someone used the form on ${store.name}. You can turn these emails off in your dashboard.`),
        }));
      }
      sends.push(sendManagedEmail({
        // No reply address here: the form's email is unverified, so the owner's private address stays out of this message.
        to: d.email, displayName: merchant.business_name, label: "sites-inquiry-customer",
        subject: `${merchant.business_name} received your request`, idempotencyKey: `inquiry-customer-${job.id}`,
        html: shell(merchant.business_name, "We received your request",
          `<p style="margin:0 0 14px;font-size:14px;line-height:1.6">${esc(merchant.business_name)} has your request and will get back to you. This message only confirms it was received. Nothing is booked, priced or ordered until the business confirms it with you.</p><table role="presentation" cellpadding="0" cellspacing="0">${details}</table>${button(`${SITE}/orders/request/${job.public_token}`, "View your request")}`,
          `You received this because this address was entered on ${store.name}. If that wasn't you, you can ignore this email.`),
      }));
      const results = await Promise.all(sends);
      return json({ ok: true, token: job.public_token, confirmation: form.confirmation, emails: results.length });
    }

    if (input.action === "customer_reply") {
      if (await limited(`site_inquiry_msg:ip:${ip}`, 40)) return json({ error: "Too many messages. Please try again later." }, 429);
      const { data: job } = await admin.from("merchant_jobs")
        .select("id, merchant_id, title, customer_name, request_status, merchant_unread_count").eq("public_token", input.token).maybeSingle();
      if (!job) return json({ error: "This request is no longer available." }, 404);
      if (!(await messagingOn(job.merchant_id))) return json({ error: "Messaging isn't available for this business." }, 403);
      if (job.request_status === "archived") return json({ error: "This request is closed." }, 409);
      if (await limited(`site_inquiry_msg:job:${job.id}`, 20)) return json({ error: "Too many messages. Please try again later." }, 429);
      const { data: msg, error } = await admin.from("inquiry_messages")
        .insert({ job_id: job.id, merchant_id: job.merchant_id, sender: "customer", body: input.body }).select("id").single();
      if (error || !msg) return json({ error: "We couldn't send your message." }, 500);
      await admin.from("merchant_jobs").update({ merchant_unread_count: job.merchant_unread_count + 1 }).eq("id", job.id);
      const { data: merchant } = await admin.from("merchants")
        .select("contact_email, inquiry_notify, inquiry_notify_email").eq("id", job.merchant_id).maybeSingle();
      const to = merchant?.inquiry_notify_email || merchant?.contact_email;
      if (merchant?.inquiry_notify && to) {
        await sendManagedEmail({
          to, displayName: "Loumilab Sites", label: "sites-inquiry-owner", subject: `New message about: ${job.title}`,
          idempotencyKey: `inquiry-msg-${msg.id}`,
          html: shell("Loumilab Sites", `${job.customer_name} sent a message`,
            `<p style="margin:0;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(input.body)}</p>${button(`${SITE}/sites/dashboard?tab=inquiries`, "Open Inquiries & Requests")}`,
            "You can turn these emails off in your dashboard."),
        });
      }
      return json({ ok: true });
    }

    // reply: the signed-in owner of the request.
    const user = await requireUser(req);
    if (!user) return json({ error: "Please sign in." }, 401);
    const { data: job } = await admin.from("merchant_jobs")
      .select("id, merchant_id, title, customer_email, public_token, request_status, merchants!inner(owner_id, business_name, contact_email)")
      .eq("id", input.job_id).maybeSingle();
    const owner = job?.merchants as unknown as { owner_id: string; business_name: string; contact_email: string } | undefined;
    if (!job || !owner || owner.owner_id !== user.id) return json({ error: "Request not found." }, 404);
    if (!(await messagingOn(job.merchant_id))) return json({ error: "Messaging is part of the Plus and Pro plans." }, 403);
    if (!job.customer_email) return json({ error: "This request has no email address to reply to." }, 409);
    if (await limited(`site_inquiry_reply:${job.merchant_id}`, 120)) return json({ error: "Too many messages. Please try again later." }, 429);
    const { data: msg, error } = await admin.from("inquiry_messages")
      .insert({ job_id: job.id, merchant_id: job.merchant_id, sender: "merchant", body: input.body }).select("id").single();
    if (error || !msg) return json({ error: "We couldn't send your message." }, 500);
    if (job.request_status === "new") await admin.from("merchant_jobs").update({ request_status: "awaiting_customer" }).eq("id", job.id);
    const sent = await sendManagedEmail({
      to: job.customer_email, replyTo: owner.contact_email || undefined, displayName: owner.business_name, label: "sites-inquiry-customer",
      subject: `${owner.business_name} replied to your request`, idempotencyKey: `inquiry-msg-${msg.id}`,
      html: shell(owner.business_name, `A reply about: ${job.title}`,
        `<p style="margin:0;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(input.body)}</p>${button(`${SITE}/orders/request/${job.public_token}`, "View and reply")}`,
        "You received this because you sent a request to this business."),
    });
    return json({ ok: true, emailed: sent.ok });
  } catch (err) {
    console.error("sites-inquiry error:", err instanceof Error ? err.message : "unknown");
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
