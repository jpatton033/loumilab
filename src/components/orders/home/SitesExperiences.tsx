import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EXPERIENCES } from "@/data/orders/homepage";
import { SHOWCASE } from "@/lib/orders/builder/presets";
import { SitePreview } from "@/components/orders/showcase/SitePreview";
import { trackSites, trackCtaClick } from "@/lib/tracking";
import { cn } from "@/lib/utils";

/** Four website experiences, each previewed with a real sample design from the shared renderer. */
export default function SitesExperiences() {
  const [active, setActive] = useState(0);
  const exp = EXPERIENCES[active];
  const site = useMemo(() => SHOWCASE.find((s) => s.key === exp.showcase) ?? SHOWCASE[0], [exp.showcase]);
  const design = useMemo(() => site.design(), [site]);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div>
        <div role="tablist" aria-label="Website experiences" className="flex flex-col border-t border-atmo-ivory/15">
          {EXPERIENCES.map((e, i) => (
            <button key={e.type} role="tab" type="button" aria-selected={i === active} aria-controls="experience-panel"
              onClick={() => { setActive(i); trackSites("website_experience_selected", { experience: e.type }); }}
              className={cn("flex min-h-14 items-center justify-between border-b border-atmo-ivory/15 py-4 text-left font-hero text-2xl font-semibold transition-colors lg:text-3xl",
                i === active ? "text-atmo-ivory" : "text-atmo-ivory/45 hover:text-atmo-ivory/80")}>
              {e.name}<ArrowRight className={cn("h-5 w-5 transition-opacity", i === active ? "opacity-100" : "opacity-0")} aria-hidden />
            </button>
          ))}
        </div>
        <div id="experience-panel" role="tabpanel" className="mt-8" aria-live="polite">
          <p className="font-hero text-xl font-semibold text-atmo-ivory">{exp.line}</p>
          <p className="mt-2 text-atmo-ivory/70">{exp.forWho}</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-atmo-ivory/75">
            {exp.shows.map((s) => <li key={s} className="border-l border-atmo-ivory/25 pl-3">{s}</li>)}
          </ul>
          <Button size="lg" asChild className="mt-8 bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/90">
            <Link to={`/sites/get-started?type=${exp.type}`} onClick={() => trackCtaClick(`experience-${exp.type}`, "start-experience")}>Start with {exp.name}</Link>
          </Button>
        </div>
      </div>
      <div className="relative">
        <div className="h-[30rem] overflow-hidden rounded-xl lg:h-[36rem]">
          <SitePreview key={site.key} design={design} storeName={site.storeName} products={site.products} viewport="desktop" className="animate-fade-in" />
        </div>
        <p className="mt-3 text-xs text-atmo-ivory/55">Sample site: {site.storeName}. Every experience is a starting point — add tools as you grow.</p>
      </div>
    </div>
  );
}
