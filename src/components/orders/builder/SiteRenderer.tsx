import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Design, Section, Theme } from "@/lib/orders/builder/schema";
import { resolveBrand, type ElementField, type ElementTarget } from "@/lib/orders/builder/personalization";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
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
  logoSize?: number;
  logoAlign?: "left" | "center";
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
  onElementSelect?: (target: Omit<ElementTarget, "pageId">) => void;
  inlineTarget?: ElementTarget | null;
  onTextCommit?: (value: string) => void;
  onTextCancel?: () => void;
  viewport?: "desktop" | "tablet" | "mobile";
  /** Extra page to show (null/undefined = Home). */
  pageSlug?: string | null;
  /** Builds the link for a page (null = Home). Without it, page links are not shown. */
  pageHref?: (slug: string | null) => string;
  /** Editor: intercept page link clicks instead of navigating. */
  onNavigate?: (slug: string | null) => void;
}

const InlineMode = createContext<{ target?: ElementTarget | null; commit?: (v: string) => void; cancel?: () => void }>({});
const CurrentSection = createContext("");
function InlineText({ value, field }: { value?: string; field: ElementField }) {
  const inline = useContext(InlineMode), section = useContext(CurrentSection);
  const mobile = useIsMobile();
  const [text, setText] = useState(value ?? "");
  const active = inline.target?.sectionId === section && inline.target.field === field;
  useEffect(() => { if (active) setText(value ?? ""); }, [active]);
  if (!active) return <>{value}</>;
  const limit = field === "heading" ? 140 : field === "body" ? 2000 : field === "info" ? 160 : field === "eyebrow" || field === "tagline" ? 60 : field === "headerCta" ? 30 : 40;
  const controls = <span className="inline-block w-full rounded-xl border bg-[var(--site-bg)] p-2 text-[var(--site-text)]" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
    <textarea aria-label={`Edit ${field} text`} autoFocus value={text} maxLength={limit} rows={field === "body" ? 4 : 2} className="block w-full resize-y bg-transparent text-base leading-normal" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Escape") inline.cancel?.(); if ((e.ctrlKey || e.metaKey) && e.key === "Enter") inline.commit?.(text); }} />
    <span className="flex gap-2 text-xs leading-normal"><button type="button" className="min-h-10 rounded-lg border px-3" onClick={() => inline.commit?.(text)}>Apply text</button><button type="button" className="min-h-10 px-3" onClick={() => inline.cancel?.()}>Cancel text</button></span>
  </span>;
  return mobile ? <><span>{value}</span><Sheet open onOpenChange={v => !v && inline.cancel?.()}><SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl"><SheetHeader><SheetTitle>Edit {field}</SheetTitle><SheetDescription>Apply your text to the draft, or cancel to keep it unchanged.</SheetDescription></SheetHeader>{controls}</SheetContent></Sheet></> : controls;
}

const EditMode = createContext(false);
const fieldAttrs = (editing: boolean, field: ElementField, index?: number) => editing ? {
  "data-edit-field": field, "data-edit-index": index,
  tabIndex: 0, role: "button", "aria-label": `Edit ${field}${index === undefined ? "" : ` ${index + 1}`}`,
} : {};

function SiteImage({ src, alt = "", className, style, frame, index }: { src: string; alt?: string; className?: string; style?: CSSProperties; frame?: Section["props"]["imageFrame"]; index?: number }) {
  const editing = useContext(EditMode);
  const attrs = fieldAttrs(editing, index === undefined ? "image" : "images", index);
  const position = frame ? `${frame.x}% ${frame.y}%` : style?.objectPosition;
  const responsive = src.includes("/functions/v1/sites-media?path=") ? { srcSet: `${src}&width=600 600w, ${src}&width=2400 2400w`, sizes: "(max-width: 640px) 100vw, 60vw" } : {};
  if (!frame || frame.zoom === 1) return <img {...attrs} {...responsive} src={src} alt={alt} loading="lazy" className={className} style={{ ...style, objectPosition: position }} />;
  return <span {...attrs} className={`${className} block overflow-hidden`} style={style}><img {...responsive} src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: position, transform: `scale(${frame.zoom})`, transformOrigin: position }} /></span>;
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
  <h2 {...fieldAttrs(useContext(EditMode), "heading")} className="font-semibold leading-[1.05] tracking-tight" style={{ color: "inherit", fontFamily: "var(--site-heading)", fontSize: `calc(clamp(1.8rem, 4vw, 2.8rem) * var(--site-hscale) * ${size})` }}>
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

const Eyebrow = ({ text }: { text?: string }) => { const editing = useContext(EditMode); return text ? <p {...fieldAttrs(editing, "eyebrow")} className="mb-4 text-xs font-medium uppercase tracking-[0.28em] opacity-75"><InlineText value={text} field="eyebrow" /></p> : null; };

/** Eyebrow, heading and an optional "View all" link on the right. */
const Head = ({ p, size, center }: { p: Section["props"]; size?: number; center?: boolean }) => {
  const editing = useContext(EditMode);
  if (!p.heading && !p.eyebrow) return null;
  return (
    <div className={`flex flex-wrap items-end gap-4 ${center ? "justify-center text-center" : "justify-between"}`}>
      <div><Eyebrow text={p.eyebrow} />{p.heading && <H size={size}><InlineText value={p.heading} field="heading" /></H>}</div>
      {p.linkLabel && !center && <span {...fieldAttrs(editing, "linkLabel")} className="text-sm font-medium underline-offset-4 hover:underline"><InlineText value={p.linkLabel} field="linkLabel" /> →</span>}
    </div>
  );
};

const FOCUS: Record<string, string> = { center: "center", top: "center top", bottom: "center bottom", left: "left center", right: "right center" };

const SectionBody = ({ s, store, renderProducts, nav }: { s: Section; store: SiteStoreInfo; renderProducts: Props["renderProducts"]; nav: NavInfo }) => {
  const editing = useContext(EditMode);
  const attrs = (field: ElementField, index?: number) => fieldAttrs(editing, field, index);
  const p = s.props;
  const center = s.style.align === "center";
  switch (s.type) {
    case "header":
      return (
        <div className={`flex flex-wrap items-center gap-3 ${center || store.logoAlign === "center" ? "justify-center" : ""}`}>
          {store.logoUrl ? <img {...attrs("logo")} src={store.logoUrl} alt={`${store.name} logo`} className={store.logoSize ? "max-w-[180px] shrink-0 object-contain" : "h-10 w-10 object-cover"} style={{ borderRadius: "var(--site-radius)", ...(store.logoSize ? { height: store.logoSize, width: "auto" } : {}) }} />
            : store.monogram === "" ? null : <span className="flex h-10 w-10 items-center justify-center text-sm font-bold" style={{ background: "var(--site-accent)", color: "var(--site-accent-text)", borderRadius: "var(--site-radius)" }}>{store.monogram ?? store.name.slice(0, 2).toUpperCase()}</span>}
          <span className="leading-tight"><span {...attrs("logo")} className="block text-lg font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{store.name}</span>
            {p.tagline && <span {...attrs("tagline")} className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.24em] opacity-70"><InlineText value={p.tagline} field="tagline" /></span>}</span>
          {nav.href && nav.header.length > 1 && <NavLinks links={nav.header} nav={nav} className="site-nav ml-auto flex flex-wrap justify-end gap-x-5 gap-y-1 text-sm" />}
          {p.headerCta && <span {...attrs("headerCta")} className={`${nav.href && nav.header.length > 1 ? "" : "ml-auto"} px-4 py-2 text-xs font-semibold`} style={siteButtonStyle}><InlineText value={p.headerCta} field="headerCta" /></span>}
        </div>
      );
    case "hero": {
      const layout = p.layout ?? (center && !p.image ? "centered" : "split");
      const btn = (p.cta || p.cta2 || p.info) && (
        <>
          {(p.cta || p.cta2) && <div className={`mt-8 flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
            {p.cta && <a {...attrs("cta")} href="#order" className="inline-block w-fit px-6 py-3 text-sm font-semibold" style={layout === "full" ? { border: "1px solid #ffffff", color: "#ffffff", borderRadius: "var(--site-radius)" } : siteButtonStyle}><InlineText value={p.cta} field="cta" /></a>}
            {p.cta2 && <a {...attrs("cta2")} href="#order" className="inline-block w-fit border px-6 py-3 text-sm font-semibold" style={{ borderColor: "currentColor", borderRadius: "var(--site-btn-radius, var(--site-radius))" }}><InlineText value={p.cta2} field="cta2" /></a>}
          </div>}
          {p.info && <p {...attrs("info")} className="mt-6 text-sm opacity-80"><InlineText value={p.info} field="info" /></p>}
        </>
      );
      const pos = FOCUS[p.focus ?? "center"];
      const h1 = <h1 {...attrs("heading")} className="font-semibold leading-[1.02] tracking-tight" style={{ color: "inherit", fontFamily: "var(--site-heading)", fontSize: "calc(clamp(2.4rem, 6vw, 4.2rem) * var(--site-hscale))" }}><InlineText value={p.heading || store.name} field="heading" /></h1>;
      if (layout === "full") {
        return (
          <div className="relative -mx-5 overflow-hidden md:-mx-8" style={{ borderRadius: "var(--site-radius)" }}>
            {p.image && <SiteImage src={p.image} alt={p.imageAlt} frame={p.imageFrame} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: pos }} />}
            <div className="absolute inset-0" style={{ background: p.overlay === undefined ? "linear-gradient(180deg, rgba(0,0,0,0.15), rgba(0,0,0,0.6))" : `linear-gradient(90deg, rgba(0,0,0,${p.overlay / 100}), rgba(0,0,0,${p.overlay / 250}))` }} />
            <div className={`relative flex min-h-[26rem] flex-col p-8 md:p-12 ${p.overlay === undefined ? "justify-end" : "min-h-[30rem] justify-center"} ${center ? "items-center text-center" : ""}`} style={{ color: "#ffffff" }}>
              <Eyebrow text={p.eyebrow} />{h1}
              {p.body && <p {...attrs("body")} className="mt-5 max-w-xl text-lg leading-relaxed opacity-90"><InlineText value={p.body} field="body" /></p>}
              {btn}
            </div>
          </div>
        );
      }
      if (layout === "centered") {
        return (
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow text={p.eyebrow} />{h1}
            {p.body && <p {...attrs("body")} className="mx-auto mt-5 max-w-xl text-lg leading-relaxed opacity-80"><InlineText value={p.body} field="body" /></p>}
            {btn}
            {p.image && <SiteImage src={p.image} alt={p.imageAlt} frame={p.imageFrame} className="mt-12 aspect-[16/9] w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />}
          </div>
        );
      }
      return (
        <div className={`grid items-center gap-10 ${p.image ? "md:grid-cols-2" : ""} ${center ? "text-center" : ""}`}>
          <div className={center && !p.image ? "mx-auto max-w-2xl" : ""}>
            <Eyebrow text={p.eyebrow} />{h1}
            {p.body && <p {...attrs("body")} className="mt-5 max-w-xl text-lg leading-relaxed opacity-80" style={center ? { marginInline: "auto" } : undefined}><InlineText value={p.body} field="body" /></p>}
            {btn}
          </div>
          {p.image && <SiteImage src={p.image} alt={p.imageAlt} frame={p.imageFrame} className="aspect-[4/3] w-full object-cover" style={{ borderRadius: "var(--site-radius)", objectPosition: pos }} />}
        </div>
      );
    }
    case "about":
      return (
        <div className={`grid gap-10 ${p.image ? "md:grid-cols-2" : ""} ${center ? "text-center" : ""}`}>
          <div className={center ? "mx-auto max-w-2xl" : "max-w-2xl"}>
            <Eyebrow text={p.eyebrow} />{p.heading && <H><InlineText value={p.heading} field="heading" /></H>}
            {p.body && <p {...attrs("body")} className="mt-5 whitespace-pre-line leading-relaxed opacity-80"><InlineText value={p.body} field="body" /></p>}
          </div>
          {p.image && <SiteImage src={p.image} alt={p.imageAlt} frame={p.imageFrame} className="aspect-[4/3] w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />}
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
          {p.heading && <H><InlineText value={p.heading} field="heading" /></H>}
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
            {(p.images ?? []).map((src, i) => <SiteImage key={i} src={src} alt={p.imageAlts?.[i]} index={i} frame={p.imageFrame} className="aspect-square w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />)}
            {(p.images ?? []).length === 0 && <p className="col-span-full text-sm opacity-60">Add photos to your gallery.</p>}
          </div>
        </div>
      );
    case "announcement":
      return <p {...attrs("body")} className="text-center text-sm font-semibold tracking-wide"><InlineText value={p.body} field="body" /></p>;
    case "portfolio":
      return (
        <div className={center ? "text-center" : ""}>
          <Head p={p} center={center} />
          {(p.items?.length ?? 0) > 0 ? (
            <div className="mt-8 grid gap-5 text-left md:grid-cols-3">
              {(p.images ?? []).map((src, i) => (
                <figure key={i}>
                  <SiteImage src={src} alt={p.imageAlts?.[i]} index={i} frame={p.imageFrame} className="aspect-[16/10] w-full object-cover" style={{ borderRadius: "var(--site-radius)" }} />
                  {p.items?.[i] && <figcaption className="mt-3"><span className="block font-semibold" style={{ fontFamily: "var(--site-heading)" }}>{p.items[i].title}</span><span className="mt-1 block text-[10px] uppercase tracking-[0.2em] opacity-65">{p.items[i].text}</span></figcaption>}
                </figure>
              ))}
            </div>
          ) : <div className="mt-8 grid gap-4 md:grid-cols-2">
            {(p.images ?? []).map((src, i) => <SiteImage key={i} src={src} alt={p.imageAlts?.[i]} index={i} frame={p.imageFrame} className={`w-full object-cover ${i % 3 === 0 ? "aspect-[4/5] md:row-span-2 md:h-full" : "aspect-[4/3]"}`} style={{ borderRadius: "var(--site-radius)" }} />)}
            {(p.images ?? []).length === 0 && <p className="col-span-full text-sm opacity-60">Add your best work.</p>}
          </div>}
        </div>
      );
    case "steps":
      return (
        <div className={center ? "text-center" : ""}>
          {p.heading && <H><InlineText value={p.heading} field="heading" /></H>}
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
          {p.heading && <H><InlineText value={p.heading} field="heading" /></H>}
          {p.body && <p {...attrs("body")} className="mt-4 opacity-80"><InlineText value={p.body} field="body" /></p>}
          <Countdown date={p.date} />
        </div>
      );
    case "promo":
      return <p {...attrs("body")} className={`text-base font-semibold ${center ? "text-center" : ""}`}><InlineText value={p.body} field="body" /></p>;
    case "contact":
      return (
        <div className={center ? "text-center" : ""}>
          <Eyebrow text={p.eyebrow} />{p.heading && <H><InlineText value={p.heading} field="heading" /></H>}
          {p.body && <p {...attrs("body")} className="mt-4 max-w-xl opacity-80" style={center ? { marginInline: "auto" } : undefined}><InlineText value={p.body} field="body" /></p>}
          {p.cta && <span {...attrs("cta")} className="mt-6 inline-block border px-5 py-2.5 text-sm font-semibold" style={{ borderColor: "currentColor", borderRadius: "var(--site-radius)" }}><InlineText value={p.cta} field="cta" /></span>}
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
          {p.heading && <H size={0.8}><InlineText value={p.heading} field="heading" /></H>}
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

const SiteRenderer = ({ showBranding = false, design, store, renderProducts, selectedId, onSelect, onElementSelect, inlineTarget, onTextCommit, onTextCancel, viewport = "desktop", pageSlug = null, pageHref, onNavigate }: Props) => {
  store = resolveBrand(design, store);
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
    <InlineMode.Provider value={{ target: inlineTarget, commit: onTextCommit, cancel: onTextCancel }}><EditMode.Provider value={!!onSelect}><div style={vars} className={`transition-colors duration-500 ${vpClass} ${L.root}`} data-site-layout={layout}>
      {sections.filter((s) => !s.hidden || onSelect).map((s) => {
        const editing = !!onSelect;
        return (
          <section
            key={s.id}
            style={{ ...bgStyle(s), opacity: s.hidden ? 0.35 : 1, borderColor: "color-mix(in srgb, var(--site-text) 14%, transparent)" }}
            className={`${s.type === "header" || s.type === "footer" || s.type === "announcement" ? (s.type === "announcement" ? "py-3" : "py-6") : PAD[s.style.spacing]} ${s.type === "header" ? L.header : s.type !== "footer" && s.type !== "announcement" && s.type !== "promo" && s.type !== "hero" ? L.section : ""} ${editing ? "relative cursor-pointer outline-offset-[-3px] hover:outline hover:outline-2 hover:outline-[var(--site-accent)]" : ""} ${selectedId === s.id ? "outline outline-[3px] outline-[var(--site-accent)]" : ""}`}
            data-section={s.type}
            onClick={editing ? (e) => { e.preventDefault(); const el = (e.target as HTMLElement).closest<HTMLElement>("[data-edit-field]");
              if (el && onElementSelect) onElementSelect({ sectionId: s.id, field: el.dataset.editField as ElementField, ...(el.dataset.editIndex !== undefined ? { index: Number(el.dataset.editIndex) } : {}) });
              else onSelect!(s.id);
            } : undefined}
            onKeyDown={editing ? (e) => { if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).hasAttribute("data-edit-field")) { e.preventDefault(); e.stopPropagation(); (e.target as HTMLElement).click(); } } : undefined}
          >
            <div className={`mx-auto px-5 ${narrow ? "max-w-full" : `${WIDTH[t.contentWidth ?? "normal"]} md:px-8`}`}>
              <CurrentSection.Provider value={s.id}><SectionBody s={s} store={store} renderProducts={renderProducts} nav={nav} /></CurrentSection.Provider>
            </div>
          </section>
        );
      })}
      {showBranding && (
        <p className="py-4 text-center text-xs opacity-60">
          <a href="/sites" className="hover:underline">Powered by Loumilab Sites</a>
        </p>
      )}
    </div></EditMode.Provider></InlineMode.Provider>
  );
};

export default SiteRenderer;
