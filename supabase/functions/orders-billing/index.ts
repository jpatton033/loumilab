import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { admin, requireUser } from "../_shared/auth.ts";
import { resolveReturnBase, stripe, stripeConfigured, stripeLivemode } from "../_shared/stripe.ts";
import { ensurePrice, PLAN_STRIPE_COLUMNS, type PlanRow } from "../_shared/plan-prices.ts";
import { TRIAL_DB_SLUG, trialEligibility, trialEmailSchedule, trialEndsAt } from "../_shared/sitesTrials.ts";
import { cancelTemplateEmail, sendTemplateEmail } from "../_shared/transactional-email-templates/send-email.ts";

const PLAN_NAME: Record<string, string> = { starter: "Plus", business: "Pro" };
const PAID = ["active", "trialing", "past_due"];

/**
 * Merchant plan subscriptions (Loumilab's own billing, on the platform account).
 *
 * Stripe products and prices are provisioned on demand from `orders_plans` so
 * Super Admins can keep editing pricing in the dashboard.
 */

const BodySchema = z.object({
  action: z.enum(["status", "subscribe", "portal", "start_trial", "cancel_trial"]),
  trial_plan: z.enum(["plus", "pro"]).optional(),
  plan_slug: z.string().min(1).max(60).optional(),
  interval: z.enum(["month", "year"]).default("month"),
  returnUrl: z.string().url().max(500).optional(),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!stripeConfigured) return json({ error: "Payments are not configured yet." }, 503);

    const user = await requireUser(req);
    if (!user) return json({ error: "Unauthorized" }, 401);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const { action, plan_slug, interval, returnUrl, trial_plan } = parsed.data;

    const { data: merchant } = await admin
      .from("merchants")
      .select("id, business_name, contact_email, plan_slug")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!merchant) return json({ error: "No merchant profile yet." }, 404);

    const { data: sub } = await admin
      .from("merchant_subscriptions")
      .select("*")
      .eq("merchant_id", merchant.id)
      .maybeSingle();

    const { data: trial } = await admin
      .from("sites_trials")
      .select("id, plan_slug, started_at, ends_at, status")
      .eq("merchant_id", merchant.id)
      .maybeSingle();
    const activeTrial = trial && trial.status === "active" && new Date(trial.ends_at) > new Date() ? trial : null;

    if (action === "status") return json({ merchant, subscription: sub ?? null, trial: trial ?? null });

    if (action === "start_trial") {
      if (!trial_plan) return json({ error: "Choose Plus or Pro." }, 400);
      if (!user.email_confirmed_at) return json({ error: "Please confirm your email address before starting a trial." }, 403);
      // The limiter answers true once the caller is over the limit (it used to be read the other way round, which refused every first attempt).
      const { data: limited } = await admin.rpc("check_and_increment_rate_limit", {
        _key: `sites-trial:${user.id}`, _max_count: 5, _window_seconds: 3600,
      });
      if (limited === true) return json({ error: "Too many attempts. Please try again later." }, 429);
      const { data: ownerTrial } = await admin.from("sites_trials").select("id").eq("owner_id", user.id).maybeSingle();
      const verdict = trialEligibility({
        businessHasTrial: !!trial,
        accountHasTrial: !!ownerTrial,
        hasPaidSubscription: !!sub && PAID.includes(sub.status),
      });
      if (!verdict.ok) {
        return json({ error: verdict.reason === "paid_plan"
          ? "You already have a paid plan."
          : "Your business has already used its free trial." }, 409);
      }
      const dbSlug = TRIAL_DB_SLUG[trial_plan];
      const start = new Date();
      const ends = trialEndsAt(start);
      const { data: created, error: insErr } = await admin.from("sites_trials").insert({
        merchant_id: merchant.id, owner_id: user.id, plan_slug: dbSlug,
        started_at: start.toISOString(), ends_at: ends.toISOString(),
      }).select("id").single();
      if (insErr) return json({ error: "Your business has already used its free trial." }, 409);
      await admin.from("merchants").update({ plan_slug: dbSlug }).eq("id", merchant.id);

      // Trial notices go only to the verified sign-in address, never a free-text contact email.
      const email = user.email;
      if (email) {
        const endsOn = ends.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });
        for (const e of trialEmailSchedule(start, ends)) {
          try {
            await sendTemplateEmail(e.template, email, {
              templateData: { planName: PLAN_NAME[dbSlug], endsOn },
              idempotencyKey: `${e.template}-${created.id}`,
              ...(e.sendAt.getTime() > Date.now() + 60_000 ? { sendAt: e.sendAt } : {}),
            });
          } catch (err) {
            console.error("trial email not scheduled", e.template, err);
          }
        }
      }
      return json({ ok: true, ends_at: ends.toISOString() });
    }

    if (action === "cancel_trial") {
      if (!activeTrial) return json({ error: "There is no active trial." }, 400);
      await admin.from("sites_trials").update({ status: "cancelled", ended_at: new Date().toISOString() }).eq("id", activeTrial.id);
      if (!(sub && PAID.includes(sub.status))) {
        await admin.from("merchants").update({ plan_slug: "launch" }).eq("id", merchant.id);
      }
      for (const t of ["sites-trial-discover", "sites-trial-ending", "sites-trial-ended"]) {
        await cancelTemplateEmail(`${t}-${activeTrial.id}`).catch((err) => console.error("cancel email", err));
      }
      return json({ ok: true });
    }

    const base = resolveReturnBase(returnUrl, req.headers.get("origin") ?? "");
    const origin = new URL(base).origin;

    // A Stripe customer on the platform account represents the merchant.
    let customerId = sub?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: merchant.contact_email,
        name: merchant.business_name,
        metadata: { merchant_id: merchant.id, owner_id: user.id },
      });
      customerId = customer.id;
    }

    if (action === "portal") {
      const portal = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${origin}/orders/dashboard`,
      });
      return json({ url: portal.url });
    }

    if (!plan_slug) return json({ error: "A plan is required." }, 400);

    const { data: plan } = await admin
      .from("orders_plans")
      .select(PLAN_STRIPE_COLUMNS)
      .eq("slug", plan_slug)
      .maybeSingle();

    if (!plan || !plan.is_active) return json({ error: "That plan is not available." }, 404);
    if (!plan.requires_subscription) return json({ error: "That plan doesn't need a subscription." }, 400);

    const priceId = await ensurePrice(plan as unknown as PlanRow, interval);

    await admin.from("merchant_subscriptions").upsert(
      {
        merchant_id: merchant.id,
        plan_slug: plan.slug,
        interval,
        status: sub?.status ?? "incomplete",
        platform_fee_bps: plan.platform_fee_bps,
        stripe_customer_id: customerId,
        livemode: stripeLivemode,
      },
      { onConflict: "merchant_id" },
    );

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        metadata: { merchant_id: merchant.id, plan_slug: plan.slug, from_trial: activeTrial ? "1" : "0" },
        // During a free trial billing starts only when the trial ends; the full
        // paid period (12 months for yearly) starts at that first payment.
        ...(activeTrial ? { trial_end: Math.floor(new Date(activeTrial.ends_at).getTime() / 1000) } : {}),
      },
      ...(activeTrial ? { payment_method_collection: "always" as const } : {}),
      metadata: { merchant_id: merchant.id, plan_slug: plan.slug, kind: "merchant_subscription", interval },
      success_url: `${origin}/orders/dashboard?subscribed=${plan.slug}`,
      cancel_url: `${origin}/orders/dashboard?billing=cancelled`,
    });

    return json({ url: session.url });
  } catch (err) {
    console.error("orders-billing error", err);
    const message = err instanceof Error ? err.message : "Unexpected error";
    return json({ error: message }, 500);
  }
});
