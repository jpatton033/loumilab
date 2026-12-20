import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import FeatureRequest from "@/components/sites/FeatureRequest";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useMyMerchant } from "@/lib/orders/commerce";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ADDON_SCREENS, SITES_MODULES, MODULE_PRICES, isPaidModule, canToggle, findModule, type SitesModuleKey } from "@/lib/sites/modules";
import { addonAction, useAddonSubscriptions, useMerchantModules, useModuleCatalog, useModuleHistory, useSetModule } from "@/lib/sites/useModules";
import { SEPARATELY_PRICED } from "../../../supabase/functions/_shared/sitesPlans";

const PAID = ["active", "trialing", "past_due"];
const priceLabel = (k: string) => { const c = MODULE_PRICES.find((m) => m.key === k)?.monthlyPriceCents ?? 0; return c === 0 ? "Free" : `${k === "security" ? "From " : ""}$${c / 100}/mo`; };
const day = (d: string) => new Date(d).toLocaleDateString(undefined, { month: "long", day: "numeric" });
const PRO_INCLUDED = ["advanced_commerce", "advanced_analytics"];

import StartPaymentsDialog from "@/components/orders/StartPaymentsDialog";
import { usePayoutStatus } from "@/lib/orders/connect";
import { paymentsEligible } from "@/lib/orders/paymentsMode";
const ACTION: Record<string, string> = { enabled: "Turned on", disabled: "Turned off", admin_enabled: "Turned on by Loumilab", admin_disabled: "Paused by Loumilab" };

const Modules = () => {
  const { data: merchant } = useMyMerchant();
  const { data: avail = {} } = useModuleCatalog();
  const { data: mods } = useMerchantModules(merchant?.id);
  const { data: history = [] } = useModuleHistory(merchant?.id);
  const setModule = useSetModule(merchant?.id);
  const state = mods?.state ?? {};
  const { data: subs = {} } = useAddonSubscriptions(merchant?.id);
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [startPayments, setStartPayments] = useState(false);
  const { data: payouts } = usePayoutStatus();
  const stripeReady = paymentsEligible(payouts?.account?.payout_status);
  const isPro = ["pro", "business", "custom"].includes((merchant as { plan_slug?: string } | undefined)?.plan_slug ?? "");
  const paidFor = (k: string) => !isPaidModule(k) || (isPro && PRO_INCLUDED.includes(k)) || PAID.includes(subs[k]?.status ?? "") || (subs[k]?.status === "grace" && !!subs[k]?.grace_until && new Date(subs[k]!.grace_until!) > new Date());
  const grace = Object.values(subs).filter((x) => x.status === "grace" && x.grace_until && new Date(x.grace_until) > new Date());

  const bill = async (action: "checkout" | "cancel" | "resume", key: string) => {
    setBusy(key);
    try {
      const r = await addonAction(action, key);
      if (r.url) { window.location.href = r.url; return; }
      toast.success(action === "cancel" ? "Cancelled. It stays on until the end of this billing period." : "Your add-on will keep renewing.");
      qc.invalidateQueries({ queryKey: ["addon-subscriptions", merchant?.id] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Billing is unavailable"); }
    finally { setBusy(null); }
  };

  const toggle = async (key: SitesModuleKey, enabled: boolean) => {
    const why = canToggle(key, enabled, state, avail);
    if (why) { toast.error(why); return; }
    if (enabled && !paidFor(key)) { await bill("checkout", key); return; }
    try {
      await setModule.mutateAsync({ key, enabled });
      // The add-on still turns on so items can be prepared; payments wait for Stripe.
      if (enabled && findModule(key).sells && !stripeReady) setStartPayments(true);
      toast.success(`${findModule(key).name} ${enabled ? "is on" : "is off"}`, { description: enabled ? "Its tools are now in your dashboard." : "Its data is kept. Turn it back on anytime." });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't change that module"); }
  };

  return (
    <main className="min-h-screen bg-background">
      <SEOHead title="Modules — Loumilab Sites" description="Turn Loumilab Sites modules on and off." path="/sites/dashboard/modules" noindex />
      <div className="section-container max-w-4xl py-12">
        <Link to="/sites/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={14} /> Dashboard</Link>
        <h1 className="mt-6 font-hero text-4xl font-semibold tracking-tight">Modules.</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Start with what you need. Add what you need next. Your website, Site Studio, themes, media, settings and basic customer list are always included. Paid add-ons are billed monthly; cancel anytime and your data is kept.</p>
        {grace.length > 0 && (
          <div role="status" className="mt-6 rounded-3xl border border-border bg-card p-5 text-sm">
            <p className="font-semibold">Some tools you use are now paid add-ons.</p>
            <p className="mt-1 text-muted-foreground">{grace.map((g) => `${findModule(g.module_key as SitesModuleKey)?.name ?? g.module_key} stays on until ${day(g.grace_until!)}`).join(". ")}. Add it below to keep using it. If you don't, it turns off and all your data is kept.</p>
          </div>
        )}

        <ul className="mt-10 space-y-3">
          {SITES_MODULES.map((m) => {
            const soon = avail[m.key] !== "available";
            const on = !!state[m.key];
            const locked = !!mods?.locked[m.key];
            return (
              <li key={m.key} className="flex items-start justify-between gap-6 rounded-3xl border border-border bg-card p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-hero text-lg font-semibold">{m.name}</h2>
                    {soon && <Badge variant="secondary">Coming soon</Badge>}
                    {locked && <Badge variant="destructive">Paused by Loumilab</Badge>}
                    {m.sells && !soon && <Badge variant="outline">Takes payments</Badge>}
                    <Badge variant="outline">{isPro && PRO_INCLUDED.includes(m.key) ? "Included in Pro" : priceLabel(m.key)}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{m.summary}</p>
                  {m.dependsOn.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Uses {m.dependsOn.map((d) => findModule(d).name).join(", ")}.</p>}
                  {m.sells && on && !stripeReady && <p className="mt-2 text-xs text-muted-foreground">Visitors see your items with a contact button until Stripe is connected. <button type="button" className="underline" onClick={() => setStartPayments(true)}>Connect Stripe</button></p>}
                  {(() => { const sub = subs[m.key]; if (!sub || !PAID.includes(sub.status)) return null; return (
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {sub.cancel_at_period_end ? `Cancelled — ends ${sub.current_period_end ? day(sub.current_period_end) : "soon"}.` : `Paid${sub.current_period_end ? ` · renews ${day(sub.current_period_end)}` : ""}.`}
                      <Button variant="link" size="sm" className="h-auto p-0 text-xs" disabled={busy === m.key} onClick={() => bill(sub.cancel_at_period_end ? "resume" : "cancel", m.key)}>{sub.cancel_at_period_end ? "Keep it" : "Cancel add-on"}</Button>
                    </p>); })()}
                  {on && ADDON_SCREENS.includes(m.key) && <Button asChild size="sm" variant="outline" className="mt-3"><Link to={`/sites/dashboard/addons/${m.key}`}>Open {m.name}</Link></Button>}
                  {!soon && !on && isPaidModule(m.key) && !paidFor(m.key) && <p className="mt-2 text-xs text-muted-foreground">Turning it on opens secure checkout.</p>}
                </div>
                <Switch aria-label={`${m.name} ${on ? "on" : "off"}`} checked={on} disabled={!mods || soon || locked || setModule.isPending || busy === m.key} onCheckedChange={(v) => toggle(m.key, v)} />
              </li>
            );
          })}
        </ul>

        <ul className="mt-3 space-y-3">
          {SEPARATELY_PRICED.map((x) => (
            <li key={x.name} className="flex items-center justify-between gap-6 rounded-3xl border border-border bg-card p-6">
              <div><h2 className="font-hero text-lg font-semibold">{x.name}</h2><p className="mt-1 text-sm text-muted-foreground">{x.note}</p></div>
              <Button asChild variant="outline" size="sm"><Link to={x.href}>Learn more</Link></Button>
            </li>
          ))}
        </ul>

        <StartPaymentsDialog open={startPayments} onOpenChange={setStartPayments} returnPath="/sites/dashboard/modules" />

        <FeatureRequest />

        <section className="mt-14">
          <h2 className="font-hero text-xl font-semibold">History.</h2>
          {history.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No changes yet.</p> : (
            <ul className="mt-4 divide-y divide-border rounded-3xl border border-border">
              {history.map((h, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
                  <span>{ACTION[h.action] ?? h.action} · {SITES_MODULES.find((m) => m.key === h.module_key)?.name ?? h.module_key}{h.reason ? ` — ${h.reason}` : ""}</span>
                  <span className="text-muted-foreground">{new Date(h.created_at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

export default Modules;
