import type { Design, HeroLayout, Section, SiteLayout, Theme } from "./schema";

/**
 * The six Loumilab Sites themes. A theme sets colors, type and structure
 * (header treatment, hero layout, section rhythm and alignment). Applying one
 * keeps every section's words, photos and order — only presentation changes.
 */
export interface SiteThemeInfo {
  key: SiteLayout;
  name: string;
  summary: string;
  bestFor: string;
  hero: HeroLayout;
  align: Section["style"]["align"];
  theme: Theme;
}

export const SITE_THEMES: SiteThemeInfo[] = [
  { key: "essential", name: "Essential", summary: "Clean and balanced. Works for almost anything.", bestFor: "Any small business", hero: "split", align: "left",
    theme: { layout: "essential", background: "#ffffff", surface: "#f2f2f0", text: "#151515", muted: "#6c6c68", accent: "#151515", accentText: "#ffffff", headingFont: "Manrope", bodyFont: "DM Sans", radius: "soft", headingScale: "md", buttonStyle: "solid", contentWidth: "normal" } },
  { key: "editorial", name: "Editorial", summary: "Magazine rhythm with fine rules and elegant serif type.", bestFor: "Writers, boutiques, consultants", hero: "centered", align: "left",
    theme: { layout: "editorial", background: "#f7f1e8", surface: "#ede2d2", text: "#2c241c", muted: "#7d6e5e", accent: "#8a4b2a", accentText: "#ffffff", headingFont: "Cormorant Garamond", bodyFont: "Work Sans", radius: "none", headingScale: "lg", buttonStyle: "outline", contentWidth: "narrow" } },
  { key: "studio", name: "Studio", summary: "Image-led, wide and quiet, so the work speaks.", bestFor: "Photographers, artists, makers", hero: "full", align: "left",
    theme: { layout: "studio", background: "#0f0f0f", surface: "#1a1a1a", text: "#f2f0eb", muted: "#a3a09a", accent: "#f2f0eb", accentText: "#0f0f0f", headingFont: "Syne", bodyFont: "Space Grotesk", radius: "none", headingScale: "md", buttonStyle: "outline", contentWidth: "wide" } },
  { key: "local", name: "Local", summary: "Friendly and practical, with hours and contact up front.", bestFor: "Restaurants, shops, home services", hero: "split", align: "left",
    theme: { layout: "local", background: "#f5f7f2", surface: "#e3eadb", text: "#17251a", muted: "#5c6b5e", accent: "#2f6b3a", accentText: "#ffffff", headingFont: "Outfit", bodyFont: "Manrope", radius: "round", headingScale: "md", buttonStyle: "pill", contentWidth: "normal" } },
  { key: "signature", name: "Signature", summary: "Centered, refined and calm, with generous space.", bestFor: "Salons, bakeries, events", hero: "centered", align: "center",
    theme: { layout: "signature", background: "#fbf6f1", surface: "#f4e6e1", text: "#3b2a2a", muted: "#8a6f6b", accent: "#9c5b4a", accentText: "#ffffff", headingFont: "Playfair Display", bodyFont: "DM Sans", radius: "soft", headingScale: "lg", buttonStyle: "pill", contentWidth: "narrow" } },
  { key: "expressive", name: "Expressive", summary: "Big type, bold color blocks and strong contrast.", bestFor: "Brands, streetwear, creators", hero: "full", align: "left",
    theme: { layout: "expressive", background: "#fff4e0", surface: "#ffe2b3", text: "#1d1408", muted: "#6e5a3e", accent: "#e2471b", accentText: "#ffffff", headingFont: "DM Serif Display", bodyFont: "Outfit", radius: "round", headingScale: "lg", buttonStyle: "solid", contentWidth: "wide" } },
];

export const findSiteTheme = (key?: string) => SITE_THEMES.find((t) => t.key === key) ?? SITE_THEMES[0];

/** Switch theme without touching content: props, order and visibility are kept. */
export const applySiteTheme = (d: Design, key: SiteLayout): Design => {
  const th = findSiteTheme(key);
  return {
    ...d,
    theme: { ...th.theme },
    sections: d.sections.map((s) => {
      const style = { ...s.style, align: s.type === "header" || s.type === "footer" || s.type === "promo" || s.type === "announcement" ? s.style.align : th.align };
      return s.type === "hero" ? { ...s, style, props: { ...s.props, layout: th.hero } } : { ...s, style };
    }),
  };
};
