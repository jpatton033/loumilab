import { SCHEMA_VERSION, validateDesign, newSectionId, type Design, type HeroLayout, type Section, type SectionStyle, type SectionType, type SitePage, type Theme } from "./schema";
import { findTemplate, templateForIndustry } from "./templates";
import atelierHero from "@/assets/sites/editorial/atelier-hero.webp.asset.json";
import atelierPhoto1 from "@/assets/sites/editorial/atelier-photo-1.webp.asset.json";
import atelierPhoto2 from "@/assets/sites/editorial/atelier-photo-2.webp.asset.json";
import atelierPhoto3 from "@/assets/sites/editorial/atelier-photo-3.webp.asset.json";
import bloomHero from "@/assets/sites/editorial/bloom-hero.webp.asset.json";
import bloomPhoto1 from "@/assets/sites/editorial/bloom-photo-1.webp.asset.json";
import bloomPhoto2 from "@/assets/sites/editorial/bloom-photo-2.webp.asset.json";
import bloomPhoto3 from "@/assets/sites/editorial/bloom-photo-3.webp.asset.json";
import formHero from "@/assets/sites/editorial/form-hero.webp.asset.json";
import formPhoto1 from "@/assets/sites/editorial/form-photo-1.webp.asset.json";
import formPhoto2 from "@/assets/sites/editorial/form-photo-2.webp.asset.json";
import gatherHero from "@/assets/sites/editorial/gather-hero.webp.asset.json";
import gatherPhoto1 from "@/assets/sites/editorial/gather-photo-1.webp.asset.json";
import gatherPhoto2 from "@/assets/sites/editorial/gather-photo-2.webp.asset.json";
import gatherPhoto3 from "@/assets/sites/editorial/gather-photo-3.webp.asset.json";
import cake from "@/assets/orders/bake-cake.jpg";
import cupcakes from "@/assets/orders/bake-cupcakes.jpg";
import cookies from "@/assets/orders/bake-cookies.jpg";
import bakeryCounter from "@/assets/orders/showcase/bakery-counter.jpg";
import salonHero from "@/assets/orders/showcase/salon-stylist.jpg";
import braids from "@/assets/orders/svc-salon-braids.jpg";
import silk from "@/assets/orders/svc-salon-silk.jpg";
import cut from "@/assets/orders/svc-salon-cut.jpg";
import veridianHeroImg from "@/assets/sites-samples/veridian-hero.webp.asset.json";
import veridianSweaterImg from "@/assets/sites-samples/veridian-sweater.webp.asset.json";
import veridianShirtImg from "@/assets/sites-samples/veridian-shirt.webp.asset.json";
import veridianTrouserImg from "@/assets/sites-samples/veridian-trouser.webp.asset.json";
import veridianBagImg from "@/assets/sites-samples/veridian-bag.webp.asset.json";
import avaraHeroImg from "@/assets/sites-samples/avara-hero.webp.asset.json";
import avaraSweaterImg from "@/assets/sites-samples/avara-sweater.webp.asset.json";
import avaraCoatImg from "@/assets/sites-samples/avara-coat.webp.asset.json";
import avaraToteImg from "@/assets/sites-samples/avara-tote.webp.asset.json";
import avaraScarfImg from "@/assets/sites-samples/avara-scarf.webp.asset.json";
import hearthHeroImg from "@/assets/sites-samples/hearth-hero.webp.asset.json";
import hearthSalmonImg from "@/assets/sites-samples/hearth-salmon.webp.asset.json";
import hearthRigatoniImg from "@/assets/sites-samples/hearth-rigatoni.webp.asset.json";
import hearthSteakImg from "@/assets/sites-samples/hearth-steak.webp.asset.json";
import hearthPizzaImg from "@/assets/sites-samples/hearth-pizza.webp.asset.json";
import northlineHeroImg from "@/assets/sites-samples/northline-hero.webp.asset.json";
import northlineRidgeImg from "@/assets/sites-samples/northline-ridge.webp.asset.json";
import northlineMapleImg from "@/assets/sites-samples/northline-maple.webp.asset.json";
import northlineGroveImg from "@/assets/sites-samples/northline-grove.webp.asset.json";
import elaraHeroImg from "@/assets/sites-samples/elara-hero.webp.asset.json";
import elaraHighlandsImg from "@/assets/sites-samples/elara-highlands.webp.asset.json";
import elaraPeopleImg from "@/assets/sites-samples/elara-people.webp.asset.json";
import elaraFragmentsImg from "@/assets/sites-samples/elara-fragments.webp.asset.json";

/**
 * One design system for the public preview, the showcase and the merchant builder.
 * Everything here returns plain Design/Theme data that the builder edits and the
 * live store renders, so a look made before sign-up can be published unchanged.
 */

export interface StylePreset { key: "editorial" | "bold" | "minimal"; name: string; summary: string; theme: Theme; hero: HeroLayout }

export const STYLE_PRESETS: StylePreset[] = [
  { key: "editorial", name: "Editorial", summary: "Warm neutrals, elegant serif, generous space.", hero: "split",
    theme: { background: "#f7f1e8", surface: "#ede2d2", text: "#2c241c", muted: "#7d6e5e", accent: "#8a4b2a", accentText: "#ffffff", headingFont: "Cormorant Garamond", bodyFont: "DM Sans", radius: "soft", headingScale: "lg", buttonStyle: "solid", contentWidth: "normal" } },
  { key: "bold", name: "Bold", summary: "Deep black, strong type, high contrast.", hero: "full",
    theme: { background: "#0e0e0e", surface: "#1c1c1c", text: "#f5f5f2", muted: "#a5a5a0", accent: "#f2f2ee", accentText: "#0e0e0e", headingFont: "Syne", bodyFont: "Space Grotesk", radius: "none", headingScale: "lg", buttonStyle: "solid", contentWidth: "wide" } },
  { key: "minimal", name: "Minimal", summary: "Light, restrained and simple.", hero: "centered",
    theme: { background: "#ffffff", surface: "#f2f2f0", text: "#151515", muted: "#6c6c68", accent: "#151515", accentText: "#ffffff", headingFont: "Manrope", bodyFont: "Manrope", radius: "soft", headingScale: "md", buttonStyle: "pill", contentWidth: "narrow" } },
];

export interface Palette { key: string; name: string; colors: Pick<Theme, "background" | "surface" | "text" | "muted" | "accent" | "accentText"> }

export const PALETTES: Palette[] = [
  { key: "cream", name: "Cream & cocoa", colors: { background: "#f7f1e8", surface: "#ede2d2", text: "#2c241c", muted: "#7d6e5e", accent: "#8a4b2a", accentText: "#ffffff" } },
  { key: "blush", name: "Blush", colors: { background: "#fbf6f1", surface: "#f4e6e1", text: "#3b2a2a", muted: "#8a6f6b", accent: "#c76b80", accentText: "#ffffff" } },
  { key: "forest", name: "Forest", colors: { background: "#f5f7f2", surface: "#e3eadb", text: "#17251a", muted: "#5c6b5e", accent: "#2f6b3a", accentText: "#ffffff" } },
  { key: "night", name: "Night", colors: { background: "#0e0e0e", surface: "#1c1c1c", text: "#f5f5f2", muted: "#a5a5a0", accent: "#e0913d", accentText: "#0e0e0e" } },
  { key: "ocean", name: "Harbor", colors: { background: "#f3f6f8", surface: "#dfe8ee", text: "#13232f", muted: "#5a6b78", accent: "#1f5e8a", accentText: "#ffffff" } },
  { key: "mono", name: "Monochrome", colors: { background: "#ffffff", surface: "#f2f2f0", text: "#151515", muted: "#6c6c68", accent: "#151515", accentText: "#ffffff" } },
];

export interface FontPair { key: string; name: string; heading: Theme["headingFont"]; body: Theme["bodyFont"] }

export const FONT_PAIRS: FontPair[] = [
  { key: "modern", name: "Modern Sans", heading: "Manrope", body: "DM Sans" },
  { key: "editorial", name: "Editorial Serif", heading: "Cormorant Garamond", body: "Work Sans" },
  { key: "bold", name: "Bold Contemporary", heading: "Syne", body: "Space Grotesk" },
  { key: "classic", name: "Classic", heading: "Playfair Display", body: "Outfit" },
];

export const HERO_LAYOUT_LABELS: Record<HeroLayout, string> = { split: "Split image & text", full: "Full-width image", centered: "Centered editorial" };

export const ARRANGEMENTS = [
  { key: "shop", name: "Shop first", order: ["hero", "featured", "products", "about", "services", "gallery", "testimonials", "faq", "hours", "contact"] },
  { key: "story", name: "Story first", order: ["hero", "about", "gallery", "featured", "products", "services", "testimonials", "faq", "hours", "contact"] },
  { key: "service", name: "Services first", order: ["hero", "services", "testimonials", "products", "featured", "about", "faq", "hours", "contact", "gallery"] },
] as const satisfies readonly { key: string; name: string; order: readonly SectionType[] }[];

export const applyStyle = (d: Design, p: StylePreset): Design => ({ ...d, theme: { ...p.theme }, sections: setHeroLayout(d, p.hero).sections });
export const applyPalette = (d: Design, p: Palette): Design => ({ ...d, theme: { ...d.theme, ...p.colors } });
export const applyFontPair = (d: Design, f: FontPair): Design => ({ ...d, theme: { ...d.theme, headingFont: f.heading, bodyFont: f.body } });
export const setHeroLayout = (d: Design, layout: HeroLayout): Design => ({
  ...d, sections: d.sections.map((s) => (s.type === "hero" ? { ...s, props: { ...s.props, layout } } : s)),
});
export const heroLayoutOf = (d: Design): HeroLayout => d.sections.find((s) => s.type === "hero")?.props.layout ?? "split";

/** Reorders sections by type; header stays first, footer last, unknown types keep their place at the end. */
export const arrange = (d: Design, order: readonly SectionType[]): Design => {
  const rank = (s: Section) => (s.type === "header" ? -1 : s.type === "footer" ? 999 : (order.indexOf(s.type) + 1 || 500));
  return { ...d, sections: [...d.sections].map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i).map((x) => x.s) };
};

/** Sets an accent color, choosing readable text on top of it. */
export const readableOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#111111" : "#ffffff";
};

// ---------- Showcase: six distinct websites, all plain designs ----------

const st = (s: Partial<SectionStyle> = {}): SectionStyle => ({ background: "base", align: "left", spacing: "normal", ...s });
const sec = (type: SectionType, props: Section["props"] = {}, style: Partial<SectionStyle> = {}): Section => ({ id: newSectionId(type), type, props, style: st(style) });

export interface ShowcaseSite {
  key: string; label: string; storeName: string; template: string; design: () => Design; products: SampleProduct[];
  store?: { monogram?: string; hours?: string; pickupInfo?: string; location?: string };
}
export interface SampleProduct {
  id: string; name: string; price: string; image?: string;
  /** Sample-only merchandising details; live merchant cards keep their own data. */
  category?: string; description?: string; action?: string;
}

const p = (name: string, price: string, image?: string, details: Pick<SampleProduct, "category" | "description" | "action"> = {}): SampleProduct => ({ id: name, name, price, image, ...details });
const samplePage = (slug: string, title: string, kind: SitePage["kind"], sections: Section[]): SitePage => ({ id: `page-${slug}`, slug, title, kind, sections });

export const SHOWCASE: ShowcaseSite[] = [
  { key: "bakery", label: "Modern bakery", storeName: "Mae's Bakehouse", template: "bakery",
    products: [p("Celebration cake", "$48", cake), p("Cupcakes, dozen", "$30", cupcakes), p("Cookie box", "$18", cookies)],
    design: () => ({ version: SCHEMA_VERSION, template: "bakery",
      theme: { background: "#f7f1e8", surface: "#ede2d2", text: "#2c241c", muted: "#7d6e5e", accent: "#8a4b2a", accentText: "#ffffff", headingFont: "Cormorant Garamond", bodyFont: "DM Sans", radius: "soft", headingScale: "lg", buttonStyle: "solid", contentWidth: "normal" },
      sections: [sec("header", {}, { align: "center" }), sec("hero", { heading: "Baked this morning, for you", body: "Custom cakes and small-batch treats for pickup.", cta: "Start your order", image: bakeryCounter, layout: "split" }, { spacing: "airy" }),
        sec("featured", { heading: "This week", count: 3 }, { background: "surface" }), sec("products", { heading: "Order online" }), sec("footer", {}, { background: "inverse" })] }) },
  { key: "streetwear", label: "Refined essentials", storeName: "VERIDIAN", template: "retail",
    store: { monogram: "", location: "Portland, Oregon" },
    products: [
      p("Ribbed Crew Sweater", "$128.00", veridianSweaterImg.url, { category: "Apparel" }),
      p("Relaxed Linen Shirt", "$118.00", veridianShirtImg.url, { category: "Apparel" }),
      p("Wide Leg Trouser", "$148.00", veridianTrouserImg.url, { category: "Apparel" }),
      p("Leather Shoulder Bag", "$198.00", veridianBagImg.url, { category: "Accessories" }),
    ],
    design: () => ({ version: SCHEMA_VERSION, template: "retail",
      theme: { layout: "essential", background: "#f1ede6", surface: "#e7e1d7", text: "#1b1a17", muted: "#6f6a61", accent: "#1b1a17", accentText: "#f6f3ee", headingFont: "Newsreader", bodyFont: "Newsreader", radius: "none", headingScale: "lg", buttonStyle: "solid", contentWidth: "wide" },
      sections: [sec("announcement", { body: "Free shipping on orders $100+" }, { background: "inverse", spacing: "compact" }), sec("header"),
        sec("hero", { eyebrow: "The Essentials", heading: "Refined pieces for everyday life.", body: "A curated collection of modern essentials crafted for style, function and longevity.", cta: "Shop the Collection →", image: veridianHeroImg.url, layout: "split" }, { background: "surface", spacing: "compact" }),
        sec("products", { heading: "New Arrivals", linkLabel: "View All" }, { spacing: "compact" }),
        sec("about", { eyebrow: "Our approach", heading: "Fewer, better things.", body: "Natural fibers, honest construction and pieces designed to be worn for years, not seasons." }, { background: "surface", spacing: "compact" }),
        sec("footer", { body: "Veridian · Thoughtful essentials" }, { background: "inverse" })],
      pages: [
        samplePage("journal", "Journal", "about", [sec("about", { heading: "Journal", body: "Notes on materials, care and the makers behind each collection." })]),
        samplePage("contact", "Contact", "contact", [sec("contact", { heading: "Customer care", body: "Sizing, orders and returns.", email: "care@veridian.example" })]),
      ] }) },
  { key: "fashion", label: "Fashion collection", storeName: "Avara", template: "retail",
    store: { monogram: "", location: "Los Angeles, California" },
    products: [
      p("Ridge Knit Sweater", "$128.00", avaraSweaterImg.url),
      p("Haven Wool Coat", "$298.00", avaraCoatImg.url),
      p("Vale Leather Tote", "$198.00", avaraToteImg.url),
      p("Linden Wool Scarf", "$86.00", avaraScarfImg.url),
    ],
    design: () => ({ version: SCHEMA_VERSION, template: "retail",
      theme: { layout: "essential", background: "#f1ece6", surface: "#e6ddd2", text: "#1d1915", muted: "#6e655b", accent: "#1d1915", accentText: "#f6f1ea", headingFont: "Newsreader", bodyFont: "Outfit", radius: "none", headingScale: "lg", buttonStyle: "outline", contentWidth: "wide" },
      sections: [sec("header"),
        sec("hero", { eyebrow: "New Collection", heading: "The Autumn Drop", body: "Refined essentials for the season ahead.", cta: "Shop the Collection →", image: avaraHeroImg.url, layout: "full", overlay: 55, focus: "right" }, { spacing: "compact" }),
        sec("products", { heading: "Featured", linkLabel: "View All Products" }, { spacing: "compact" }),
        sec("footer", { body: "Avara · Los Angeles" }, { background: "inverse" })],
      pages: [
        samplePage("collections", "Collections", "custom", [sec("about", { heading: "Collections", body: "Autumn knitwear, outerwear and leather goods in small runs." })]),
        samplePage("about", "About", "about", [sec("about", { heading: "About Avara", body: "Quiet, considered clothing made to be lived in." })]),
      ] }) },
  { key: "catering", label: "Kitchen & market", storeName: "Hearth & Grain", template: "food",
    store: { monogram: "", location: "123 Maple Avenue, Rivermere", hours: "Open daily · 11:00 AM – 9:00 PM" },
    products: [
      p("Herb-Crusted Salmon", "$26.00", hearthSalmonImg.url, { description: "Atlantic salmon, seasonal greens, lemon herb butter", action: "+" }),
      p("Roasted Tomato Rigatoni", "$19.00", hearthRigatoniImg.url, { description: "Slow-roasted tomatoes, garlic, basil, Parmesan", action: "+" }),
      p("Grilled Flat Iron", "$28.00", hearthSteakImg.url, { description: "Herb-marinated, roasted potatoes, chimichurri", action: "+" }),
      p("Margherita Pizza", "$18.00", hearthPizzaImg.url, { description: "San Marzano tomatoes, fresh mozzarella, basil, olive oil", action: "+" }),
    ],
    design: () => ({ version: SCHEMA_VERSION, template: "food",
      theme: { layout: "essential", background: "#f8f2ea", surface: "#f1e7da", text: "#2a1d16", muted: "#7a685a", accent: "#a2421f", accentText: "#fff8f1", headingFont: "Libre Baskerville", bodyFont: "Newsreader", radius: "soft", headingScale: "md", buttonStyle: "solid", contentWidth: "wide" },
      sections: [sec("header", { tagline: "Kitchen + Market" }),
        sec("hero", { eyebrow: "Seasonal Kitchen", heading: "Fresh Ingredients. Inspired Favorites.", body: "A neighborhood restaurant and market celebrating seasonal food, local producers and good company.", cta: "Order for Pickup", cta2: "Order for Delivery", info: "Open Today 11:00 AM – 9:00 PM  |  123 Maple Avenue, Rivermere", image: hearthHeroImg.url, layout: "split" }, { background: "surface", spacing: "compact" }),
        sec("products", { heading: "Featured Dishes", linkLabel: "View Full Menu" }, { spacing: "compact" }),
        sec("hours", { heading: "Pickup & delivery", body: "Open daily · 11:00 AM – 9:00 PM\nPickup at the market counter · Local delivery within 5 miles" }, { background: "surface", spacing: "compact" }),
        sec("footer", { body: "Hearth & Grain · Kitchen + Market" }, { background: "inverse" })],
      pages: [
        samplePage("menu", "Menu", "menu", [sec("about", { heading: "Menu", body: "Small plates, salads, mains, pizza, sides, desserts and beverages." })]),
        samplePage("our-story", "Our Story", "about", [sec("about", { heading: "Our story", body: "A neighborhood kitchen and market built around local producers." })]),
        samplePage("contact", "Contact", "contact", [sec("contact", { heading: "Visit us", email: "hello@hearthandgrain.example", phone: "(555) 014-2290" })]),
      ] }) },
  { key: "beauty", label: "Beauty & personal care", storeName: "Crown Studio", template: "beauty",
    store: { monogram: "", location: "Brooklyn, New York" },
    products: [p("Knotless braids", "$180", braids, { category: "Braids", description: "Medium length, 5–6 hours, includes hair." }), p("Silk press", "$85", silk, { category: "Natural hair", description: "Wash, deep condition and a smooth, lasting press." }), p("Cut & style", "$55", cut, { category: "Cuts", description: "Shape, trim and finish for curls or straight styles." })],
    design: () => ({ version: SCHEMA_VERSION, template: "beauty",
      theme: { layout: "essential", background: "#15100d", surface: "#211915", text: "#f4ece2", muted: "#b5a596", accent: "#c8915a", accentText: "#15100d", headingFont: "Newsreader", bodyFont: "Inter", radius: "soft", headingScale: "lg", buttonStyle: "pill", contentWidth: "wide" },
      sections: [sec("header", { tagline: "Hair · Braids · Natural Care", headerCta: "Book now" }),
        sec("hero", { eyebrow: "Natural hair studio · Brooklyn", heading: "Care that feels like you.", body: "Braids, silk presses and styling by appointment — unhurried, expert and made for your hair.", cta: "Book a service", cta2: "View services", info: "Tue–Sat 9am–7pm · 214 Halsey St, Brooklyn", image: salonHero, layout: "full", overlay: 60, focus: "center" }, { spacing: "compact" }),
        sec("services", { heading: "Every texture. Every style.", items: [{ title: "Braids", text: "Knotless, box and boho braids, sized to you." }, { title: "Silk press", text: "Smooth, healthy shine without the damage." }, { title: "Cut & style", text: "Shaping and finishing for curls and coils." }, { title: "Treatments", text: "Deep conditioning and scalp care." }] }, { spacing: "compact" }),
        sec("products", { heading: "Services & prices", linkLabel: "View all" }, { background: "surface", spacing: "compact" }),
        sec("contact", { heading: "Your chair is waiting.", body: "Book online in under a minute, or message us with questions about your hair.", cta: "Book a service", email: "hello@crownstudio.example" }, { background: "inverse", spacing: "airy" }),
        sec("footer", { body: "Crown Studio · Brooklyn" }, { background: "inverse" })] }) },
  { key: "home", label: "Architecture studio", storeName: "Northline Studio", template: "home",
    store: { monogram: "", location: "Bend, Oregon" },
    products: [
      p("Design consultation", "from $350", undefined, { category: "Early-stage guidance", description: "Site, scope, feasibility and next steps in one focused session." }),
      p("Residential architecture", "Custom proposal", undefined, { category: "New homes & renovations", description: "Full design services from concept through construction." }),
      p("Interior architecture", "Custom proposal", undefined, { category: "Interiors", description: "Material, lighting and spatial direction for a room or a whole home." }),
    ],
    design: () => ({ version: SCHEMA_VERSION, template: "home",
      theme: { layout: "essential", background: "#ece8e1", surface: "#e2ddd4", text: "#1e211d", muted: "#676a62", accent: "#262a24", accentText: "#f2efe9", headingFont: "Newsreader", bodyFont: "Newsreader", radius: "none", headingScale: "lg", buttonStyle: "solid", contentWidth: "wide" },
      sections: [sec("header", { tagline: "Architecture / Interiors", headerCta: "Inquire" }),
        sec("hero", { heading: "Architecture for modern living.", body: "Thoughtful spaces that connect people, place and everyday life.", cta: "View Projects →", image: northlineHeroImg.url, layout: "full", overlay: 50, focus: "right" }, { spacing: "compact" }),
        sec("services", { heading: "Design, from space to detail.", items: [{ title: "Architecture", text: "Custom residential and commercial design." }, { title: "Interiors", text: "Refined, livable spaces that feel intentional." }, { title: "Planning", text: "Site analysis, feasibility and spatial planning." }, { title: "Consultation", text: "Early-stage guidance and design consultation." }] }, { spacing: "compact" }),
        sec("portfolio", { heading: "Selected Projects", linkLabel: "View All Projects", images: [northlineRidgeImg.url, northlineMapleImg.url, northlineGroveImg.url], items: [{ title: "Ridge House", text: "Residential / Mountain" }, { title: "Maple Residence", text: "Residential / Interiors" }, { title: "The Grove", text: "Residential / Modern" }] }, { spacing: "compact" }),
        sec("products", { heading: "Ways to work with us" }, { background: "surface", spacing: "compact" }),
        sec("contact", { heading: "Let’s talk about your project.", body: "Northline Studio is a design practice focused on architecture, interiors and place. Whether you’re in the early stages or ready to build, we’d love to hear about your ideas.", cta: "Inquire →", email: "studio@northline.example" }, { background: "inverse", spacing: "airy" }),
        sec("footer", { body: "Northline Studio · Architecture / Interiors" }, { background: "inverse" })],
      pages: [
        samplePage("projects", "Projects", "portfolio", [sec("about", { heading: "Projects", body: "Homes, interiors and places across the Pacific Northwest." })]),
        samplePage("services", "Services", "services", [sec("about", { heading: "Services", body: "Architecture, interiors, planning and consultation." })]),
        samplePage("studio", "Studio", "about", [sec("about", { heading: "The Studio", body: "We work closely with our clients to create spaces that are considered, enduring and uniquely their own." })]),
      ] }) },
  { key: "creative", label: "Photography portfolio", storeName: "Elara Hayes", template: "minimal",
    store: { monogram: "", location: "Big Sur, California · Available worldwide" },
    products: [
      p("Fine art print", "from $120", undefined, { category: "Prints", description: "Archival pigment prints, signed and numbered." }),
      p("Portrait session", "from $450", undefined, { category: "Commissions", description: "On location, with edited selects delivered in two weeks." }),
      p("Editorial commission", "Custom quote", undefined, { category: "Editorial", description: "Assignments for brands, magazines and travel stories." }),
    ],
    design: () => ({ version: SCHEMA_VERSION, template: "minimal",
      theme: { layout: "essential", background: "#f0ede8", surface: "#e5e0d8", text: "#151513", muted: "#6b6861", accent: "#151513", accentText: "#f5f2ed", headingFont: "Newsreader", bodyFont: "Inter", radius: "none", headingScale: "lg", buttonStyle: "outline", contentWidth: "wide" },
      sections: [sec("header", { tagline: "Photography" }),
        sec("hero", { eyebrow: "Photography / Visual Art", heading: "Places, People and the In Between", body: "A visual exploration of landscape, culture and everyday life.", cta: "View Selected Work →", image: elaraHeroImg.url, layout: "full", overlay: 50, focus: "center" }, { spacing: "compact" }),
        sec("portfolio", { heading: "Selected Projects", linkLabel: "View All Work", images: [elaraHighlandsImg.url, elaraPeopleImg.url, elaraFragmentsImg.url], items: [{ title: "Highlands", text: "Landscape" }, { title: "People & Place", text: "Portrait" }, { title: "Fragments", text: "Editorial" }] }, { spacing: "compact" }),
        sec("products", { heading: "Prints & commissions" }, { background: "surface", spacing: "compact" }),
        sec("contact", { heading: "Commissions & collaborations", body: "For editorial assignments, portraits and print enquiries.", email: "studio@elarahayes.example" }, { spacing: "compact" }),
        sec("footer", { body: "Elara Hayes Photography" }, { background: "inverse" })],
      pages: [
        samplePage("work", "Work", "portfolio", [sec("about", { heading: "Work", body: "Landscape, portrait and editorial series." })]),
        samplePage("about", "About", "about", [sec("about", { heading: "About", body: "Photographer working between the coast and the city." })]),
        samplePage("contact", "Contact", "contact", [sec("contact", { heading: "Contact", email: "studio@elarahayes.example" })]),
      ] }) },
  { key: "atelier", label: "Editorial fashion", storeName: "Atelier", template: "retail",
    store: { monogram: "" },
    products: [p("Relaxed Poplin Shirt", "$148.00", atelierPhoto1.url), p("Drape Midi Skirt", "$168.00", atelierPhoto2.url), p("Sculptural Wool Coat", "$398.00", atelierPhoto3.url)],
    design: () => ({ version: SCHEMA_VERSION, template: "retail", brand: { name: "Atelier" },
      theme: { layout: "essential", background: "#f1eee9", surface: "#e4ded6", text: "#161513", muted: "#6b655e", accent: "#161513", accentText: "#f8f5f0", headingFont: "Manrope", bodyFont: "DM Sans", radius: "none", headingScale: "lg", buttonStyle: "solid", contentWidth: "wide" },
      sections: [sec("header"), sec("hero", { eyebrow: "Considered essentials", heading: "Made for the everyday.", body: "Considered pieces for a modern life — refined, versatile, and made to be worn again.", cta: "Shop the collection", image: atelierHero.url, layout: "split", focus: "right" }, { spacing: "compact" }),
        sec("products", { heading: "The Atelier collection", body: "A curated edit of timeless wardrobe pieces.", linkLabel: "View all" }, { spacing: "compact" }),
        sec("about", { heading: "For a life in motion.", body: "Thoughtful materials. Beautiful construction. Clothes that move with you, through every chapter." }, { background: "surface", spacing: "airy" }), sec("footer", { body: "Atelier · Considered essentials" })],
      pages: [samplePage("about", "Our story", "about", [sec("about", { heading: "Made to be worn again.", body: "A wardrobe built around feeling, function and timeless form." })]), samplePage("contact", "Contact", "contact", [sec("contact", { heading: "Get in touch", email: "hello@atelier.example" })]), samplePage("shipping", "Shipping", "shipping", [sec("about", { heading: "Shipping & returns", body: "Replace this sample with your shipping times and return policy before publishing." })])] }) },
  { key: "bloom", label: "Botanical skincare", storeName: "Bloom", template: "retail",
    store: { monogram: "" },
    products: [p("Radiant Face Oil", "$38.00", bloomPhoto1.url), p("Nourishing Cream", "$48.00", bloomPhoto2.url), p("Botanical Soap", "$16.00", bloomPhoto3.url)],
    design: () => ({ version: SCHEMA_VERSION, template: "retail", brand: { name: "Bloom" },
      theme: { layout: "signature", background: "#f8eee2", surface: "#efdfcd", text: "#381525", muted: "#795c61", accent: "#451529", accentText: "#fff4e8", headingFont: "Cormorant Garamond", bodyFont: "DM Sans", radius: "none", headingScale: "lg", buttonStyle: "solid", contentWidth: "wide" },
      sections: [sec("header", { tagline: "Botanical skincare" }), sec("hero", { eyebrow: "Bloom", heading: "A ritual of your own.", body: "Botanical skincare and wellness essentials for skin, body and everyday balance.", cta: "Shop the rituals", image: bloomHero.url, layout: "split" }, { spacing: "compact" }),
        sec("announcement", { body: "Botanical skincare · Wellness essentials · Mindful rituals" }, { spacing: "compact" }), sec("products", { heading: "Nature’s remedies for modern living.", linkLabel: "Shop all products" }, { spacing: "compact" }),
        sec("about", { eyebrow: "Our story", heading: "Rooted in nature, crafted with care.", body: "A celebration of plants, self-care and slower living. Discover considered essentials for your daily ritual." }, { background: "accent", spacing: "airy" }), sec("footer", { body: "Bloom · Your daily ritual" })],
      pages: [samplePage("our-story", "Our story", "about", [sec("about", { heading: "Meet Bloom", body: "Thoughtful botanicals and small daily rituals." })]), samplePage("contact", "Contact", "contact", [sec("contact", { heading: "Stay in touch", email: "hello@bloom.example" })])] }) },
  { key: "form", label: "Architecture & interiors", storeName: "FORM", template: "home",
    store: { monogram: "" }, products: [],
    design: () => ({ version: SCHEMA_VERSION, template: "home", brand: { name: "FORM" },
      theme: { layout: "studio", background: "#ece8e0", surface: "#dad5ca", text: "#24231f", muted: "#68655c", accent: "#24231f", accentText: "#f5f0e8", headingFont: "Manrope", bodyFont: "Space Grotesk", radius: "none", headingScale: "lg", buttonStyle: "outline", contentWidth: "wide" },
      sections: [sec("header", { tagline: "Architecture / Interiors" }), sec("hero", { heading: "Space for possibility.", body: "Architecture and design for people, place, and what’s next.", image: formHero.url, layout: "full", overlay: 55, focus: "right" }, { spacing: "compact" }),
        sec("services", { heading: "Architecture. Interiors. Advisory.", items: [{ title: "Architecture", text: "Enduring spaces, from the first idea to a built reality." }, { title: "Interiors", text: "Materials, light and detail in thoughtful balance." }, { title: "Advisory", text: "Early-stage direction for your next project." }] }, { spacing: "compact" }),
        sec("portfolio", { heading: "Selected work", images: [formPhoto1.url, formPhoto2.url], items: [{ title: "Ridge House", text: "Residential / Hillside" }, { title: "Canyon Retreat", text: "Hospitality / Desert" }] }, { spacing: "compact" }),
        sec("contact", { heading: "Let’s build what’s possible.", body: "Have a project in mind? We’d love to hear about it.", email: "studio@form.example" }, { background: "inverse", spacing: "airy" }), sec("footer", { body: "FORM · Architecture / Interiors" })],
      pages: [samplePage("studio", "Studio", "about", [sec("about", { heading: "A practice of possibility.", body: "A multidisciplinary studio creating considered places." })]), samplePage("contact", "Project inquiry", "contact", [sec("contact", { heading: "Tell us about your project", email: "studio@form.example" })])] }) },
  { key: "gather", label: "Seasonal dining", storeName: "Gather", template: "food",
    store: { monogram: "", hours: "Tue–Sun · 5:00 PM – 10:00 PM" },
    products: [p("Wood-fired seasonal plate", "$32.00", gatherPhoto1.url), p("Seared scallops", "$28.00", gatherPhoto2.url), p("Seasonal dessert", "$14.00", gatherPhoto3.url)],
    design: () => ({ version: SCHEMA_VERSION, template: "food", brand: { name: "Gather" },
      theme: { layout: "editorial", background: "#202314", surface: "#303321", text: "#f5ead7", muted: "#c1b89e", accent: "#f5ead7", accentText: "#202314", headingFont: "Cormorant Garamond", bodyFont: "DM Sans", radius: "none", headingScale: "lg", buttonStyle: "outline", contentWidth: "wide" },
      sections: [sec("header", { tagline: "Seasonal dining" }), sec("hero", { heading: "Good food. Good company.", body: "A modern gathering place for seasonal dining.", cta: "Explore the menu", image: gatherHero.url, layout: "full", overlay: 55 }, { spacing: "compact" }),
        sec("products", { heading: "Seasonal plates for sharing.", linkLabel: "View the menu" }, { spacing: "compact" }), sec("about", { heading: "Save a seat at the table.", body: "For a relaxed dinner or a special occasion, contact us to request a table. Requests are confirmed by our team, subject to availability." }, { background: "surface", spacing: "airy" }),
        sec("contact", { heading: "Plan your visit.", body: "Contact the restaurant for dining requests and private events.", email: "hello@gather.example" }, { spacing: "compact" }), sec("hours", { heading: "Opening hours", body: "Tue–Sun · 5:00 PM – 10:00 PM" }), sec("footer", { body: "Gather · Seasonal dining" }, { background: "inverse" })],
      pages: [samplePage("our-story", "Our story", "about", [sec("about", { heading: "At our table.", body: "Seasonal ingredients, local makers and good company." })]), samplePage("contact", "Dining requests", "contact", [sec("contact", { heading: "Request a table", body: "Email us your date, time and party size. A request is not a confirmed booking.", email: "hello@gather.example" })])] }) },

];

/** Starting point for the public "Make it yours" preview. */
export const PREVIEW_START = () => SHOWCASE[0].design();
export const PREVIEW_SITE = SHOWCASE[0];

// ---------- Carry a preview design into the builder ----------

export const PENDING_DESIGN_KEY = "orders.designDraft";
const PENDING_TEMPLATE_KEY = "loumilab.orders.pendingTemplate";
export const setPendingTemplate = (key: string) => { try { localStorage.setItem(PENDING_TEMPLATE_KEY, key); } catch { /* unavailable storage */ } };
export const getPendingTemplate = () => { try { return localStorage.getItem(PENDING_TEMPLATE_KEY); } catch { return null; } };
export const clearPendingTemplate = () => { try { localStorage.removeItem(PENDING_TEMPLATE_KEY); } catch { /* unavailable storage */ } };
const validatePendingDesign = (d: unknown) => {
  const base = validateDesign(d, { sells: false });
  if (!base.success) return base;
  // Non-selling starting designs need no cart; a present products block must remain visible.
  return base.data.sections.some(s => s.type === "products") ? validateDesign(d) : base;
};
export const PENDING_DESIGN_TTL = 24 * 60 * 60 * 1000;

/** Saves a look from the public preview on this device only (no personal details). */
export const setPendingDesign = (d: Design) => {
  if (!validatePendingDesign(d).success) return false;
  try {
    localStorage.setItem(PENDING_DESIGN_KEY, JSON.stringify({ design: d, savedAt: Date.now() }));
    localStorage.setItem(PENDING_TEMPLATE_KEY, d.template);
    return true;
  } catch { return false; }
};

/** Reads a saved preview design; anything expired, malformed or unsafe is discarded. */
export const readPendingDesign = (now = Date.now()): Design | null => {
  try {
    const raw = localStorage.getItem(PENDING_DESIGN_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { design?: unknown; savedAt?: number };
    const parsed = validatePendingDesign(v.design);
    if (!parsed.success || typeof v.savedAt !== "number" || now - v.savedAt > PENDING_DESIGN_TTL || v.savedAt > now + 60_000) {
      localStorage.removeItem(PENDING_DESIGN_KEY);
      clearPendingTemplate();
      return null;
    }
    return parsed.data;
  } catch { try { localStorage.removeItem(PENDING_DESIGN_KEY); clearPendingTemplate(); } catch { /* unavailable storage */ } return null; }
};

export const takePendingDesign = () => {
  const d = readPendingDesign();
  try { localStorage.removeItem(PENDING_DESIGN_KEY); clearPendingTemplate(); } catch { /* ignore */ }
  return d;
};

/** Keeps the preview's look and order; the store's own name, description and photo replace sample text. */
export const applyStoreDetails = (look: Design, base: Design): Design => {
  const baseHero = base.sections.find((s) => s.type === "hero");
  const baseAbout = base.sections.find((s) => s.type === "about");
  const tplImage = findTemplate(base.template).build().sections.find((s) => s.type === "hero")?.props.image;
  const ownPhoto = baseHero?.props.image && baseHero.props.image !== tplImage ? baseHero.props.image : undefined;
  return {
    ...look,
    ...(look.brand ? { brand: { ...look.brand, name: base.brand?.name ?? baseHero?.props.heading } } : {}),
    sections: look.sections.map((s) => {
      if (s.type === "hero" && baseHero) return { ...s, id: newSectionId("hero"), props: { ...s.props, heading: baseHero.props.heading, body: baseHero.props.body, image: ownPhoto ?? s.props.image } };
      if (s.type === "about" && baseAbout?.props.body) return { ...s, props: { ...s.props, body: baseAbout.props.body } };
      return s;
    }),
  };
};

/** Starting look for store setup: a saved preview design, else the chosen or best-fit template. */
export const initialSetupDesign = (pendingTemplate: string | null, industrySlug?: string | null): Design =>
  readPendingDesign() ?? (pendingTemplate ? findTemplate(pendingTemplate) : templateForIndustry(industrySlug)).build();

/**
 * Setup preview: the merchant's own name and description fill the hero; the look is untouched.
 * Once a name is typed, the sample business's own words (header tagline, hero eyebrow and address line, footer name)
 * give way to the visitor's category, city and name, so the preview never shows someone else's business.
 */
export const withSetupDetails = (d: Design, details: { name: string; description: string; category?: string; location?: string }): Design => {
  const name = details.name.trim();
  const own = (v?: string) => (name ? (v ?? "").trim() : undefined);
  return {
    ...d,
    ...(name && d.brand ? { brand: { ...d.brand, name } } : {}),
    sections: d.sections.map((s) => {
      if (s.type === "hero") return { ...s, props: { ...s.props, heading: name || s.props.heading, body: details.description.trim() || s.props.body, ...(name && "eyebrow" in s.props ? { eyebrow: own(details.location) } : {}), ...(name && "info" in s.props ? { info: undefined } : {}) } };
      if (s.type === "header" && name && "tagline" in s.props) return { ...s, props: { ...s.props, tagline: own(details.category) } };
      if (s.type === "footer" && name) return { ...s, props: { ...s.props, body: name } };
      return s;
    }),
  };
};

/** Merchant items as preview product cards. */
export const setupProducts = (items: { name: string; price: string }[]): SampleProduct[] =>
  items.filter((i) => i.name.trim()).map((i, idx) => ({ id: `${idx}-${i.name}`, name: i.name.trim(), price: Number(i.price) > 0 ? `$${Number(i.price).toFixed(2).replace(/\.00$/, "")}` : "Quote" }));
