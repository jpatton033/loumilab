import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { BUSINESS_PATHS, ECOSYSTEM, STEP_MODULE, type EcoTool } from "@/data/orders/homepage";
import { useModuleCatalog } from "@/lib/sites/useModules";
import { trackSites } from "@/lib/tracking";
import { cn } from "@/lib/utils";
import dashboardShot from "@/assets/orders/screens/merchant-dashboard-4x3.jpg";
import avaraShot from "@/assets/sites-previews/avara-site.webp.asset.json";
import { MODULE_PRICES } from "../../../../supabase/functions/_shared/sitesPlans";

type Avail = ReturnType<typeof useModuleCatalog>["data"];
const statusOf = (t: EcoTool, avail: Avail) => t.service ? "Service" : t.module && avail?.[t.module] === "available" ? "Available" : "Coming soon";
/** What an available tool costs, from the shared price list: free on every plan, or an optional monthly add-on. */
const costOf = (t: EcoTool, avail: Avail) => {
  const st = statusOf(t, avail);
  if (st !== "Available") return st === "Service" ? "Separate service" : st;
  const cents = MODULE_PRICES.find((m) => m.key === t.module)?.monthlyPriceCents ?? 0;
  return cents > 0 ? `Add-on · ${t.module === "security" ? "from " : ""}$${cents / 100}/mo` : "Free";
};
const SCREENS: Partial<Record<string, { src: string; alt: string; fit: string }>> = {
  Commerce: { src: avaraShot.url, alt: "Avara, a sample fashion store made with Loumilab Sites", fit: "h-auto" },
  "Food & Ordering": { src: dashboardShot, alt: "The Loumilab Sites dashboard showing orders", fit: "aspect-[4/3] object-cover" },
};

/** Website at the centre; pick a tool to see what it does. Availability comes only from the live module catalog. Nothing here is purchasable. */
export default function ModuleEcosystem() {
  const { data: avail } = useModuleCatalog();
  const [sel, setSel] = useState(0);
  const t = ECOSYSTEM[sel];
  const status = statusOf(t, avail);
  const pick = (i: number) => { setSel(i); trackSites("module_explored", { module: ECOSYSTEM[i].module ?? ECOSYSTEM[i].label.toLowerCase().replace(/\W+/g, "_") }); };
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-atmo-ivory/55">Your website, at the centre</p>
        <div role="tablist" aria-label="Business tools" className="mt-4 grid grid-cols-2 border-t border-atmo-ivory/15">
          {ECOSYSTEM.map((m, i) => {
            const st = statusOf(m, avail);
            return (
              <button key={m.label} role="tab" type="button" aria-selected={i === sel} aria-controls="tool-panel" onClick={() => pick(i)}
                className={cn("flex min-h-12 flex-col items-start justify-center border-b border-atmo-ivory/15 py-2.5 pr-3 text-left text-sm transition-colors",
                  i === sel ? "text-atmo-ivory" : st === "Coming soon" ? "text-atmo-ivory/45 hover:text-atmo-ivory/75" : "text-atmo-ivory/75 hover:text-atmo-ivory")}>
                <span className={cn("font-medium", i === sel && "underline underline-offset-4")}>{m.label}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-80">{costOf(m, avail)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div id="tool-panel" role="tabpanel" aria-live="polite" className="rounded-3xl border border-atmo-ivory/12 bg-atmo-charcoal/50 p-7 lg:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-hero text-3xl font-semibold text-atmo-ivory">{t.label}</h3>
          <span className={cn("rounded-full border px-3 py-1 text-[11px] uppercase tracking-wider", status === "Available" ? "border-atmo-ivory text-atmo-ivory" : "border-atmo-ivory/30 text-atmo-ivory/65")}>{costOf(t, avail)}</span>
        </div>
        <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
          <div><dt className="text-atmo-ivory/55">What it does</dt><dd className="mt-1 text-atmo-ivory/90">{t.does}</dd></div>
          <div><dt className="text-atmo-ivory/55">How it helps</dt><dd className="mt-1 text-atmo-ivory/90">{t.helps}</dd></div>
          <div><dt className="text-atmo-ivory/55">Works with</dt><dd className="mt-1 text-atmo-ivory/90">{t.connects.join(" · ")}</dd></div>
          <div><dt className="text-atmo-ivory/55">For example</dt><dd className="mt-1 text-atmo-ivory/90">{t.example}</dd></div>
        </dl>
        {SCREENS[t.label] && status === "Available" && (
          <img src={SCREENS[t.label].src} alt={SCREENS[t.label].alt} loading="lazy" decoding="async" className={`mt-7 w-full rounded-xl border border-atmo-ivory/12 ${SCREENS[t.label].fit}`} />
        )}
        {t.service && <Link to={t.service} className="mt-7 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-atmo-ivory hover:underline">About {t.label} <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
        {t.module === "crm" && status === "Available" && <p className="mt-6 text-xs text-atmo-ivory/60">A basic customer list is free on every plan. The CRM add-on adds pipelines and segments.</p>}
        {status === "Coming soon" && <p className="mt-7 text-xs text-atmo-ivory/55">In development. Not available to turn on or buy yet.</p>}
      </div>
    </div>
  );
}

/** Example businesses building different combinations on one foundation. */
export function BusinessPaths() {
  const { data: avail } = useModuleCatalog();
  const [id, setId] = useState(BUSINESS_PATHS[0].id);
  const p = BUSINESS_PATHS.find((b) => b.id === id)!;
  const stepStatus = (s: string) => {
    const m = STEP_MODULE[s];
    if (m === "included") return "Available";
    if (!m || m === "soon") return "Coming soon";
    return avail?.[m] === "available" ? "Available" : "Coming soon";
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show an example business">
        {BUSINESS_PATHS.map((b) => (
          <button key={b.id} type="button" aria-pressed={id === b.id} onClick={() => { setId(b.id); trackSites("module_explored", { business: b.id }); }}
            className={cn("min-h-11 rounded-full border px-4 text-sm font-medium transition-colors",
              id === b.id ? "border-atmo-ivory bg-atmo-ivory text-atmo-obsidian" : "border-atmo-ivory/25 text-atmo-ivory/80 hover:border-atmo-ivory/60")}>{b.name}</button>
        ))}
      </div>
      <div aria-live="polite" className="mt-10">
        <p className="font-hero text-2xl font-semibold text-atmo-ivory">{p.start}</p>
        <ol className="mt-6 grid gap-px overflow-hidden rounded-xl border border-atmo-ivory/12 bg-atmo-ivory/12 sm:grid-cols-2 lg:grid-cols-5">
          {p.steps.map((s, i) => {
            const st = stepStatus(s);
            return (
              <li key={s} className="bg-atmo-obsidian p-5">
                <p className="text-xs text-atmo-ivory/50">Then {String(i + 1).padStart(2, "0")}</p>
                <p className={cn("mt-2 font-medium", st === "Available" ? "text-atmo-ivory" : "text-atmo-ivory/55")}>{s}</p>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-atmo-ivory/55">{st}</p>
              </li>
            );
          })}
        </ol>
        <p className="mt-6 max-w-3xl text-atmo-ivory/75">{p.flow}</p>
      </div>
    </div>
  );
}
