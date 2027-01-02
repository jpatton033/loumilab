import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { DESIGN_GALLERY } from "@/data/orders/designs";
import { SHOWCASE, setPendingDesign } from "@/lib/orders/builder/presets";
import { trackCtaClick, trackSites } from "@/lib/tracking";
import { SitePreview } from "@/components/orders/showcase/SitePreview";

export const startWithDesign = (key: string, navigate: (to: string) => void, from: string) => {
  const site = SHOWCASE.find((s) => s.key === key);
  const entry = DESIGN_GALLERY.find((d) => d.key === key);
  if (!site || !entry || !setPendingDesign(site.design())) return;
  trackSites("design_selected", { design: key, from });
  trackCtaClick(`design-${key}`, "use-this-design");
  navigate(`/sites/get-started?type=${entry.type}`);
};

export default function DesignGallery() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [near, setNear] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const navigate = useNavigate();
  const entry = DESIGN_GALLERY[i];
  const sample = SHOWCASE.find(s => s.key === entry.key)!;
  const design = sample.design();
  const go = useCallback((delta: number) => setI(v => (v + delta + DESIGN_GALLERY.length) % DESIGN_GALLERY.length), []);
  useEffect(() => {
    const visibility = () => setTabVisible(!document.hidden);
    visibility(); document.addEventListener("visibilitychange", visibility);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches); update(); mq.addEventListener("change", update);
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { threshold: 0.15 });
    if (ref.current) io.observe(ref.current);
    return () => { document.removeEventListener("visibilitychange", visibility); io.disconnect(); mq.removeEventListener("change", update); };
  }, []);
  useEffect(() => {
    if (!near || !tabVisible || paused || interacting || reduced) return;
    const id = window.setTimeout(() => go(1), 6500);
    return () => window.clearTimeout(id);
  }, [i, near, tabVisible, paused, interacting, reduced, go]);
  const manual = (delta: number) => { setPaused(true); go(delta); };
  const preview = `/sites/preview/${entry.key}`;
  const ctl = "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-atmo-ivory/25 text-atmo-ivory hover:bg-atmo-ivory/10";
  return (
    <div ref={ref} role="region" aria-roledescription="carousel" aria-label="Explore website designs"
      onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setInteracting(false); }}>
      <div className="grid gap-8 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-14">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-atmo-ivory/60">Real Sites designs · {entry.name}</p>
          <h3 className="mt-4 font-hero text-3xl font-semibold leading-tight text-atmo-ivory lg:text-5xl">Make your collection<br />the main event.</h3>
          <p className="mt-5 max-w-md text-base leading-relaxed text-atmo-ivory/70">A considered home for your work, your story and your next chapter. Find your starting point, then shape it around your brand.</p>
          <p className="mt-6 font-hero text-2xl text-atmo-ivory" aria-live={paused || reduced ? "polite" : "off"}>{entry.name} · {entry.kind}</p>
          <p className="mt-2 text-sm text-atmo-ivory/65">{entry.forWho}</p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
            <button type="button" data-primary-cta onClick={() => startWithDesign(entry.key, navigate, "gallery")} className="inline-flex min-h-11 items-center rounded-full bg-atmo-ivory px-5 text-sm font-semibold text-atmo-obsidian hover:bg-atmo-ivory/90">Use this design</button>
            <Link to={preview} onClick={() => trackSites("design_previewed", { design: entry.key, from: "gallery" })} className="inline-flex min-h-11 items-center gap-2 text-sm text-atmo-ivory/85 underline underline-offset-4">Preview website <ArrowRight size={16} aria-hidden /></Link>
          </div>
        </div>
        <div className="min-w-0">
          <Link to={preview} aria-label={`Preview ${entry.name}, a sample ${entry.kind.toLowerCase()}`} onClick={() => trackSites("design_previewed", { design: entry.key, from: "gallery-image" })}
            onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
            onTouchEnd={e => { if (!touch.current) return; const dx = e.changedTouches[0].clientX - touch.current.x; const dy = e.changedTouches[0].clientY - touch.current.y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); manual(dx < 0 ? 1 : -1); } touch.current = null; }}
            className="flex h-[430px] items-center justify-center sm:h-[580px] lg:h-[650px]">
            {entry.thumb ? <img key={entry.key} src={entry.thumb} alt={`${entry.name} website preview`} className="block h-auto w-auto max-h-full max-w-full rounded-3xl border border-atmo-ivory/15 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500" /> : <SitePreview key={entry.key} design={design} storeName={sample.storeName} store={sample.store} products={sample.products} viewport="desktop" chrome={false} />}
          </Link>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm text-atmo-ivory/60">{i + 1} / {DESIGN_GALLERY.length} · {entry.name}</p>
            <div className="flex gap-2"><button className={ctl} aria-label="Previous design" onClick={() => manual(-1)}><ChevronLeft size={18} /></button><button className={ctl} aria-label={paused || reduced ? "Play design slideshow" : "Pause design slideshow"} aria-disabled={reduced} disabled={reduced} onClick={() => setPaused(p => !p)}>{paused || reduced ? <Play size={16} /> : <Pause size={16} />}</button><button className={ctl} aria-label="Next design" onClick={() => manual(1)}><ChevronRight size={18} /></button></div>
          </div>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Choose a design">
        {DESIGN_GALLERY.map((d, j) => <button key={d.key} type="button" aria-pressed={i === j} onClick={() => { setPaused(true); setI(j); }} className={`min-h-11 rounded-full border px-4 text-sm ${i === j ? "border-atmo-ivory bg-atmo-ivory text-atmo-obsidian" : "border-atmo-ivory/20 text-atmo-ivory/70 hover:border-atmo-ivory/60"}`}>{d.name}</button>)}
      </div>
    </div>
  );
}
