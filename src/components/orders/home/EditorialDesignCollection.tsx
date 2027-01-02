import { Link, useNavigate } from "react-router-dom";
import { EDITORIAL_DESIGN_KEYS, findGalleryDesign } from "@/data/orders/designs";
import { startWithDesign } from "./DesignGallery";

/** One collection for Sites and Themes; screenshots always show implemented designs. */
export default function EditorialDesignCollection({ from }: { from: string }) {
  const navigate = useNavigate();
  return <div className="mt-8 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
    {EDITORIAL_DESIGN_KEYS.map(key => {
      const entry = findGalleryDesign(key)!;
      return <article key={key} className="min-w-0">
        <Link to={`/sites/preview/${key}`} aria-label={`Preview ${entry.name} editorial design`} className="flex h-[320px] items-center justify-center">
          <img src={entry.thumb} alt={`${entry.name} sample website`} loading="lazy" className="block h-auto w-auto max-h-full max-w-full rounded-3xl border border-atmo-ivory/20" />
        </Link>
        <h4 className="mt-4 font-hero text-2xl font-semibold text-atmo-ivory">{entry.name}</h4>
        <p className="mt-1 text-sm text-atmo-ivory/65">{entry.kind} · Sample website</p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1"><button type="button" onClick={() => startWithDesign(key, navigate, from)} className="min-h-11 text-sm font-semibold text-atmo-ivory underline underline-offset-4">Use this design</button><Link to={`/sites/preview/${key}`} className="inline-flex min-h-11 items-center text-sm text-atmo-ivory/70 underline underline-offset-4">Preview website</Link></div>
      </article>;
    })}
  </div>;
}
