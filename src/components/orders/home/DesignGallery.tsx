import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { DESIGN_GALLERY } from "@/data/orders/designs";
import { SHOWCASE, setPendingDesign } from "@/lib/orders/builder/presets";
import { trackCtaClick, trackSites } from "@/lib/tracking";

/** Starts site creation with a sample design kept, exactly as "Start With This Design" does. */
export const startWithDesign = (key: string, navigate: (to: string) => void, from: string) => {
  const site = SHOWCASE.find((s) => s.key === key);
  const entry = DESIGN_GALLERY.find((d) => d.key === key);
  if (site) setPendingDesign(site.design());
  trackSites("design_selected", { design: key, from });
  trackCtaClick(`design-${key}`, "use-this-design");
  navigate(`/sites/get-started${entry ? `?type=${entry.type}` : ""}`);
};

/** The first thing under the hero: real sample websites across industries, each previewable without an account. */
export default function DesignGallery() {
  const navigate = useNavigate();
  return (
    <ul className="-mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 lg:grid-cols-5 lg:gap-5">
      {DESIGN_GALLERY.map((d, i) => (
        <li key={d.key} className="flex w-[74vw] max-w-[320px] shrink-0 snap-start flex-col md:w-auto md:max-w-none">
          <Link to={`/sites/preview/${d.key}`} onClick={() => trackSites("design_previewed", { design: d.key, from: "gallery-image" })}
            aria-label={`Preview ${d.name}, a sample ${d.kind.toLowerCase()}`} className="block overflow-hidden rounded-2xl border border-atmo-ivory/12 bg-atmo-ivory/5">
            <img src={d.thumb} alt="" width={720} height={540} loading={i < 2 ? "eager" : "lazy"} decoding="async" className="block aspect-[4/3] w-full object-cover object-top" />
          </Link>
          <p className="mt-3 font-hero text-lg font-semibold text-atmo-ivory">{d.kind}</p>
          <p className="mt-0.5 text-sm text-atmo-ivory/65">{d.forWho}</p>
          <p className="mt-0.5 text-xs text-atmo-ivory/45">Sample site: {d.name}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" data-primary-cta onClick={() => startWithDesign(d.key, navigate, "gallery")}
              className="inline-flex min-h-11 items-center rounded-full bg-atmo-ivory px-4 text-sm font-semibold text-atmo-obsidian hover:bg-atmo-ivory/90">Use this design</button>
            <Link to={`/sites/preview/${d.key}`} onClick={() => trackSites("design_previewed", { design: d.key, from: "gallery" })}
              className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-atmo-ivory/85 underline-offset-4 hover:text-atmo-ivory hover:underline">Preview website <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
