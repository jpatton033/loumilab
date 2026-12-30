import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SITES_FREE_CTA } from "@/data/orders/cta";
import { COOKIE_BANNER_EVENT } from "@/components/tracking/ConsentAndTracking";
import { trackCtaClick } from "@/lib/tracking";
import { cn } from "@/lib/utils";

/**
 * Phones only: a small "create" button that appears once the hero has scrolled away.
 * It steps aside for the cookie notice, an on-screen keyboard, the footer, and any
 * main button already in view (elements marked data-primary-cta).
 */
export default function StickyCreateCta() {
  const sentinel = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches || !sentinel.current) return;
    const inView = new Set<Element>();
    let pastHero = false, typing = false;
    const update = () => setShow(pastHero && inView.size === 0 && !typing && !document.documentElement.hasAttribute("data-cookie-banner"));

    const heroIo = new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; update(); });
    heroIo.observe(sentinel.current);
    // A fast scroll or anchor jump can skip the one-pixel sentinel entirely.
    const scroll = () => { pastHero = !!sentinel.current && sentinel.current.getBoundingClientRect().bottom < 0; update(); };
    window.addEventListener("scroll", scroll, { passive: true });
    scroll();

    const ctaIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
      update();
    });
    const watched = new WeakSet<Element>();
    const scan = () => document.querySelectorAll("[data-primary-cta], footer").forEach((el) => { if (!watched.has(el)) { watched.add(el); ctaIo.observe(el); } });
    scan();
    // Sections below the fold mount as they come near, so new buttons are picked up as they appear.
    let pending = 0;
    const mo = new MutationObserver(() => { window.clearTimeout(pending); pending = window.setTimeout(scan, 200); });
    mo.observe(document.body, { childList: true, subtree: true });

    const field = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches("input, textarea, select") || t.isContentEditable);
    const focusIn = (e: FocusEvent) => { if (field(e.target)) { typing = true; update(); } };
    const focusOut = () => { typing = false; update(); };
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", focusOut);
    window.addEventListener(COOKIE_BANNER_EVENT, update);
    return () => {
      heroIo.disconnect(); ctaIo.disconnect(); mo.disconnect(); window.clearTimeout(pending);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("focusin", focusIn);
      document.removeEventListener("focusout", focusOut);
      window.removeEventListener(COOKIE_BANNER_EVENT, update);
    };
  }, []);

  return (
    <>
      <div ref={sentinel} aria-hidden className="h-px" />
      <div className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-[opacity,transform] duration-300 motion-reduce:transition-none md:hidden",
        show ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}>
        <Link to={SITES_FREE_CTA.href} tabIndex={show ? 0 : -1} aria-hidden={!show} data-testid="sticky-create"
          onClick={() => trackCtaClick("sticky-mobile", SITES_FREE_CTA.variant)}
          className={cn("inline-flex min-h-12 items-center gap-2 rounded-full border border-atmo-obsidian/15 bg-atmo-ivory px-6 text-sm font-semibold text-atmo-obsidian shadow-[0_8px_30px_-8px_rgba(0,0,0,0.55)]", show ? "pointer-events-auto" : "pointer-events-none")}>
          {SITES_FREE_CTA.label} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </>
  );
}
