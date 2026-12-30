import { admin as rawAdmin } from "../_shared/auth.ts";
import { checkedPaymentQueries } from "../_shared/paymentQueries.ts";
const admin = checkedPaymentQueries(rawAdmin);
import { stripeLivemode } from "../_shared/stripe.ts";

type Obj = Record<string, unknown>;

/** Add-on subscriptions (metadata.kind = sites_addon). Returns true when handled. */
export async function handleSitesAddon(sub: Obj, type: string): Promise<boolean> {
  const meta = (sub.metadata ?? {}) as Record<string, string>;
  if (meta.kind !== "sites_addon" || !meta.merchant_id || !meta.module_key) return false;
  const status = type === "customer.subscription.deleted" ? "canceled" : String(sub.status ?? "incomplete");
  const allowed = ["incomplete", "active", "trialing", "past_due", "canceled"];
  const st = allowed.includes(status) ? status : status === "unpaid" || status === "incomplete_expired" ? "canceled" : "incomplete";
  const end = typeof sub.current_period_end === "number" ? new Date(sub.current_period_end * 1000).toISOString() : null;
  await admin.from("merchant_module_subscriptions").upsert({
    merchant_id: meta.merchant_id, module_key: meta.module_key, status: st,
    stripe_subscription_id: String(sub.id), stripe_customer_id: String(sub.customer ?? ""),
    current_period_end: end, cancel_at_period_end: sub.cancel_at_period_end === true,
    grace_until: null, livemode: stripeLivemode, updated_at: new Date().toISOString(),
  }, { onConflict: "merchant_id,module_key" });

  const paid = ["active", "trialing", "past_due"].includes(st);
  const { data: cur } = await admin.from("merchant_modules").select("enabled").eq("merchant_id", meta.merchant_id).eq("module_key", meta.module_key).maybeSingle();
  if (paid && !cur?.enabled && type === "customer.subscription.created") {
    await admin.from("merchant_modules").upsert({ merchant_id: meta.merchant_id, module_key: meta.module_key, enabled: true, updated_at: new Date().toISOString() }, { onConflict: "merchant_id,module_key" });
    await admin.from("sites_module_events").insert({ merchant_id: meta.merchant_id, module_key: meta.module_key, action: "enabled", reason: "Add-on paid" });
  }
  if (!paid && cur?.enabled) {
    await admin.from("merchant_modules").update({ enabled: false, updated_at: new Date().toISOString() }).eq("merchant_id", meta.merchant_id).eq("module_key", meta.module_key);
    await admin.from("sites_module_events").insert({ merchant_id: meta.merchant_id, module_key: meta.module_key, action: "admin_disabled", reason: "Add-on subscription ended" });
  }
  return true;
}
