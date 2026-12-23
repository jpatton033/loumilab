import veridian from "@/assets/sites-previews/veridian-thumb.webp.asset.json";
import elara from "@/assets/sites-previews/elara-hayes-thumb.webp.asset.json";
import hearth from "@/assets/sites-previews/hearth-grain-thumb.webp.asset.json";
import northline from "@/assets/sites-previews/northline-studio-thumb.webp.asset.json";
import { trackCtaClick } from "@/lib/tracking";

const SAMPLES = [
  { src: veridian.url, name: "Veridian", kind: "Online store" },
  { src: elara.url, name: "Elara Hayes", kind: "Creative website" },
  { src: hearth.url, name: "Hearth & Grain", kind: "Food & ordering" },
  { src: northline.url, name: "Northline Studio", kind: "Business website" },
];

/** Phones only: small previews of the sample sites directly under the hero, so a real example is one glance away. */
export default function SampleSitesStrip() {
  return (
    <section aria-label="Sample websites made with Loumilab Sites" className="bg-atmo-obsidian pb-3 pt-5 text-atmo-ivory md:hidden">
      <p className="section-container text-xs font-semibold uppercase tracking-[0.16em] text-atmo-ivory/60">Made with Loumilab Sites</p>
      <ul className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-3 [scrollbar-width:none]">
        {SAMPLES.map((s) => (
          <li key={s.name} className="w-[62vw] max-w-[280px] shrink-0 snap-start">
            <a href="#designs" onClick={() => trackCtaClick("hero-secondary", "sample-strip")} className="block overflow-hidden rounded-2xl border border-atmo-ivory/10 bg-atmo-ivory/5">
              <img src={s.src} alt={`${s.name}, a sample ${s.kind.toLowerCase()} made with Loumilab Sites`} width={720} height={540} loading="lazy" decoding="async" className="block aspect-[4/3] w-full object-cover object-top" />
              <span className="flex items-baseline justify-between gap-2 px-3 py-2 text-xs"><span className="font-semibold">{s.name}</span><span className="text-atmo-ivory/60">{s.kind}</span></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
