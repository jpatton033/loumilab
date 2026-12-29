import { supabase } from "@/integrations/supabase/client";
import { isLikelyBot } from "./botDetect";

/** Anonymous first-party page views (no IP, no identity) for the daily brief. */
const SESSION_KEY = "loumilab-visit";

export function classifyVisitSource(ref: string, search: string, currentHost: string): string {
  const params = new URLSearchParams(search);
  const utm = params.get("utm_source");
  if (utm) return utm.toLowerCase().slice(0, 40);
  const hasFbclid = Boolean(params.get("fbclid"));
  if (!ref) return hasFbclid ? "facebook" : "direct";
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    if (/instagram/.test(host)) return "instagram";
    if (hasFbclid) return "facebook";
    if (host === currentHost.replace(/^www\./, "")) return "internal";
    if (/facebook|fb\.com/.test(host)) return "facebook";
    if (/google\./.test(host)) return "google";
    if (/bing\./.test(host)) return "bing";
    if (/linkedin|lnkd/.test(host)) return "linkedin";
    if (/t\.co$|twitter|x\.com/.test(host)) return "x";
    return host.slice(0, 40);
  } catch {
    return hasFbclid ? "facebook" : "direct";
  }
}

function visit(): { id: string; source: string } {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const v = {
    id: crypto.randomUUID().replace(/-/g, ""),
    source: classifyVisitSource(document.referrer, window.location.search, window.location.hostname),
  };
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(v)); } catch { /* ignore */ }
  return v;
}

/** Where this visit came from (facebook, google, direct…), as already classified for the anonymous page-view count. */
export const visitSource = (): string => visit().source;

export function recordSiteView(path: string) {
  const host = window.location.hostname;
  if (host === "localhost" || host.includes("id-preview") || host.includes("lovableproject")) return;
  if (path.startsWith("/admin") || path.startsWith("/login")) return;
  if (isLikelyBot(navigator.userAgent, navigator.webdriver === true)) return;
  const v = visit();
  const device = window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
  supabase.rpc("record_page_view", { _path: path, _referrer: v.source, _session: v.id, _device: device }).then(() => {});
}
