import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { ORDERS_HERO_SCENES as SCENES, ORDERS_SCENE_SECONDS as SEC } from "@/data/ordersHero";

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
 * Six ~5s scenes from src/data/ordersHero.ts: editorial photography and retained footage.
 * The first still paints at once; the film starts only after the page has rendered and loads one clip at a time.
 * videoMode "off" (or reduced motion, data saver, a slow connection, blocked autoplay, a failed clip) keeps the
 * still and requests no video. Gentle image drift; pauses off-screen and when the tab is hidden.
 */
export default function CinematicOrdersHero({ children, controlsLabel = "background film", videoMode = "auto", onMedia }: {
  children: ReactNode; controlsLabel?: string; videoMode?: HeroVideoMode; onMedia?: (e: HeroMediaEvent) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [blocked, setBlocked] = useState<HeroFallbackReason | null>(() => heroStillReason());
  const [armed, setArmed] = useState(false); // first still is on screen and the page is idle
  const [ready, setReady] = useState<Record<number, boolean>>({}); // clips that are actually playing
  const [tall] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const seen = useRef(new Set<number>([0]));
  const buffered = useRef(new Set<number>()); // fully downloaded clips stay mounted; others are dropped when their scene ends
  const once = useRef({ poster: false, started: false, fallback: false });
  const emit = useRef(onMedia); emit.current = onMedia;

  const film = videoMode === "auto" && !blocked;
  const running = film && armed && !paused && visible;

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el); return () => io.disconnect();
  }, []);

  // A device that keeps the still while assigned to the film is reported once, with the reason.
  useEffect(() => {
    if (videoMode !== "auto" || !blocked || once.current.fallback) return;
    once.current.fallback = true;
    emit.current?.({ type: "video_fallback", reason: blocked });
  }, [videoMode, blocked]);

  // If the first clip has not started a few seconds after it was allowed to, stay on the still.
  useEffect(() => {
    if (!film || !armed || !SCENES[i].clip || !running || once.current.started) return;
    const t = window.setTimeout(() => { if (!once.current.started) setBlocked("timeout"); }, 8000);
    return () => window.clearTimeout(t);
  }, [film, armed, i, running]);

  const posterLoaded = () => {
    if (once.current.poster) return;
    once.current.poster = true;
    emit.current?.({ type: "poster_loaded" });
    const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const arm = () => { seen.current.add(1); setArmed(true); };
    if (idle) idle(arm, { timeout: 1200 }); else window.setTimeout(arm, 200);
  };

  useEffect(() => {
    if (!running) return;
    let ms = 0;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      ms += 250;
      if (ms >= SEC * 1000) {
        ms = 0;
        setI((v) => {
          const n = (v + 1) % SCENES.length; seen.current.add((n + 1) % SCENES.length);
          if (!buffered.current.has(v)) setReady((r) => ({ ...r, [v]: false }));
          return n;
        });
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running, i]);

  const scene = SCENES[i];
  const st = (s: (typeof SCENES)[number]) => (tall ? s.stillTall : s.still);
  const fill = "absolute inset-0 h-full w-full object-cover";

  return (
    <section ref={ref} aria-label="Loumilab Sites" data-page-hero data-hero-media={film ? "film" : "still"} data-hero-scene={scene.id}
      className="sites-cinematic-hero relative isolate -mt-16 flex min-h-[90svh] items-end overflow-hidden bg-atmo-ivory text-atmo-obsidian lg:-mt-20 lg:min-h-[min(960px,100svh)] lg:items-center">
      <div aria-hidden className="absolute inset-0 -z-10">
        {SCENES.map((s, k) => {
          const on = film ? k === i : k === 0;
          if (!on && (!film || !seen.current.has(k))) return null;
          const clip = tall ? s.clipTall ?? s.clip : s.clip;
          return (
            <div key={s.id} className={cn("absolute inset-0 transition-opacity duration-[1200ms] ease-out motion-reduce:transition-none", on ? "opacity-100" : "opacity-0")}>
              <img src={st(s)} alt="" decoding={k === 0 ? "sync" : "async"} fetchPriority={k === 0 ? "high" : "low"} className={cn(fill, "sites-scene-image", film && s.kind === "photo" && "sites-scene-drift")} style={{ animationPlayState: on && running ? "running" : "paused" }}
                onLoad={k === 0 ? posterLoaded : undefined} ref={k === 0 ? (el) => { if (el?.complete && el.naturalWidth) posterLoaded(); } : undefined} />
              {clip && film && armed && (on || buffered.current.has(k)) && (
                <video src={clip} muted playsInline loop preload="auto" disablePictureInPicture
                  className={cn(fill, "transition-opacity duration-700 ease-out", ready[k] ? "opacity-100" : "opacity-0")}
                  ref={(v) => {
                    if (!v) return;
                    v.muted = true;
                    if (on && running) v.play()?.catch((e: Error) => { if (e?.name === "NotAllowedError") setBlocked("autoplay_blocked"); });
                    else v.pause();
                  }}
                  onCanPlayThrough={() => buffered.current.add(k)}
                  onPlaying={() => {
                    setReady((r) => (r[k] ? r : { ...r, [k]: true }));
                    if (once.current.started) return;
                    once.current.started = true;
                    emit.current?.({ type: "video_started", ms: Math.round(performance.now()), bytes: tall ? s.clipTallBytes ?? s.clipBytes : s.clipBytes });
                  }}
                  onError={() => { emit.current?.({ type: "video_failed" }); setBlocked("error"); }} />
              )}
            </div>
          );
        })}

        <div className="sites-hero-readability absolute inset-0" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/90 via-ink/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink to-transparent" />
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
