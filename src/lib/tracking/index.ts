import { safeAnalyticsParams } from "../../../supabase/functions/_shared/studioAssessment";

/**
 * Marketing conversion tracking (Meta Pixel, Google tag).
 *
 * Tags load only when an ID is configured below AND advertising consent is
 * allowed for the visitor (granted, or outside consent-required regions).
 * Events are never queued or replayed: an event blocked when it happens is
 * dropped. No customer identifiers are ever sent.
 */

/** Meta Pixel ID — paste from Meta Events Manager. Empty = Pixel off. */
export const META_PIXEL_ID = "1096079062830163";
/** Google Tag Manager container ID (GTM-…). Empty = Google tag off. */
export const GOOGLE_TAG_ID = "GTM-M69KVPPK";
/** Google Ads account tag (AW-…), loaded beside GTM. Empty = Google Ads conversions off. */
export const GOOGLE_ADS_ID = "AW-18575154769";
/** Google Ads conversion send_to targets (from Google Ads → Goals → Conversions). */
export const GOOGLE_ADS_CONVERSIONS = {
  setupStarted: "AW-18575154769/zsaICNnis7gdENG8qZlF",
  storePublished: "AW-18575154769/XzS6CNzis7gdENG8qZlF",
} as const;

export const CONSENT_KEY = "loumilab-ad-consent";
export const CONSENT_NOTICE_VERSION = "2026-12-23";
export const CONSENT_EVENT = "loumilab:consent-changed";

// EEA + UK + Switzerland.
const CONSENT_COUNTRIES = new Set(
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "),
);

export interface ConsentRecord {
  choice: "granted" | "denied";
  at: string;
  notice: string;
  /** History of earlier choices, kept as evidence after withdrawal. */
  history?: { choice: "granted" | "denied"; at: string; notice: string }[];
}

export const readConsent = (): ConsentRecord | null => {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? (JSON.parse(raw) as ConsentRecord) : null;
  } catch {
    return null;
  }
};

export const writeConsent = (choice: "granted" | "denied") => {
  const prev = readConsent();
  const history = prev ? [...(prev.history ?? []), { choice: prev.choice, at: prev.at, notice: prev.notice }] : [];
  const rec: ConsentRecord = { choice, at: new Date().toISOString(), notice: CONSENT_NOTICE_VERSION, history };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(rec));
  applyConsent();
  window.dispatchEvent(new Event(CONSENT_EVENT));
};

let countryPromise: Promise<string | null> | null = null;
/** Visitor's two-letter country from the host's own edge lookup, or null when unknown. Never stored with identity. */
export const visitorCountry = (): Promise<string | null> => {
  if (!countryPromise) {
    countryPromise = (async () => {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 2000);
        const res = await fetch("/cdn-cgi/trace", { signal: ctrl.signal });
        clearTimeout(t);
        if (!res.ok) return null;
        const loc = /(?:^|\n)loc=([A-Z0-9]+)/.exec(await res.text())?.[1];
        return !loc || loc === "XX" || loc === "T1" ? null : loc;
      } catch {
        return null;
      }
    })();
  }
  return countryPromise;
};

/** True when the visitor is (or may be) in a consent-required region. */
export const needsConsent = async (): Promise<boolean> => {
  const loc = await visitorCountry();
  return !loc || CONSENT_COUNTRIES.has(loc);
};

/**
 * Whether optional measurement may be stored for this visitor right now: accepted, or outside
 * consent-required regions with no refusal. Same rule the ad tags use.
 */
export const measurementAllowed = async (): Promise<boolean> => {
  const c = readConsent();
  if (c) return c.choice === "granted";
  return !(await needsConsent());
};

let regulated: boolean | null = null;
const allowed = () => {
  const c = readConsent();
  if (c?.choice === "denied") return false;
  if (c?.choice === "granted") return true;
  return regulated === false;
};

type Fn = (...args: unknown[]) => void;
declare global {
  interface Window {
    fbq?: Fn & { callMethod?: Fn; queue?: unknown[]; loaded?: boolean; version?: string; push?: Fn };
    _fbq?: unknown;
    dataLayer?: unknown[];
    gtag?: Fn;
  }
}

let metaLoaded = false;
let googleLoaded = false;

const loadMeta = () => {
  if (metaLoaded || !META_PIXEL_ID) return;
  metaLoaded = true;
  /* eslint-disable */
  const f: any = window;
  if (!f.fbq) {
    const n: any = (f.fbq = function (...a: unknown[]) {
      n.callMethod ? n.callMethod(...a) : n.queue.push(a);
    });
    if (!f._fbq) f._fbq = n;
    n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  /* eslint-enable */
  window.fbq!("consent", "grant");
  window.fbq!("init", META_PIXEL_ID);
};

const loadGoogle = () => {
  if (googleLoaded || !GOOGLE_TAG_ID) return;
  googleLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" });
  if (GOOGLE_TAG_ID.startsWith("GTM-")) {
    // Google Tag Manager container: tags inside GTM decide what is measured.
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`;
    document.head.appendChild(s);
    if (GOOGLE_ADS_ID) {
      window.gtag("set", "developer_id.dZjgwMW", true);
      window.gtag("js", new Date());
      window.gtag("config", GOOGLE_ADS_ID);
      const a = document.createElement("script");
      a.async = true;
      a.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
      document.head.appendChild(a);
    }
  } else {
    // Direct Google tag (G-… or AW-…).
    window.gtag("set", "developer_id.dZjgwMW", true);
    window.gtag("js", new Date());
    window.gtag("config", GOOGLE_TAG_ID, { send_page_view: false });
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`;
    document.head.appendChild(s);
  }
};

export const applyConsent = () => {
  if (allowed()) {
    loadMeta();
    loadGoogle();
  } else {
    if (metaLoaded) window.fbq?.("consent", "revoke");
    if (googleLoaded) window.gtag?.("consent", "update", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  }
};

export const initTracking = async () => {
  if (!META_PIXEL_ID && !GOOGLE_TAG_ID) return;
  regulated = await needsConsent();
  applyConsent();
  window.addEventListener("storage", (e) => e.key === CONSENT_KEY && applyConsent());
};

/**
 * Sites funnel signals for the page-version test. Sent to listeners before any ad-consent check,
 * because the test applies its own consent rule (src/lib/experiments/sitesHero.ts). No parameters, no identifiers.
 */
export type SitesSignal = "cta_clicked" | "designs_viewed" | "builder_started" | "pricing_viewed" | "plan_selected" | "trial_started" | "checkout_started";
const signalListeners = new Set<(s: SitesSignal) => void>();
export const onSitesSignal = (fn: (s: SitesSignal) => void) => { signalListeners.add(fn); return () => { signalListeners.delete(fn); }; };
const signal = (s: SitesSignal) => signalListeners.forEach((fn) => { try { fn(s); } catch { /* never break the page */ } });
const SITES_EVENT_SIGNAL: Partial<Record<string, SitesSignal>> = {
  theme_explored: "designs_viewed",
  design_previewed: "designs_viewed",
  pricing_viewed: "pricing_viewed",
  plan_selected: "plan_selected",
  premium_trial_started: "trial_started",
  monthly_subscription_started: "checkout_started",
  annual_subscription_started: "checkout_started",
};

/** Conversion names map to Meta standard events and GA4 recommended events. */
const MAP = {
  PageView: { meta: "PageView", google: "page_view" },
  Lead: { meta: "Lead", google: "generate_lead" },
  CompleteRegistration: { meta: "CompleteRegistration", google: "sign_up" },
  Subscribe: { meta: "Subscribe", google: "newsletter_signup" },
  StartOnboarding: { meta: "InitiateCheckout", google: "begin_checkout" },
  StorePublished: { meta: "StartTrial", google: "store_published" },
  ViewPricing: { meta: "ViewContent", google: "view_item_list" },
  ViewService: { meta: "ViewContent", google: "view_item" },
  SelectPackage: { meta: "CustomizeProduct", google: "select_item" },
  IntakeStart: { meta: "Contact", google: "intake_start" },
  IntakeSubmit: { meta: "Lead", google: "intake_submit" },
  BeginCheckout: { meta: "InitiateCheckout", google: "begin_checkout" },
  Purchase: { meta: "Purchase", google: "purchase" },
} as const;
export type ConversionName = keyof typeof MAP;

export const track = (name: ConversionName, params: Record<string, string | number> = {}) => {
  if (!allowed()) return;
  const m = MAP[name];
  if (metaLoaded) window.fbq?.("track", m.meta, params);
  if (googleLoaded) {
    // GTM custom-event triggers read the `event` key from dataLayer.
    window.dataLayer?.push({ event: m.google, ...(name === "PageView" ? { page_path: location.pathname } : {}), ...params });
  }
};

/** Store creation conversion: GTM custom event `store_created` (no identifiers). */
export const trackStoreCreated = (params: Record<string, string | number> = {}) => {
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event: "store_created", ...params });
  reportAdsConversion("storePublished");
};

/** Google Ads conversion (no identifiers, no value). Only after consent allows. */
const reportAdsConversion = (key: keyof typeof GOOGLE_ADS_CONVERSIONS) => {
  if (!GOOGLE_ADS_ID || !allowed() || !googleLoaded) return;
  window.gtag?.("event", "conversion", { send_to: GOOGLE_ADS_CONVERSIONS[key] });
};

/** The Dot. reading/subscription events (GTM only, never identifiers). */
export type DotEvent =
  | "dot_article_view"
  | "dot_free_read_limit_reached"
  | "dot_subscription_gate_shown"
  | "dot_subscription_gate_dismissed"
  | "dot_subscription_started"
  | "dot_subscription_completed";
export const trackDot = (event: DotEvent, params: Record<string, string | number> = {}) => {
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event, ...params });
};

/** CTA click (GTM only, so Meta conversions aren't double-counted). */
export const trackCtaClick = (location: string, variant: string) => {
  if (location === "hero") signal("cta_clicked");
  if (location === "hero-secondary") signal("designs_viewed");
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event: "cta_click", cta_location: location, cta_variant: variant });
};

/** Promo banner seen (GTM only), once per campaign + surface per session. */
export const trackPromoViewed = (promoId: string, surface: string) => {
  if (!allowed() || !googleLoaded) return;
  const key = `loumilab-promo-viewed:${promoId}:${surface}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch { /* storage blocked: still send */ }
  window.dataLayer?.push({ event: "promo_viewed", promo_id: promoId, promo_surface: surface });
};

/** Builder started: first setup step completed, once per browser session (GTM only). */
export const trackBuilderStarted = () => {
  signal("builder_started");
  if (!allowed() || !googleLoaded) return;
  try {
    if (sessionStorage.getItem("loumilab-builder-started")) return;
    sessionStorage.setItem("loumilab-builder-started", "1");
  } catch { /* storage blocked: still send */ }
  window.dataLayer?.push({ event: "builder_started" });
  reportAdsConversion("setupStarted");
};

/** Sites homepage exploration events (GTM only, never identifiers). */
export type SitesEvent =
  | "sites_homepage_viewed"
  | "website_experience_selected"
  | "theme_explored"
  | "module_explored"
  | "plan_selected"
  | "pricing_viewed"
  | "premium_trial_viewed"
  | "premium_trial_started"
  | "premium_trial_cancelled"
  | "billing_frequency_selected"
  | "monthly_subscription_started"
  | "annual_subscription_started"
  | "monthly_to_annual_conversion"
  | "design_previewed"
  | "design_selected"
  | "personalized_preview_viewed"
  | "upgrade_prompt_viewed"
  | "upgrade_requested"
  | "checkout_completed"
  | "checkout_cancelled"
  | "builder_error";
export const trackSites = (event: SitesEvent, params: Record<string, string | number> = {}) => {
  const mapped = SITES_EVENT_SIGNAL[event];
  if (mapped) signal(mapped);
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event, ...params });
};

/** Sites hero test events (GTM only): the event name plus the assigned version, nothing else. */
export type SitesHeroEvent =
  | "sites_hero_experiment_assigned" | "sites_hero_viewed" | "sites_hero_poster_loaded"
  | "sites_hero_video_started" | "sites_hero_video_failed" | "sites_hero_video_fallback";
export const trackSitesHero = (event: SitesHeroEvent, variant: "a" | "b") => {
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event, hero_variant: variant });
};

/**
 * Site lifecycle events (GTM only, never identifiers). `site_created` fires when
 * a merchant's site row is first made; `site_published` fires when it goes public.
 */
export const trackSiteCreated = (params: Record<string, string | number> = {}) => {
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event: "site_created", ...params });
};

export const trackSitePublished = (params: Record<string, string | number> = {}) => {
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event: "site_published", ...params });
};

export type CustomEvent =
  | "custom_solutions_viewed"
  | "custom_solutions_cta_clicked"
  | "custom_inquiry_started"
  | "custom_inquiry_submitted"
  | "feature_request_submitted";

/** Custom-solutions events (GTM only). Params must be short context labels, never free text. */
export const trackCustom = (event: CustomEvent, params: Record<string, string> = {}) => {
  if (!allowed() || !googleLoaded) return;
  const safe: Record<string, string> = {};
  for (const k of ["source", "product", "module", "category"]) {
    const v = params[k];
    if (typeof v === "string") safe[k] = v.slice(0, 60);
  }
  window.dataLayer?.push({ event, ...safe });
};

export type StudioEvent =
  | "studio_assessment_viewed"
  | "studio_assessment_started"
  | "studio_assessment_step_completed"
  | "studio_assessment_submitted"
  | "studio_assessment_abandoned"
  | "studio_assessment_converted";

/**
 * Studio Project Assessment events (GTM only). Only step numbers and option keys
 * pass the allowlist: never names, contact details or anything a visitor typed.
 */
export const trackStudio = (event: StudioEvent, params: Record<string, unknown> = {}) => {
  if (!allowed() || !googleLoaded) return;
  window.dataLayer?.push({ event, ...safeAnalyticsParams(params) });
};
