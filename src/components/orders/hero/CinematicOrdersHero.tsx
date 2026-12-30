import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { ORDERS_HERO_SCENES as SCENES } from "@/data/ordersHero";

/** Cross-fade between scenes; the next clip starts this long before the current one ends. */
const FADE_MS = 900;

export type HeroVideoMode = "auto" | "off" | "pending";
export type HeroFallbackReason = "reduced_motion" | "save_data" | "slow_connection" | "autoplay_blocked" | "error" | "timeout";
export type HeroMediaEvent =
  | { type: "poster_loaded" }
  | { type: "video_started"; ms: number; bytes?: number }
  | { type: "video_failed" }
  | { type: "video_fallback"; reason: HeroFallbackReason };

/** Why the film must stay a still on this device, or null when it may play. Unknown connection speed is not treated as slow. */
export function heroStillReason(): HeroFallbackReason | null {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "reduced_motion";
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (c?.saveData || window.matchMedia("(prefers-reduced-data: reduce)").matches) return "save_data";
  if (c?.effectiveType === "slow-2g" || c?.effectiveType === "2g") return "slow_connection";
  return null;
}

/**
 * Sites hero "Your Business. Beyond Boundaries.". Text (children) renders immediately and never moves.
 * Five ~4s motion clips from src/data/ordersHero.ts play in order as one loop; there are no still slides.
 * The first poster paints at once; the film starts only after the page has rendered, and only the next clip is
 * loaded ahead. Each scene hands over as its own clip nears its end, so a cut never lands mid-buffer.
 * videoMode "off" (or reduced motion, data saver, a slow connection, blocked autoplay, a failed clip) keeps the
 * first poster and requests no video. Pauses off-screen and when the tab is hidden.
 */
export default function CinematicOrdersHero({ children, controlsLabel = "background film", videoMode = "auto", onMedia }: {
  children: ReactNode; controlsLabel?: string; videoMode?: HeroVideoMode; onMedia?: (e: HeroMediaEvent) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [{ i, prev }, setScene] = useState({ i: 0, prev: -1 });
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [hidden, setHidden] = useState(() => document.hidden);
  const [blocked, setBlocked] = useState<HeroFallbackReason | null>(() => heroStillReason());
  const [armed, setArmed] = useState(false); // first poster is on screen and the page is idle
  const [ready, setReady] = useState<Record<number, boolean>>({}); // clips that have shown a frame
  const [tall] = useState(() => window.matchMedia("(max-width: 767px), (max-width: 1023px) and (orientation: portrait)").matches); // phones and upright tablets get the tall crop
  const seen = useRef(new Set<number>([0]));
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const cued = useRef(-1); // scene whose clip was last rewound to its start
  const once = useRef({ poster: false, started: false, fallback: false });
  const emit = useRef(onMedia); emit.current = onMedia;

  const film = videoMode === "auto" && !blocked;
  const running = film && armed && !paused && visible && !hidden;

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    const vis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);

  // A device that keeps the still while assigned to the film is reported once, with the reason.
  useEffect(() => {
    if (videoMode !== "auto" || !blocked || once.current.fallback) return;
    once.current.fallback = true;
    emit.current?.({ type: "video_fallback", reason: blocked });
  }, [videoMode, blocked]);

  // If the first clip has not started a few seconds after it was allowed to, stay on the still.
  useEffect(() => {
    if (!running || once.current.started) return;
    const t = window.setTimeout(() => { if (!once.current.started) setBlocked("timeout"); }, 8000);
    return () => window.clearTimeout(t);
  }, [running]);

  const posterLoaded = () => {
    if (once.current.poster) return;
    once.current.poster = true;
    emit.current?.({ type: "poster_loaded" });
    const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const arm = () => { seen.current.add(1); setArmed(true); };
    if (idle) idle(arm, { timeout: 1200 }); else window.setTimeout(arm, 200);
  };

  const advance = (from: number) => setScene((s) => {
    if (s.i !== from) return s;
    const n = (from + 1) % SCENES.length;
    seen.current.add((n + 1) % SCENES.length);
    return { i: n, prev: from };
  });

  // Play the current clip from its start; the outgoing clip runs out underneath during the cross-fade, then rewinds.
  useEffect(() => {
    if (!film || !armed) return;
    const cur = vids.current[i]; if (!cur) return;
    if (cued.current !== i) { cued.current = i; if (cur.currentTime > 0) cur.currentTime = 0; }
    if (!running) { vids.current.forEach((v) => v?.pause()); return; }
    cur.play()?.catch((e: Error) => { if (e?.name === "NotAllowedError") setBlocked("autoplay_blocked"); });
    const out = prev !== i ? vids.current[prev] : null;
    if (!out) return;
    if (!out.ended && out.currentTime > 0) out.play()?.catch(() => undefined);
    const t = window.setTimeout(() => { out.pause(); out.currentTime = 0; }, FADE_MS + 150);
    return () => window.clearTimeout(t);
  }, [film, armed, running, i, prev]);

  const scene = SCENES[i];
  const fill = "absolute inset-0 h-full w-full object-cover sites-scene-image";

  return (
    <section ref={ref} aria-label="Loumilab Sites" data-page-hero data-hero-media={film ? "film" : "still"} data-hero-scene={scene.id}
      className="sites-cinematic-hero relative isolate -mt-16 flex min-h-[90svh] items-end overflow-hidden bg-atmo-ivory text-atmo-obsidian lg:-mt-20 lg:min-h-[min(960px,100svh)] lg:items-center">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 isolate">
          {SCENES.map((s, k) => {
            const on = film ? k === i : k === 0;
            if (!on && (!film || !seen.current.has(k))) return null;
            return (
              <div key={s.id} className={cn("absolute inset-0 transition-opacity duration-[900ms] ease-out motion-reduce:transition-none", on ? "z-[2] opacity-100" : film && k === prev ? "z-[1] opacity-100" : "opacity-0")}>
                <img src={tall ? s.stillTall : s.still} alt="" decoding={k === 0 ? "sync" : "async"} fetchPriority={k === 0 ? "high" : "low"} className={fill}
                  onLoad={k === 0 ? posterLoaded : undefined} ref={k === 0 ? (el) => { if (el?.complete && el.naturalWidth) posterLoaded(); } : undefined} />
                {film && armed && (
                  <video src={tall ? s.clipTall : s.clip} muted playsInline preload="auto" disablePictureInPicture
                    className={cn(fill, "transition-opacity duration-500 ease-out", ready[k] ? "opacity-100" : "opacity-0")}
                    ref={(v) => { vids.current[k] = v; if (v) v.muted = true; }}
                    onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration && v.currentTime >= v.duration - FADE_MS / 1000) advance(k); }}
                    onEnded={() => advance(k)}
                    onPlaying={() => {
                      setReady((r) => (r[k] ? r : { ...r, [k]: true }));
                      if (once.current.started) return;
                      once.current.started = true;
                      emit.current?.({ type: "video_started", ms: Math.round(performance.now()), bytes: tall ? s.clipTallBytes : s.clipBytes });
                    }}
                    onError={() => { emit.current?.({ type: "video_failed" }); setBlocked("error"); }} />
                )}
              </div>
            );
          })}
        </div>

        <div className="sites-hero-readability absolute inset-0" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/90 via-ink/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink via-ink/35 to-transparent lg:h-28" />
      </div>

      <div className="section-container relative w-full pb-20 pt-[46svh] sm:pt-[52svh] lg:py-36">
        <div className="max-w-xl lg:max-w-[min(580px,48vw)]">{children}</div>
      </div>

      {film && (
        <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}
          aria-label={paused ? `Play ${controlsLabel}` : `Pause ${controlsLabel}`}
          className="absolute bottom-5 right-5 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-atmo-ivory/40 bg-ink/75 text-atmo-ivory transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inverse">
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      )}
    </section>
  );
}
