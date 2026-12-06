import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CUSTOM_CONTEXTS, customAnalyticsContext, customHref, type CustomContext, type CustomContextKey } from "@/data/customSolutions";
import { trackCustom } from "@/lib/tracking";

type Variant = "section" | "callout" | "link" | "closing";

interface Props {
  context: CustomContextKey;
  variant?: Variant;
  items?: readonly string[];
  className?: string;
  /** Optional override of the headline (keeps the shared CTA and routing). */
  title?: string;
  /** "dark" for obsidian sections that use atmo colors. */
  tone?: "light" | "dark";
  /** Render without the outer section-container (when nested inside a container). */
  bare?: boolean;
}

/** Shared custom-solutions block: one copy source, several looks. */
const CustomSolutions = ({ context, variant = "callout", items, className = "", title, tone = "light", bare = false }: Props) => {
  const t = tone === "dark"
    ? { fg: "text-atmo-ivory", muted: "text-atmo-ivory/70", border: "border-atmo-ivory/15", card: "bg-atmo-ivory/[0.04]" }
    : { fg: "text-foreground", muted: "text-muted-foreground", border: "border-border", card: "bg-card" };
  const c: CustomContext = CUSTOM_CONTEXTS[context];
  const ref = useRef<HTMLElement | null>(null);
  const ctx = customAnalyticsContext(context);

  useEffect(() => {
    const el = ref.current;
    if (!el || variant === "link" || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { trackCustom("custom_solutions_viewed", ctx); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, variant]);

  if (c.enabled === false) return null;
  const onClick = () => trackCustom("custom_solutions_cta_clicked", ctx);
  const cta = (
    <Link to={customHref(context)} onClick={onClick} className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold ${t.fg} underline-offset-4 hover:underline`}>
      {c.cta} <ArrowRight size={14} aria-hidden />
    </Link>
  );

  if (variant === "link") {
    return <Link to={customHref(context)} onClick={onClick} className={`text-sm font-semibold ${t.fg} underline-offset-4 hover:underline ${className}`}>{c.cta}</Link>;
  }

  if (variant === "callout") {
    return (
      <aside ref={ref as React.RefObject<HTMLElement>} className={`rounded-3xl border ${t.border} ${t.card} p-6 ${className}`}>
        <p className={`font-hero text-lg font-semibold ${t.fg}`}>{title ?? c.title}</p>
        <p className={`mt-2 text-sm ${t.muted}`}>{c.body}</p>
        <div className="mt-3">{cta}</div>
      </aside>
    );
  }

  return (
    <section ref={ref as React.RefObject<HTMLElement>} aria-label={title ?? c.title} className={`${bare ? "" : "section-container"} ${variant === "closing" ? "pb-16" : "py-16 lg:py-24"} ${className}`}>
      <div className={`border-t ${t.border} pt-12`}>
        <h2 className={`font-hero text-3xl font-semibold tracking-tight sm:text-4xl ${t.fg}`}>{title ?? c.title}</h2>
        <p className={`mt-4 max-w-2xl text-lg ${t.muted}`}>{c.body}</p>
        {items && items.length > 0 && (
          <ul className={`mt-8 grid gap-x-8 gap-y-3 text-sm ${t.muted} sm:grid-cols-2 lg:grid-cols-3`}>
            {items.map((i) => <li key={i} className={`border-l ${t.border} pl-3`}>{i}</li>)}
          </ul>
        )}
        <p className={`mt-8 text-xs ${t.muted}`}>Custom work is scoped and quoted separately. Asking doesn't create any commitment.</p>
        <div className="mt-2">{cta}</div>
      </div>
    </section>
  );
};

export default CustomSolutions;
