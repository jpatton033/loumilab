import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { DESIGN_GALLERY } from "@/data/orders/designs";
import { SHOWCASE, setPendingDesign } from "@/lib/orders/builder/presets";
import { trackCtaClick, trackSites } from "@/lib/tracking";
import { MarketingSiteScreenshot } from "@/components/orders/showcase/MarketingSiteScreenshot";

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
    <ul className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:gap-x-12 lg:gap-y-16">
      <li className="grid gap-6 md:col-span-2 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-14">
        <div><p className="text-xs uppercase tracking-[0.18em] text-atmo-ivory/60">Fashion & retail · Avara</p><h3 className="mt-4 font-hero text-3xl font-semibold leading-tight text-atmo-ivory lg:text-5xl">Make your collection<br />the main event.</h3><p className="mt-5 max-w-md text-base leading-relaxed text-atmo-ivory/70">A considered home for your products, your story and your next chapter. Start with this real sample, then shape it around your brand.</p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2"><button type="button" data-primary-cta onClick={() => startWithDesign("fashion", navigate, "gallery")} className="inline-flex min-h-11 items-center rounded-full bg-atmo-ivory px-5 text-sm font-semibold text-atmo-obsidian hover:bg-atmo-ivory/90">Use this design</button><Link to="/sites/preview/fashion" onClick={() => trackSites("design_previewed", { design: "fashion", from: "gallery" })} className="inline-flex min-h-11 items-center gap-2 text-sm text-atmo-ivory/85 underline underline-offset-4">Preview website <ArrowRight size={16} aria-hidden /></Link></div>
        </div>
        <Link to="/sites/preview/fashion" aria-label="Preview Avara, a sample fashion store" onClick={() => trackSites("design_previewed", { design: "fashion", from: "gallery-image" })} className="block overflow-hidden rounded-3xl border border-atmo-ivory/15"><MarketingSiteScreenshot site="fashion" /></Link>
      </li>
      {DESIGN_GALLERY.filter((d) => d.key !== "fashion").map((d) => (
        <li key={d.key} className="min-w-0 border-t border-atmo-ivory/15 pt-6">
          <Link to={`/sites/preview/${d.key}`} onClick={() => trackSites("design_previewed", { design: d.key, from: "gallery-image" })}
            aria-label={`Preview ${d.name}, a sample ${d.kind.toLowerCase()}`} className="block overflow-hidden rounded-3xl border border-atmo-ivory/12 bg-atmo-ivory/5">
            <img src={d.thumb} alt="" width={720} height={540} loading="lazy" decoding="async" className="block aspect-[4/3] w-full object-cover object-top" />
          </Link>
          <p className="mt-5 font-hero text-2xl font-semibold text-atmo-ivory">{d.kind}</p>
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
