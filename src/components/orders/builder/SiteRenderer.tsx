import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Design, Section, Theme } from "@/lib/orders/builder/schema";
import { pageSections, siteNav } from "@/lib/sites/pageTemplates";

/**
 * Renders a merchant's website from its layout data. Shared by the public
 * storefront and the editor canvas. All text is rendered as plain text and
 * colors come only from the validated theme, so designs can't inject markup.
 */

export interface SiteStoreInfo {
  name: string;
  logoUrl?: string | null;
  monogram?: string;
  hours?: string;
  pickupInfo?: string;
  location?: string;
}

interface Props {
  /** Show "Powered by Loumilab Sites" under the site (off for Pro). */
  showBranding?: boolean;
  design: Design;
  store: SiteStoreInfo;
  /** Products block (cart-aware on the live site, sample cards in the editor). */
  renderProducts: (opts: { featured?: number; heading?: string }) => ReactNode;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  viewport?: "desktop" | "tablet" | "mobile";
  /** Extra page to show (null/undefined = Home). */
  pageSlug?: string | null;
  /** Builds the link for a page (null = Home). Without it, page links are not shown. */
  pageHref?: (slug: string | null) => string;
  /** Editor: intercept page link clicks instead of navigating. */
  onNavigate?: (slug: string | null) => void;
}

type NavLink = { label: string; slug: string | null };
interface NavInfo { header: NavLink[]; footer: NavLink[]; href?: Props["pageHref"]; onNavigate?: Props["onNavigate"]; current: string | null }

const NavLinks = ({ links, nav, className }: { links: NavLink[]; nav: NavInfo; className: string }) => (
  <nav className={className} aria-label="Site pages">
    {links.map((l) => (
      <a key={l.slug ?? "home"} href={nav.href!(l.slug)} aria-current={nav.current === l.slug ? "page" : undefined}
        onClick={nav.onNavigate ? (e) => { e.preventDefault(); e.stopPropagation(); nav.onNavigate!(l.slug); } : undefined}
        className={`hover:opacity-100 ${nav.current === l.slug ? "font-semibold opacity-100" : "opacity-75"}`}>{l.label}</a>
    ))}
  </nav>
);

const loaded = new Set<string>();
const useFonts = (theme: Theme) => {
  useEffect(() => {
    for (const f of [theme.headingFont, theme.bodyFont]) {
      if (loaded.has(f)) continue;
      loaded.add(f);
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
      document.head.appendChild(link);
    }
  }, [theme.headingFont, theme.bodyFont]);
};

const RADIUS = { none: "0px", soft: "14px", round: "28px" };
const HSCALE = { sm: 0.85, md: 1, lg: 1.18 };
const WIDTH = { narrow: "max-w-4xl", normal: "max-w-6xl", wide: "max-w-7xl" };
/** The site theme as CSS variables, for anything drawn outside the page (e.g. the inquiry dialog). */
export const siteThemeVars = (t: Theme): CSSProperties => {
  const vars = {
    "--site-bg": t.background, "--site-surface": t.surface, "--site-text": t.text, "--site-muted": t.muted,
    "--site-accent": t.accent, "--site-accent-text": t.accentText,
    "--site-heading": `"${t.headingFont}", serif`, "--site-body": `"${t.bodyFont}", sans-serif`,
    "--site-radius": RADIUS[t.radius], "--site-hscale": HSCALE[t.headingScale],
    "--site-btn-bg": t.buttonStyle === "outline" ? "transparent" : t.accent, "--site-btn-text": t.buttonStyle === "outline" ? t.text : t.accentText,
    "--site-btn-radius": t.buttonStyle === "pill" ? "999px" : RADIUS[t.radius],
    background: t.background, color: t.text, fontFamily: `"${t.bodyFont}", sans-serif`,
  } as CSSProperties;
  return vars;
};

/** Product/item card look from the site theme. Used by every products block (live, editor, previews). */
export const siteCardStyle: CSSProperties = {
  background: "var(--site-surface)", borderRadius: "var(--site-radius)",
};

/** Primary button look from the site theme. */
export const siteButtonStyle: CSSProperties = {
  background: "var(--site-btn-bg)", color: "var(--site-btn-text)", border: "1.5px solid var(--site-accent)", borderRadius: "var(--site-btn-radius)",
};

/** Structural differences between the six themes (beyond colors and fonts). */
const LAYOUT: Record<string, { root: string; section: string; header: string }> = {
  essential: { root: "", section: "", header: "" },
  editorial: { root: "site-l-editorial", section: "border-t", header: "border-b" },
  studio: { root: "site-l-studio", section: "", header: "" },
  local: { root: "site-l-local", section: "", header: "" },
  signature: { root: "site-l-signature", section: "", header: "" },
  expressive: { root: "site-l-expressive", section: "", header: "" },
};

const PAD = { compact: "py-8", normal: "py-14 md:py-20", airy: "py-20 md:py-32" };

const bgStyle = (s: Section): CSSProperties => {
  switch (s.style.background) {
    case "surface": return { background: "var(--site-surface)" };
    case "accent": return { background: "var(--site-accent)", color: "var(--site-accent-text)" };
    case "inverse": return { background: "var(--site-text)", color: "var(--site-bg)" };
    default: return {};
  }
};

const Countdown = ({ date }: { date?: string }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);
  if (!date) return null;
  const ms = new Date(`${date}T00:00:00`).getTime() - now;
  if (!(ms > 0)) return <p className="mt-6 text-lg font-semibold">It's here.</p>;
  const days = Math.floor(ms / 864e5), hours = Math.floor((ms % 864e5) / 36e5), mins = Math.floor((ms % 36e5) / 6e4);
  return (
    <div className="mt-8 inline-flex gap-3">
      {[[days, "days"], [hours, "hours"], [mins, "min"]].map(([n, l]) => (
        <div key={l as string} className="min-w-20 px-4 py-3 text-center" style={{ background: "color-mix(in srgb, currentColor 7%, transparent)", borderRadius: "var(--site-radius)" }}>
          <p className="text-3xl font-semibold tabular-nums" style={{ fontFamily: "var(--site-heading)" }}>{n}</p>
          <p className="text-xs uppercase tracking-wider opacity-70">{l}</p>
        </div>
      ))}
    </div>
  );
};

const H = ({ children, size = 1 }: { children: ReactNode; size?: number }) => (
  <h2 className="font-semibold leading-[1.05] tracking-tight" style={{ color: "inherit", fontFamily: "var(--site-heading)", fontSize: `calc(clamp(1.8rem, 4vw, 2.8rem) * var(--site-hscale) * ${size})` }}>
    {children}
  </h2>
);

const Items = ({ items, cols = 2 }: { items: { title?: string; text?: string }[]; cols?: number }) => (
  <div className={`mt-8 grid gap-4 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
    {items.map((it, i) => (
      <div key={i} className="p-6" style={{ background: "color-mix(in srgb, currentColor 6%, transparent)", borderRadius: "var(--site-radius)" }}>
        <p className="font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{it.title}</p>
        <p className="mt-2 text-sm leading-relaxed opacity-80">{it.text}</p>
      </div>
    ))}
  </div>
);

const Eyebrow = ({ text }: { text?: string }) => text ? <p className="mb-4 text-xs font-medium uppercase tracking-[0.28em] opacity-75">{text}</p> : null;

/** Eyebrow, heading and an optional "View all" link on the right. */
const Head = ({ p, size, center }: { p: Section["props"]; size?: number; center?: boolean }) => {
  if (!p.heading && !p.eyebrow) return null;
  return (
    <div className={`flex flex-wrap items-end gap-4 ${center ? "justify-center text-center" : "justify-between"}`}>
      <div><Eyebrow text={p.eyebrow} />{p.heading && <H size={size}>{p.heading}</H>}</div>
      {p.linkLabel && !center && <span className="text-sm font-medium underline-offset-4 hover:underline">{p.linkLabel} →</span>}
    </div>
  );
};

const FOCUS: Record<string, string> = { center: "center", top: "center top", bottom: "center bottom", left: "left center", right: "right center" };

const SectionBody = ({ s, store, renderProducts, nav }: { s: Section; store: SiteStoreInfo; renderProducts: Props["renderProducts"]; nav: NavInfo }) => {
  const p = s.props;
  const center = s.style.align === "center";
  switch (s.type) {
    case "header":
      return (
        <div className={`flex flex-wrap items-center gap-3 ${center ? "justify-center" : ""}`}>
          {store.logoUrl ? <img src={store.logoUrl} alt="" className="h-10 w-10 object-cover" style={{ borderRadius: "var(--site-radius)" }} />
            : store.monogram === "" ? null : <span className="flex h-10 w-10 items-center justify-center text-sm font-bold" style={{ background: "var(--site-accent)", color: "var(--site-accent-text)", borderRadius: "var(--site-radius)" }}>{store.monogram ?? store.name.slice(0, 2).toUpperCase()}</span>}
          <span className="leading-tight"><span className="block text-lg font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{store.name}</span>
            {p.tagline && <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.24em] opacity-70">{p.tagline}</span>}</span>
          {nav.href && nav.header.length > 1 && <NavLinks links={nav.header} nav={nav} className="site-nav ml-auto flex flex-wrap justify-end gap-x-5 gap-y-1 text-sm" />}
          {p.headerCta && <span className={`${nav.href && nav.header.length > 1 ? "" : "ml-auto"} px-4 py-2 text-xs font-semibold`} style={siteButtonStyle}>{p.headerCta}</span>}
        </div>
      );
    case "hero": {
      const layout = p.layout ?? (center && !p.image ? "centered" : "split");
      const btn = (p.cta || p.cta2 || p.info) && (
        <>
          {(p.cta || p.cta2) && <div className={`mt-8 flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
            {p.cta && <a href="#order" className="inline-block w-fit px-6 py-3 text-sm font-semibold" style={layout === "full" ? { border: "1px solid #ffffff", color: "#ffffff", borderRadius: "var(--site-radius)" } : siteButtonStyle}>{p.cta}</a>}
            {p.cta2 && <a href="#order" className="inline-block w-fit border px-6 py-3 text-sm font-semibold" style={{ borderColor: "currentColor", borderRadius: "var(--site-btn-radius, var(--site-radius))" }}>{p.cta2}</a>}
          </div>}
          {p.info && <p className="mt-6 text-sm opacity-80">{p.info}</p>}
        </>
      );
      const pos = FOCUS[p.focus ?? "center"];
      const h1 = <h1 className="font-semibold leading-[1.02] tracking-tight" style={{ color: "inherit", fontFamily: "var(--site-heading)", fontSize: "calc(clamp(2.4rem, 6vw, 4.2rem) * var(--site-hscale))" }}>{p.heading || store.name}</h1>;
      if (layout === "full") {
        return (
          <div className="relative -mx-5 overflow-hidden md:-mx-8" style={{ borderRadius: "var(--site-radius)" }}>
            {p.image && <img src={p.image} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: pos }} />}
            <div className="absolute inset-0" style={{ background: p.overlay === undefined ? "linear-gradient(180deg, rgba(0,0,0,0.15), rgba(0,0,0,0.6))" : `linear-gradient(90deg, rgba(0,0,0,${p.overlay / 100}), rgba(0,0,0,${p.overlay / 250}))` }} />
            <div className={`relative flex min-h-[26rem] flex-col p-8 md:p-12 ${p.overlay === undefined ? "justify-end" : "min-h-[30rem] justify-center"} ${center ? "items-center text-center" : ""}`} style={{ color: "#ffffff" }}>
              <Eyebrow text={p.eyebrow} />{h1}
              {p.body && <p className="mt-5 max-w-xl text-lg leading-relaxed opacity-90">{p.body}</p>}
              {btn}
            </div>
          </div>
        );
      }
      if (layout === "centered") {
        return (
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow text={p.eyebrow} />{h1}
            {p.body && <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed opacity-80">{p.body}</p>}
            {btn}
            {p.image && <img src={p.image} alt="" className="mt-12 aspect-[16/9] w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />}
          </div>
        );
      }
      return (
        <div className={`grid items-center gap-10 ${p.image ? "md:grid-cols-2" : ""} ${center ? "text-center" : ""}`}>
          <div className={center && !p.image ? "mx-auto max-w-2xl" : ""}>
            <Eyebrow text={p.eyebrow} />{h1}
            {p.body && <p className="mt-5 max-w-xl text-lg leading-relaxed opacity-80" style={center ? { marginInline: "auto" } : undefined}>{p.body}</p>}
            {btn}
          </div>
          {p.image && <img src={p.image} alt="" className="aspect-[4/3] w-full object-cover" style={{ borderRadius: "var(--site-radius)", objectPosition: pos }} />}
        </div>
      );
    }
    case "about":
      return (
        <div className={`grid gap-10 ${p.image ? "md:grid-cols-2" : ""} ${center ? "text-center" : ""}`}>
          <div className={center ? "mx-auto max-w-2xl" : "max-w-2xl"}>
            <Eyebrow text={p.eyebrow} />{p.heading && <H>{p.heading}</H>}
            {p.body && <p className="mt-5 whitespace-pre-line leading-relaxed opacity-80">{p.body}</p>}
          </div>
          {p.image && <img src={p.image} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />}
        </div>
      );
    case "products":
      return <div id="order" className={center ? "text-center" : ""}><Head p={p} center={center} /><div className="mt-8 text-left">{renderProducts({ heading: p.heading })}</div></div>;
    case "featured":
      return <div className={center ? "text-center" : ""}><Head p={p} size={0.85} center={center} /><div className="mt-8 text-left">{renderProducts({ featured: p.count ?? 3 })}</div></div>;
    case "services":
    case "testimonials":
    case "faq":
      return (
        <div className={center ? "text-center" : ""}>
          <Head p={p} center={center} />
          {s.type === "faq" ? (
            <div className="mx-auto mt-8 max-w-3xl divide-y text-left" style={{ borderColor: "color-mix(in srgb, currentColor 15%, transparent)" }}>
              {(p.items ?? []).map((it, i) => (
                <details key={i} className="group py-4"><summary className="cursor-pointer font-semibold">{it.title}</summary><p className="mt-2 text-sm opacity-80">{it.text}</p></details>
              ))}
            </div>
          ) : s.type === "services" && (p.items?.length ?? 0) === 4 ? (
            <div className="mt-10 grid gap-8 border-t pt-8 text-left sm:grid-cols-2 lg:grid-cols-4" style={{ borderColor: "color-mix(in srgb, currentColor 15%, transparent)" }}>
              {(p.items ?? []).map((it, i) => <div key={i}><p className="text-lg font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{it.title}</p><p className="mt-2 text-sm leading-relaxed opacity-75">{it.text}</p></div>)}
            </div>
          ) : <Items items={p.items ?? []} cols={s.type === "services" && (p.items?.length ?? 0) >= 3 ? 3 : 2} />}
        </div>
      );
    case "gallery":
      return (
        <div className={center ? "text-center" : ""}>
          {p.heading && <H>{p.heading}</H>}
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
            {(p.images ?? []).map((src, i) => <img key={i} src={src} alt="" loading="lazy" className="aspect-square w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />)}
            {(p.images ?? []).length === 0 && <p className="col-span-full text-sm opacity-60">Add photos to your gallery.</p>}
          </div>
        </div>
      );
    case "announcement":
      return <p className="text-center text-sm font-semibold tracking-wide">{p.body}</p>;
    case "portfolio":
      return (
        <div className={center ? "text-center" : ""}>
          <Head p={p} center={center} />
          {(p.items?.length ?? 0) > 0 ? (
            <div className="mt-8 grid gap-5 text-left md:grid-cols-3">
              {(p.images ?? []).map((src, i) => (
                <figure key={i}>
                  <img src={src} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />
                  {p.items?.[i] && <figcaption className="mt-3"><span className="block font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{p.items[i].title}</span><span className="mt-1 block text-[10px] uppercase tracking-[0.2em] opacity-65">{p.items[i].text}</span></figcaption>}
                </figure>
              ))}
            </div>
          ) : <div className="mt-8 grid gap-4 md:grid-cols-2">
            {(p.images ?? []).map((src, i) => <img key={i} src={src} alt="" loading="lazy" className={`w-full object-cover ${i % 3 === 0 ? "aspect-[4/5] md:row-span-2 md:h-full" : "aspect-[4/3]"}`} style={{ borderRadius: "var(--site-radius)" }} />)}
            {(p.images ?? []).length === 0 && <p className="col-span-full text-sm opacity-60">Add your best work.</p>}
          </div>}
        </div>
      );
    case "steps":
      return (
        <div className={center ? "text-center" : ""}>
          {p.heading && <H>{p.heading}</H>}
          <ol className="mt-8 grid gap-6 text-left sm:grid-cols-3">
            {(p.items ?? []).map((it, i) => (
              <li key={i}>
                <span className="flex h-10 w-10 items-center justify-center text-sm font-bold" style={{ background: "var(--site-accent)", color: "var(--site-accent-text)", borderRadius: "999px" }}>{i + 1}</span>
                <p className="mt-4 font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{it.title}</p>
                <p className="mt-1 text-sm leading-relaxed opacity-80">{it.text}</p>
              </li>
            ))}
          </ol>
        </div>
      );
    case "countdown":
      return (
        <div className={center ? "text-center" : ""}>
          {p.heading && <H>{p.heading}</H>}
          {p.body && <p className="mt-4 opacity-80">{p.body}</p>}
          <Countdown date={p.date} />
        </div>
      );
    case "promo":
      return <p className={`text-base font-semibold ${center ? "text-center" : ""}`}>{p.body}</p>;
    case "contact":
      return (
        <div className={center ? "text-center" : ""}>
          <Eyebrow text={p.eyebrow} />{p.heading && <H>{p.heading}</H>}
          {p.body && <p className="mt-4 max-w-xl opacity-80" style={center ? { marginInline: "auto" } : undefined}>{p.body}</p>}
          {p.cta && <span className="mt-6 inline-block border px-5 py-2.5 text-sm font-semibold" style={{ borderColor: "currentColor", borderRadius: "var(--site-radius)" }}>{p.cta}</span>}
          <div className="mt-6 space-y-1 text-sm">
            {p.email && <p>{p.email}</p>}
            {p.phone && <p>{p.phone}</p>}
            {store.location && <p className="opacity-70">{store.location}</p>}
          </div>
        </div>
      );
    case "hours":
      return (
        <div className={center ? "text-center" : ""}>
          {p.heading && <H size={0.8}>{p.heading}</H>}
          <p className="mt-4 whitespace-pre-line opacity-80">{p.body || store.hours || "Hours coming soon."}</p>
          {store.pickupInfo && <p className="mt-2 text-sm opacity-60">{store.pickupInfo}</p>}
        </div>
      );
    case "footer":
      return (
        <div className={`flex flex-col gap-2 text-sm sm:flex-row sm:justify-between ${center ? "items-center text-center sm:flex-col" : ""}`}>
          <span className="font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{store.name}</span>
          {nav.href && nav.footer.length > 0 && <NavLinks links={nav.footer} nav={nav} className="flex flex-wrap gap-x-4 gap-y-1" />}
          <span className="opacity-70">{p.body || `© ${new Date().getFullYear()} ${store.name}`}</span>
        </div>
      );
  }
};

const SiteRenderer = ({ showBranding = false, design, store, renderProducts, selectedId, onSelect, viewport = "desktop", pageSlug = null, pageHref, onNavigate }: Props) => {
  const navPages = siteNav(design);
  const nav: NavInfo = {
    header: [{ label: "Home", slug: null }, ...navPages.header.map((p) => ({ label: p.title, slug: p.slug }))],
    footer: navPages.footer.map((p) => ({ label: p.title, slug: p.slug })),
    href: pageHref, onNavigate, current: pageSlug,
  };
  const sections = pageSections(design, pageSlug, !!onSelect) ?? [];
  const t = design.theme;
  useFonts(t);
  const vars = siteThemeVars(t);
  const layout = t.layout ?? "essential";
  const L = LAYOUT[layout];
  const narrow = viewport !== "desktop";
  const vpClass = viewport === "mobile" ? "site-mobile" : viewport === "tablet" ? "site-tablet" : "";

  return (
    <div style={vars} className={`transition-colors duration-500 ${vpClass} ${L.root}`} data-site-layout={layout}>
      {sections.filter((s) => !s.hidden || onSelect).map((s) => {
        const editing = !!onSelect;
        return (
          <section
            key={s.id}
            style={{ ...bgStyle(s), opacity: s.hidden ? 0.35 : 1, borderColor: "color-mix(in srgb, var(--site-text) 14%, transparent)" }}
            className={`${s.type === "header" || s.type === "footer" || s.type === "announcement" ? (s.type === "announcement" ? "py-3" : "py-6") : PAD[s.style.spacing]} ${s.type === "header" ? L.header : s.type !== "footer" && s.type !== "announcement" && s.type !== "promo" && s.type !== "hero" ? L.section : ""} ${editing ? "relative cursor-pointer outline-offset-[-3px] hover:outline hover:outline-2 hover:outline-[var(--site-accent)]" : ""} ${selectedId === s.id ? "outline outline-[3px] outline-[var(--site-accent)]" : ""}`}
            data-section={s.type}
            onClick={editing ? (e) => { e.preventDefault(); onSelect!(s.id); } : undefined}
          >
            <div className={`mx-auto px-5 ${narrow ? "max-w-full" : `${WIDTH[t.contentWidth ?? "normal"]} md:px-8`}`}>
              <SectionBody s={s} store={store} renderProducts={renderProducts} nav={nav} />
            </div>
          </section>
        );
      })}
      {showBranding && (
        <p className="py-4 text-center text-xs opacity-60">
          <a href="/sites" className="hover:underline">Powered by Loumilab Sites</a>
        </p>
      )}
    </div>
  );
};

export default SiteRenderer;
