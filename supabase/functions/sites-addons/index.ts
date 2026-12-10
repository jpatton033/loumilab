import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { admin, requireUser } from "../_shared/auth.ts";
import { resolveReturnBase, stripe, stripeConfigured, stripeLivemode } from "../_shared/stripe.ts";
import { MODULE_PRICES, isPaidModule } from "../_shared/sitesPlans.ts";

/**
 * Paid Sites add-ons: one monthly Stripe subscription per add-on on the platform account.
 * Access is granted only by the webhook (kind=sites_addon), never from here.
 */
const Body = z.object({
  action: z.enum(["checkout", "cancel", "resume"]),
  module: z.string().min(1).max(40),
  returnUrl: z.string().url().max(500).optional(),
});
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!stripeConfigured) return json({ error: "Payments are not configured yet." }, 503);
    const user = await requireUser(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const { action, module, returnUrl } = parsed.data;
    const price = MODULE_PRICES.find((m) => m.key === module);
    if (!price || !isPaidModule(module)) return json({ error: "That add-on isn't billed." }, 400);

    const { data: merchant } = await admin.from("merchants").select("id, business_name, contact_email").eq("owner_id", user.id).maybeSingle();
    if (!merchant) return json({ error: "No business profile yet." }, 404);

    const { data: cat } = await admin.from("sites_module_catalog").select("status").eq("module_key", module).maybeSingle();
    if (cat?.status !== "available") return json({ error: "This add-on is coming soon." }, 400);

    const { data: sub } = await admin.from("merchant_module_subscriptions").select("*").eq("merchant_id", merchant.id).eq("module_key", module).maybeSingle();

    if (action === "cancel" || action === "resume") {
      if (!sub?.stripe_subscription_id) return json({ error: "No paid subscription for this add-on." }, 400);
      await stripe.subscriptions.update(sub.stripe_subscription_id, { cancel_at_period_end: action === "cancel" });
      return json({ ok: true });
    }

    if (sub?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(sub.status)) return json({ error: "This add-on is already paid." }, 409);

    let customerId = sub?.stripe_customer_id ?? null;
    if (!customerId) {
      const { data: other } = await admin.from("merchant_module_subscriptions").select("stripe_customer_id").eq("merchant_id", merchant.id).not("stripe_customer_id", "is", null).limit(1).maybeSingle();
      const { data: plan } = await admin.from("merchant_subscriptions").select("stripe_customer_id").eq("merchant_id", merchant.id).maybeSingle();
      customerId = other?.stripe_customer_id ?? plan?.stripe_customer_id ?? null;
    }
    if (!customerId) {
      const c = await stripe.customers.create({ email: merchant.contact_email, name: merchant.business_name, metadata: { merchant_id: merchant.id, owner_id: user.id } });
      customerId = c.id;
    }
    const origin = new URL(resolveReturnBase(returnUrl, req.headers.get("origin") ?? "")).origin;
    const meta = { kind: "sites_addon", merchant_id: merchant.id, module_key: module };
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: price.monthlyPriceCents!, recurring: { interval: "month" }, product_data: { name: `Loumilab Sites · ${price.name}`, metadata: { module_key: module } } } }],
      subscription_data: { metadata: meta },
      metadata: meta,
      success_url: `${origin}/sites/dashboard/modules?paid=${module}`,
      cancel_url: `${origin}/sites/dashboard/modules?billing=cancelled`,
    });
    await admin.from("merchant_module_subscriptions").upsert(
      { merchant_id: merchant.id, module_key: module, stripe_customer_id: customerId, livemode: stripeLivemode, status: sub?.status ?? "incomplete", grace_until: sub?.grace_until ?? null, updated_at: new Date().toISOString() },
      { onConflict: "merchant_id,module_key" },
    );
    return json({ url: session.url });
  } catch (e) {
    console.error("sites-addons", e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
