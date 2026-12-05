import { useState } from "react";
import { Link } from "react-router-dom";
import { BUSINESS_PATHS, ECOSYSTEM } from "@/data/orders/homepage";
import { useModuleCatalog } from "@/lib/sites/useModules";
import { trackSites } from "@/lib/tracking";
import { cn } from "@/lib/utils";

/** Website at the centre, tools around it. Availability comes only from the live module catalog. */
export default function ModuleEcosystem() {
  const { data: avail } = useModuleCatalog();
  const [path, setPath] = useState<string | null>(null);
  const steps = BUSINESS_PATHS.find((p) => p.id === path)?.steps ?? [];
  const isLive = (m?: string) => !!m && avail?.[m as keyof typeof avail] === "available";
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show an example business">
        {BUSINESS_PATHS.map((p) => (
          <button key={p.id} type="button" aria-pressed={path === p.id}
            onClick={() => { setPath(path === p.id ? null : p.id); trackSites("module_explored", { business: p.id }); }}
            className={cn("min-h-11 rounded-full border px-4 text-sm font-medium transition-colors",
              path === p.id ? "border-atmo-ivory bg-atmo-ivory text-atmo-obsidian" : "border-atmo-ivory/25 text-atmo-ivory/80 hover:border-atmo-ivory/60")}>
            {p.name}
          </button>
        ))}
      </div>
      {steps.length > 0 && (
        <p className="mt-5 text-sm text-atmo-ivory/75" aria-live="polite">{steps.join("  →  ")}</p>
      )}
      <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr]">
        <ul className="grid gap-3 sm:grid-cols-2 lg:order-1 lg:grid-cols-1">{ECOSYSTEM.slice(0, 6).map((t) => <Tool key={t.label} t={t} live={isLive(t.module)} lit={steps.includes(t.label)} />)}</ul>
        <div className="order-first mx-auto flex h-44 w-44 flex-col items-center justify-center rounded-full border border-atmo-ivory/30 text-center lg:order-2 lg:h-56 lg:w-56">
          <p className="font-hero text-2xl font-semibold text-atmo-ivory">Your website</p>
          <p className="mt-1 text-xs text-atmo-ivory/60">at the centre</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:order-3 lg:grid-cols-1">{ECOSYSTEM.slice(6).map((t) => <Tool key={t.label} t={t} live={isLive(t.module)} lit={steps.includes(t.label)} />)}</ul>
      </div>
      <p className="mt-6 text-xs text-atmo-ivory/55">Example paths show how tools connect. Tools marked “Coming soon” aren’t available yet; Business Email and Domains are separate services.</p>
    </div>
  );
}

const Tool = ({ t, live, lit }: { t: (typeof ECOSYSTEM)[number]; live: boolean; lit: boolean }) => {
  const body = (
    <span className={cn("flex min-h-12 items-center justify-between gap-3 border-b py-3 text-sm transition-colors",
      lit ? "border-atmo-ivory text-atmo-ivory" : "border-atmo-ivory/15", !lit && (live || t.service) ? "text-atmo-ivory/85" : "", !lit && !live && !t.service ? "text-atmo-ivory/45" : "")}>
      <span className="font-medium">{t.label}</span>
      <span className="text-[11px] uppercase tracking-wider">{t.service ? "Service" : live ? "Available" : "Coming soon"}</span>
    </span>
  );
  return <li>{t.service ? <Link to={t.service} className="block hover:text-atmo-ivory">{body}</Link> : body}</li>;
};
