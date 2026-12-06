import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import FeatureRequest from "@/components/sites/FeatureRequest";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useMyMerchant } from "@/lib/orders/commerce";
import { SITES_MODULES, canToggle, findModule, type SitesModuleKey } from "@/lib/sites/modules";
import { useMerchantModules, useModuleCatalog, useModuleHistory, useSetModule } from "@/lib/sites/useModules";

const ACTION: Record<string, string> = { enabled: "Turned on", disabled: "Turned off", admin_enabled: "Turned on by Loumilab", admin_disabled: "Paused by Loumilab" };

const Modules = () => {
  const { data: merchant } = useMyMerchant();
  const { data: avail = {} } = useModuleCatalog();
  const { data: mods } = useMerchantModules(merchant?.id);
  const { data: history = [] } = useModuleHistory(merchant?.id);
  const setModule = useSetModule(merchant?.id);
  const state = mods?.state ?? {};

  const toggle = async (key: SitesModuleKey, enabled: boolean) => {
    const why = canToggle(key, enabled, state, avail);
    if (why) { toast.error(why); return; }
    try {
      await setModule.mutateAsync({ key, enabled });
      toast.success(`${findModule(key).name} ${enabled ? "is on" : "is off"}`, { description: enabled ? "Its tools are now in your dashboard." : "Its data is kept. Turn it back on anytime." });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't change that module"); }
  };

  return (
    <main className="min-h-screen bg-background">
      <SEOHead title="Modules — Loumilab Sites" description="Turn Loumilab Sites modules on and off." path="/sites/dashboard/modules" noindex />
      <div className="section-container max-w-4xl py-12">
        <Link to="/sites/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={14} /> Dashboard</Link>
        <h1 className="mt-6 font-hero text-4xl font-semibold tracking-tight">Modules.</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Start with what you need. Add what you need next. Your website, Site Studio, themes, media and settings are always included.</p>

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
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{m.summary}</p>
                  {m.dependsOn.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Uses {m.dependsOn.map((d) => findModule(d).name).join(", ")}.</p>}
                  {m.sells && on && <p className="mt-2 text-xs text-muted-foreground">Connect payouts before accepting orders.</p>}
                </div>
                <Switch aria-label={`${m.name} ${on ? "on" : "off"}`} checked={on} disabled={!mods || soon || locked || setModule.isPending} onCheckedChange={(v) => toggle(m.key, v)} />
              </li>
            );
          })}
        </ul>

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
