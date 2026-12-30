import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import portrait from "@/assets/sites/editorial/portrait.webp.asset.json";
import hat from "@/assets/sites/editorial/hat.webp.asset.json";
import lilies from "@/assets/sites/editorial/lilies.webp.asset.json";
import atelier from "@/assets/sites/editorial/atelier.webp.asset.json";
import bloom from "@/assets/sites/editorial/bloom.webp.asset.json";
import gather from "@/assets/sites/editorial/gather.webp.asset.json";
import form from "@/assets/sites/editorial/form.webp.asset.json";
import Reveal from "@/components/Reveal";

/** Editorial inspiration is deliberately separate from selectable, rendered Sites samples. */
export default function SitesEditorial() {
  return (
    <section aria-labelledby="editorial-title" className="overflow-hidden bg-atmo-obsidian py-16 text-atmo-ivory lg:py-28">
      <div className="section-container">
        <Reveal className="grid gap-6 md:grid-cols-[3fr_2fr] md:items-end">
          <div><p className="text-xs uppercase tracking-[0.2em] text-atmo-ivory/60">A canvas for your ambition</p>
            <h2 id="editorial-title" className="mt-5 font-hero text-[clamp(2.5rem,5.5vw,5.5rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-atmo-ivory">Not ordinary.<br />Entirely yours.</h2></div>
          <p className="max-w-md text-base leading-relaxed text-atmo-ivory/70 md:pb-2 lg:text-lg">A collection, a practice, a new perspective. Give your business a presence that feels as considered as the work behind it.</p>
        </Reveal>
        <div className="mt-10 grid gap-3 md:grid-cols-12 lg:mt-14 lg:gap-5">
          <figure className="relative overflow-hidden rounded-3xl md:col-span-5">
            <img src={portrait.url} alt="Dramatically lit fashion portrait in sculptural black tailoring" width={1152} height={1440} loading="lazy" className="aspect-[4/5] h-full w-full object-cover" />
          </figure>
          <div className="grid gap-3 md:col-span-7 lg:gap-5">
            <figure className="overflow-hidden rounded-3xl"><img src={hat.url} alt="Fashion portrait with an oxblood hat against deep shadows" width={1600} height={900} loading="lazy" className="aspect-video h-full w-full object-cover" /></figure>
            <div className="grid grid-cols-2 gap-3 lg:gap-5">
              <div className="flex flex-col justify-between rounded-3xl border border-atmo-ivory/15 p-5 lg:p-8"><p className="text-xs uppercase tracking-[0.15em] text-atmo-ivory/60">Design without sameness</p><p className="mt-6 font-hero text-xl font-semibold leading-tight lg:text-3xl">Your work.<br />Your point of view.</p><a href="#designs" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4">Find your starting point <ArrowRight size={16} aria-hidden /></a></div>
              <figure className="overflow-hidden rounded-3xl"><img src={lilies.url} alt="White lilies on richly textured oxblood satin" width={1536} height={1024} loading="lazy" className="h-full min-h-52 w-full object-cover" /></figure>
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-atmo-ivory/55">Editorial photography for inspiration. Explore actual Sites sample websites below.</p>
        <div className="mt-16 border-t border-atmo-ivory/15 pt-8 lg:mt-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><h3 className="font-hero text-2xl font-semibold text-atmo-ivory lg:text-3xl">Different worlds. The same possibility.</h3><p className="max-w-sm text-sm text-atmo-ivory/65">Visual inspiration across industries — concepts, not selectable templates.</p></div>
          <div className="mt-7 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {[{ asset: atelier, name: "Fashion & retail" }, { asset: bloom, name: "Beauty & wellness" }, { asset: form, name: "Architecture & studios" }, { asset: gather, name: "Hospitality & dining" }].map(({ asset, name }) => <figure key={name}>
              <div className="overflow-hidden rounded-2xl border border-atmo-ivory/15"><img src={asset.url} alt={`${name} website inspiration concept`} width={1024} height={1536} loading="lazy" className="aspect-[2/3] w-full object-cover object-top" /></div>
              <figcaption className="mt-3 text-sm text-atmo-ivory/80">{name}<span className="mt-1 block text-xs text-atmo-ivory/50">Editorial concept</span></figcaption>
            </figure>)}
          </div>
          <Link to="/sites/themes" className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4">Explore available Sites designs <ArrowRight size={16} aria-hidden /></Link>
        </div>
      </div>
    </section>
  );
}