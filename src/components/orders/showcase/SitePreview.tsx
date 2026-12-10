import { useEffect, useRef, useState, type ReactNode } from "react";
import SiteRenderer, { siteButtonStyle, siteCardStyle, type SiteStoreInfo } from "@/components/orders/builder/SiteRenderer";
import type { Design } from "@/lib/orders/builder/schema";
import type { SampleProduct } from "@/lib/orders/builder/presets";
import { cn } from "@/lib/utils";

/** A sample website drawn by the same renderer live stores use. Sample products, no cart. */
export const SitePreview = ({ design, storeName, products, viewport, className, store, emptyText, chrome = true }: {
  design: Design; storeName: string; products: SampleProduct[]; viewport: "desktop" | "mobile"; className?: string;
  /** Extra store details (logo, location, hours) for setup previews. */ store?: Partial<SiteStoreInfo>; emptyText?: string;
  /** Browser chrome is useful in the interactive preview, but omitted from marketing screenshots. */ chrome?: boolean;
}) => (
  <div data-site-preview={storeName} className={cn("mx-auto overflow-hidden bg-background", chrome && "rounded-2xl border border-border shadow-2xl transition-[max-width] duration-500", viewport === "mobile" ? "max-w-[390px]" : "max-w-full", className)}>
    {chrome && <div className="flex items-center gap-1.5 border-b border-border bg-secondary px-4 py-2.5" aria-hidden>
      <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" /><span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" /><span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
      <span className="ml-3 truncate text-xs text-muted-foreground">{storeName.toLowerCase().replace(/[^a-z0-9]+/g, "")}.loumilab.com</span>
    </div>}
    <div className="pointer-events-none select-none" aria-hidden>
      <SiteRenderer design={design} store={{ ...store, name: storeName }} viewport={viewport}
        pageHref={(design.pages?.length ?? 0) > 0 ? (slug) => (slug ? `#${slug}` : "#") : undefined}
        renderProducts={({ featured }) => {
          const list = featured ? products.slice(0, featured) : products;
          if (!list.length && emptyText) return <p className="rounded-xl border border-dashed p-6 text-center text-sm opacity-60" style={{ borderColor: "currentColor" }}>{emptyText}</p>;
          return (
            <div className={`grid gap-5 sm:grid-cols-2 ${list.length === 4 ? "lg:grid-cols-4" : "md:grid-cols-3"}`}>
              {list.map((p) => (
                <article key={p.id} className="flex h-full flex-col overflow-hidden" style={siteCardStyle}>
                  {p.image && <img src={p.image} alt="" loading="eager" className="aspect-[4/3] w-full object-cover" />}
                  <div className="flex flex-1 flex-col p-5">
                    {p.category && <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] opacity-60">{p.category}</p>}
                    <p className="font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{p.name}</p>
                    {p.description && <p className="mt-2 text-sm leading-relaxed opacity-70">{p.description}</p>}
                    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                      <p className="text-sm font-semibold">{p.price}</p>
                      {p.action && <span className="px-3 py-2 text-center text-xs font-semibold" style={siteButtonStyle}>{p.action}</span>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          );
        }} />
    </div>
  </div>
);

/** Mounts children only once scrolled near, so the homepage stays light. */
export const MountWhenNear = ({ children, minHeight = 600 }: { children: ReactNode; minHeight?: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || on) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "400px" });
    io.observe(el); return () => io.disconnect();
  }, [on]);
  return <div ref={ref} style={on ? undefined : { minHeight }}>{on ? children : null}</div>;
};
