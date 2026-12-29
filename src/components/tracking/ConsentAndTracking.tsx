import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  CONSENT_EVENT,
  GOOGLE_TAG_ID,
  META_PIXEL_ID,
  initTracking,
  needsConsent,
  readConsent,
  track,
  writeConsent,
} from "@/lib/tracking";
import { recordSiteView } from "@/lib/tracking/siteViews";
import { experimentPathEvent, initExperimentSignals, linkExperimentVisitor } from "@/lib/experiments/sitesHero";

const enabled = !!(META_PIXEL_ID || GOOGLE_TAG_ID);
export const OPEN_COOKIE_SETTINGS = "loumilab:open-cookie-settings";
export const COOKIE_BANNER_EVENT = "loumilab:cookie-banner";
const QUIET_PATHS = ["/sites/get-started", "/sites/dashboard", "/sites/preview/"];

/** Initializes tags, reports SPA page views, and shows the regional consent banner. */
const ConsentAndTracking = () => {
  const { pathname } = useLocation();
  const [show, setShow] = useState(false);
  /** Opened on purpose from "Cookie settings": shown wherever the visitor is. */
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    initTracking();
    // Shown a moment after arrival so the page can be read first; nothing is measured until a choice is made.
    let delay = 0;
    needsConsent().then((req) => {
      if (req && !readConsent()) delay = window.setTimeout(() => setShow(true), 2500);
    });
    const open = () => { setAsked(true); setShow(true); };
    const close = () => {
      const c = readConsent();
      if (!c) return;
      setShow(false);
      // Count the current page once the visitor accepts (earlier view was blocked, not replayed).
      if (c.choice === "granted" && !window.location.pathname.startsWith("/admin")) track("PageView");
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS, open);
    window.addEventListener(CONSENT_EVENT, close);
    return () => {
      window.clearTimeout(delay);
      window.removeEventListener(OPEN_COOKIE_SETTINGS, open);
      window.removeEventListener(CONSENT_EVENT, close);
    };
  }, []);

  // Page-version test: forward Sites funnel steps, and tie the browser's enrolment to the account after sign-in.
  useEffect(() => {
    const off = initExperimentSignals();
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) window.setTimeout(linkExperimentVisitor, 0);
    });
    return () => { off(); sub.subscription.unsubscribe(); };
  }, []);

  // Google sign-ups: count once, on the first sign-in right after the account was created.
  useEffect(() => {
    if (!enabled) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      if (event !== "SIGNED_IN" || !u || u.app_metadata?.provider !== "google") return;
      const key = `loumilab-reg-tracked-${u.id}`;
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
      if (Date.now() - new Date(u.created_at).getTime() < 10 * 60 * 1000) track("CompleteRegistration", { method: "google" });
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { recordSiteView(pathname); experimentPathEvent(pathname); }, 300);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    if (!enabled || pathname.startsWith("/admin")) return;
    const t = setTimeout(() => track("PageView"), 300);
    return () => clearTimeout(t);
  }, [pathname]);

  // While someone is building or managing their site the notice waits, so it never covers the step buttons.
  // Nothing optional is measured without a choice, so waiting does not loosen anything.
  const visible = show && (asked || !QUIET_PATHS.some((p) => pathname.startsWith(p)));

  // Other fixed elements (the phone "create" button) step aside while the notice is open.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-cookie-banner", visible);
    window.dispatchEvent(new Event(COOKIE_BANNER_EVENT));
  }, [visible]);

  if (!visible) return null;
  return (
    <div role="dialog" aria-label="Cookie choices" aria-describedby="cookie-notice-text" className="fixed inset-x-2 bottom-2 z-[60] mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-background p-2.5 shadow-lg sm:inset-x-3 sm:bottom-3 sm:block sm:rounded-3xl sm:p-5">
      <p id="cookie-notice-text" className="min-w-0 flex-1 text-[11px] leading-snug text-foreground sm:text-sm sm:leading-normal">
        We'd like to use <span className="hidden sm:inline">advertising </span>cookies from Meta and Google to measure <span className="sm:hidden">our ads</span><span className="hidden sm:inline">which ads bring visitors and sign-ups</span>, and to compare versions of our pages.
        No names or emails are shared.<span className="hidden sm:inline"> You can change this anytime from “Cookie settings” in the footer.</span>{" "}
        <Link to="/orders/privacy" className="underline">Privacy policy</Link>
      </p>
      <div className="flex shrink-0 gap-1.5 sm:mt-4 sm:gap-2">
        <Button size="sm" variant="outline" className="min-h-11 px-3 sm:min-h-9 sm:flex-1" onClick={() => { writeConsent("denied"); setShow(false); }}>
          Reject
        </Button>
        <Button size="sm" className="min-h-11 px-3 sm:min-h-9 sm:flex-1" onClick={() => { writeConsent("granted"); setShow(false); }}>
          Accept
        </Button>
      </div>
    </div>
  );
};

export default ConsentAndTracking;
