import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { DESIGN_GALLERY } from "@/data/orders/designs";
import { cn } from "@/lib/utils";

export type SampleSlide = Pick<(typeof DESIGN_GALLERY)[number], "key" | "name" | "kind" | "thumb">;

const INTERVAL = 6000;

export function SitesSampleSlideshow({ slides }: { slides: SampleSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = slides.length;
  const go = (d: number) => setI((p) => (p + d + n) % n);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const f = () => setReduced(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  const running = !paused && !hold && !reduced;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setI((p) => (p + 1) % n), INTERVAL);
    return () => window.clearTimeout(t);
  }, [running, i, n]);

  const cur = slides[i];
  const btn = "inline-flex h-11 w-11 items-center justify-center rounded-full border border-atmo-ivory/20 text-atmo-ivory/85 transition-colors hover:bg-atmo-ivory/10 hover:text-atmo-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Sample websites made with Loumilab Sites"
      className="mt-12"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHold(false); }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
    >
      <div
        className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-atmo-ivory/12 bg-atmo-obsidian shadow-2xl"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        {slides.map((s, k) => (
          <Link
            key={s.key}
            to="/sites#create"
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}: ${s.name}`}
            aria-hidden={k !== i}
            tabIndex={k === i ? 0 : -1}
            className={cn("absolute inset-0 block", !reduced && "transition-opacity duration-700 ease-out", k === i ? "opacity-100" : "pointer-events-none opacity-0")}
          >
            <img src={s.thumb} alt={`${s.name}, a sample ${s.kind.toLowerCase()} made with Loumilab Sites`} loading={k === 0 ? "eager" : "lazy"} decoding="async" className="block h-full w-full object-cover object-top" />
          </Link>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div aria-live={running ? "off" : "polite"}>
          <p className="font-semibold text-atmo-ivory">{cur.kind}</p>
          <p className="text-xs text-atmo-ivory-muted">Sample site: {cur.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="mr-2 hidden gap-1 sm:flex">
            {slides.map((s, k) => (
              <button key={s.key} type="button" onClick={() => setI(k)} aria-label={`Show ${s.name}`} aria-current={k === i}
                className="flex h-11 items-center px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className={cn("block h-1.5 rounded-full transition-all", k === i ? "w-6 bg-atmo-ivory" : "w-1.5 bg-atmo-ivory/35")} />
              </button>
            ))}
          </div>
          <button type="button" className={btn} onClick={() => go(-1)} aria-label="Previous sample"><ChevronLeft size={18} aria-hidden /></button>
          <button type="button" className={btn} onClick={() => go(1)} aria-label="Next sample"><ChevronRight size={18} aria-hidden /></button>
          {!reduced && (
            <button type="button" className={btn} onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? "Play slideshow" : "Pause slideshow"}>
              {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
