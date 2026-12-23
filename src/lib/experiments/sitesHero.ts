import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isLikelyBot } from "@/lib/tracking/botDetect";
import { needsConsent, onSitesSignal, readConsent, trackSitesHero, visitorCountry, type ConsentRecord, type SitesHeroEvent } from "@/lib/tracking";
import { visitSource } from "@/lib/tracking/siteViews";
import type { HeroMediaEvent, HeroVideoMode } from "@/components/orders/hero/CinematicOrdersHero";

/**
 * Sites phone-hero test: cinematic film (a) against the same hero as a still (b).
 * The server picks the version once per anonymous visitor; this file only remembers it, shows it and
 * reports steps. Desktop, staff, automated traffic, preview addresses and visitors who have not
 * allowed measurement get the default hero and are never enrolled. No fingerprinting, no identity.
 */
export const HERO_EXPERIMENT_KEY = "sites_hero_mobile";
export type HeroVariant = "a" | "b";
const STORE = "loumilab-exp-sites-hero";
const SEEN = "loumilab-exp-seen";
/** First consent notice that mentions page-version testing. Earlier acceptances do not cover it. */
export const HERO_TEST_NOTICE = "2026-12-23";

export interface HeroConfig { id: string; status: "draft" | "running" | "paused" | "completed"; default_variant: HeroVariant; applied_variant: HeroVariant | null }
export interface StoredAssignment { exp: string; variant: HeroVariant; visitor: string }
export interface HeroResolution { variant: HeroVariant; enrolled: boolean }

export function browserFamily(ua: string): string {
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Edg(e|A|iOS)?\//i.test(ua)) return "edge";
  if (/Firefox|FxiOS/i.test(ua)) return "firefox";
  if (/Chrome|CriOS/i.test(ua)) return "chrome";
  if (/Safari/i.test(ua)) return "safari";
  return "other";
}

/** Whether this visitor may be enrolled and measured, under the same regional rule as the consent banner. */
export function consentPermits(regulated: boolean, consent: ConsentRecord | null): boolean {
  if (consent?.choice === "denied") return false;
  if (!regulated) return true;
  return consent?.choice === "granted" && consent.notice >= HERO_TEST_NOTICE;
}

/** What to show before any enrolment: an applied version wins, otherwise the default. */
export const baseVariant = (c: HeroConfig | null): HeroVariant => c?.applied_variant ?? c?.default_variant ?? "a";

/** A remembered version is honoured only while that same test run is running. */
export const rememberedVariant = (c: HeroConfig | null, stored: StoredAssignment | null): HeroVariant | null =>
  c && c.status === "running" && !c.applied_variant && stored?.exp === c.id ? stored.variant : null;

const readStored = (): StoredAssignment | null => {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "null");
    return v && typeof v.exp === "string" && typeof v.visitor === "string" && (v.variant === "a" || v.variant === "b") ? v : null;
  } catch { return null; }
};

const isPreviewHost = () => {
  const h = window.location.hostname;
  // The debug flag exists only so the test can be checked on a development address; it never applies to the live site.
  const debug = (() => { try { return localStorage.getItem("loumilab-exp-debug") === "1"; } catch { return false; } })();
  return (h === "localhost" || h.includes("id-preview") || h.includes("lovableproject")) && !debug;
};
const isAutomated = () => {
  try { if (window.location.hostname === "localhost" && localStorage.getItem("loumilab-exp-debug") === "1") return false; } catch { /* ignore */ }
  return isLikelyBot(navigator.userAgent, navigator.webdriver === true);
};

let active: StoredAssignment | null = null;
const sent = new Set<string>();

const GTM: Partial<Record<string, SitesHeroEvent>> = {
  hero_viewed: "sites_hero_viewed", poster_loaded: "sites_hero_poster_loaded", video_started: "sites_hero_video_started",
  video_failed: "sites_hero_video_failed", video_fallback: "sites_hero_video_fallback",
};

/** Report one step for an enrolled visitor. Counted once per visitor by the server; silently ignored for everyone else. */
export function heroEvent(event: string, value?: number, detail?: string) {
  const a = active ?? readStored();
  if (!a || sent.has(event)) return;
  sent.add(event);
  const gtm = GTM[event];
  if (gtm) trackSitesHero(gtm, a.variant);
  // keepalive lets the last steps (speed figures, a click that leaves the page) finish after the tab closes.
  fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/sites_experiment_event`, {
    method: "POST", keepalive: true,
    headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
    body: JSON.stringify({ _experiment: a.exp, _visitor: a.visitor, _event: event, _value: value ?? null, _detail: detail ?? null }),
  }).catch(() => {});
}

async function staffPreview(): Promise<HeroVariant | null> {
  const p = new URLSearchParams(window.location.search).get("hero");
  if (p !== "a" && p !== "b") return null;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return null;
  const { data: staff } = await supabase.rpc("is_staff", { _user_id: uid });
  return staff ? p : null;
}

/** Decide which hero this visitor sees. `late()` true means the page stopped waiting: nothing is remembered then. */
export async function resolveSitesHero(late: () => boolean = () => false): Promise<HeroResolution> {
  const preview = await staffPreview();
  if (preview) return { variant: preview, enrolled: false };

  const { data, error } = await supabase.rpc("sites_experiment_config", { _key: HERO_EXPERIMENT_KEY });
  const config = (error ? null : data) as unknown as HeroConfig | null;
  const base = baseVariant(config);
  if (!config || config.status !== "running" || config.applied_variant) return { variant: base, enrolled: false };
  if (!window.matchMedia("(max-width: 767px)").matches || isPreviewHost() || isAutomated()) return { variant: base, enrolled: false };
  if (!consentPermits(await needsConsent(), readConsent())) return { variant: base, enrolled: false };

  const stored = readStored();
  const remembered = rememberedVariant(config, stored);
  if (remembered && stored) { active = stored; return { variant: remembered, enrolled: true }; }

  let returning = false;
  try { returning = localStorage.getItem(SEEN) === "1"; localStorage.setItem(SEEN, "1"); } catch { return { variant: base, enrolled: false }; }
  const visitor = crypto.randomUUID().replace(/-/g, "");
  const { data: assigned } = await supabase.rpc("sites_experiment_assign", {
    _key: HERO_EXPERIMENT_KEY, _visitor: visitor, _country: (await visitorCountry()) ?? "", _device: "mobile",
    _browser: browserFamily(navigator.userAgent), _source: visitSource(),
    _campaign: new URLSearchParams(window.location.search).get("utm_campaign") ?? "", _is_returning: returning,
  });
  const a = assigned as unknown as { id: string; variant: HeroVariant } | null;
  if (!a || late()) return { variant: base, enrolled: false };
  const record: StoredAssignment = { exp: a.id, variant: a.variant, visitor };
  try { localStorage.setItem(STORE, JSON.stringify(record)); } catch { return { variant: base, enrolled: false }; }
  active = record;
  trackSitesHero("sites_hero_experiment_assigned", a.variant);
  return { variant: a.variant, enrolled: true };
}

/** After sign-in, tie this browser's enrolment to the account so sign-ups, sites and payments are counted from real records. */
export function linkExperimentVisitor() {
  const a = readStored();
  if (a) supabase.rpc("sites_experiment_link", { _visitor: a.visitor }).then(() => {});
}

const PATH_EVENTS: Record<string, string> = { "/sites/pricing": "pricing_viewed", "/sites/themes": "designs_viewed", "/orders/sign-in": "signup_started", "/sign-in": "signup_started" };
/** Funnel steps that are simply a page being opened. */
export const experimentPathEvent = (pathname: string) => { const e = PATH_EVENTS[pathname]; if (e) heroEvent(e); };

/** Forward the shared Sites funnel signals (button clicks, builder start, plan choice) to the test. Call once. */
export const initExperimentSignals = () => onSitesSignal((s) => heroEvent(s));

/** Hero wiring for the Sites page: the video mode to render and where the hero reports what its media did. */
export function useSitesHero(): { videoMode: HeroVideoMode; onMedia: (e: HeroMediaEvent) => void } {
  const [needsDecision] = useState(() => window.matchMedia("(max-width: 767px)").matches || /[?&]hero=[ab]\b/.test(window.location.search));
  const [res, setRes] = useState<HeroResolution | null>(needsDecision ? null : { variant: "a", enrolled: false });
  const queue = useRef<HeroMediaEvent[]>([]);
  const enrolled = useRef(false);
  const mountedAt = useRef(0);

  const report = useCallback((e: HeroMediaEvent) => {
    if (e.type === "poster_loaded") heroEvent("poster_loaded");
    else if (e.type === "video_failed") heroEvent("video_failed");
    else if (e.type === "video_fallback") heroEvent("video_fallback", undefined, e.reason);
    else { heroEvent("video_started"); heroEvent("perf_video_start", e.ms); if (e.bytes) heroEvent("perf_video_bytes", e.bytes); }
  }, []);

  useEffect(() => {
    mountedAt.current = Math.round(performance.now());
    if (!needsDecision) return;
    let late = false, done = false;
    const finish = (r: HeroResolution) => {
      if (done) return; done = true;
      setRes(r);
      if (!r.enrolled) { queue.current = []; return; }
      enrolled.current = true;
      heroEvent("hero_viewed");
      heroEvent("perf_cta_ready", mountedAt.current);
      queue.current.splice(0).forEach(report);
      // Each figure is sent once: paint and layout a few seconds in (when the hero has settled), responsiveness when the tab is left.
      import("web-vitals").then(({ onLCP, onINP, onCLS }) => {
        const latest: { lcp?: number; cls?: number; inp?: number } = {};
        onLCP((m) => { latest.lcp = m.value; }, { reportAllChanges: true });
        onCLS((m) => { latest.cls = m.value; }, { reportAllChanges: true });
        onINP((m) => { latest.inp = m.value; }, { reportAllChanges: true });
        const flush = (final: boolean) => {
          if (latest.lcp != null) heroEvent("perf_lcp", Math.round(latest.lcp));
          if (latest.cls != null) heroEvent("perf_cls", Math.round(latest.cls * 10000) / 10000);
          if (final && latest.inp != null) heroEvent("perf_inp", Math.round(latest.inp));
        };
        window.setTimeout(() => flush(false), 6000);
        document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true); });
      }).catch(() => {});
    };
    // Never hold the film for a slow network: after 3s the default hero is shown and nothing is remembered.
    const timer = window.setTimeout(() => { late = true; finish({ variant: "a", enrolled: false }); }, 3000);
    resolveSitesHero(() => late).then(finish).catch(() => finish({ variant: "a", enrolled: false })).finally(() => window.clearTimeout(timer));
    const onError = () => { if (enrolled.current) heroEvent("js_error"); };
    window.addEventListener("error", onError);
    return () => { window.removeEventListener("error", onError); window.clearTimeout(timer); };
  }, [needsDecision, report]);

  const onMedia = useCallback((e: HeroMediaEvent) => {
    if (enrolled.current) report(e); else queue.current.push(e);
  }, [report]);

  return { videoMode: !res ? "pending" : res.variant === "b" ? "off" : "auto", onMedia };
}
