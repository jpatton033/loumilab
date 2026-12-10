# Sites homepage visual refresh + builder capabilities

Goal: the Sites homepage shows five refined sample websites (Veridian, Avara, Hearth & Grain, Northline Studio, Elara Hayes) that are real sites built with Site Studio, and merchants can build the same kind of site themselves. Pricing, billing, merchant sites and publishing stay unchanged.

## What the builder can and can't do today (checked)

Already there: 17 section types (hero split/full/centered, products, featured, gallery, portfolio, services, about, contact, hours, announcement, promo, testimonials, FAQ, steps, countdown, header, footer), 11 fonts with separate heading/body choices, hex color palette, 3 corner styles, 3 button styles, 3 content widths, per-section background/alignment/spacing, six layout themes and multi-page sites.

Missing for the reference designs:
- Small label above headlines ("THE ESSENTIALS", "SEASONAL KITCHEN").
- Second button in the hero ("Order for Delivery") and a hours/address line under it.
- Hero text over a darkened photo, with a choice of where the photo is focused.
- Header choices: button in the header ("Inquire"), header sitting over the hero photo, logo subtitle ("KITCHEN + MARKET").
- Menu category tabs above dishes, and dish cards with description + add button (partly there from the last update).
- Project/portfolio tiles with a title and tag line ("Ridge House · Residential / Mountain").
- "View all →" link beside a section heading.
- Image + text side-by-side and two-column closing block (The Studio / Let's talk) on a photo background.
- A few more refined fonts (e.g. a modern serif like Newsreader / Instrument Serif and a clean sans like Inter).

## Phase 1 — Builder additions (shared, backward compatible)
All new settings are optional, so every existing saved and published site loads and looks exactly the same.
- Sections: eyebrow label, secondary button, "view all" link, background photo with overlay strength, photo focus point.
- Hero: info line (hours / address), text-over-photo dark/light overlay.
- Header: style (solid / over hero), optional action button, logo subtitle.
- Products: card style (simple / with description and add button) and category tabs built from product categories.
- Portfolio: per-image title and tags.
- New section: "Image and text" (photo left or right, text, button) and "Split closing" (two columns over a photo).
- Two or three added fonts.
- Site Studio gets these as simple controls under each section, advanced ones tucked under "More options".
- Server publish check uses the same rules (shared schema).

## Phase 2 — Five sample websites
Built only from the sample data, through the same renderer merchants use:
- Veridian — online store (essentials, new arrivals).
- Avara — fashion collection drop (used for the Commerce module and as the store alternative).
- Hearth & Grain — food & ordering with pickup/delivery buttons, menu tabs, prices, hours.
- Northline Studio — architecture business site (replaces Fieldwork as the business sample; Northline name stays prominent).
- Elara Hayes — photography portfolio (replaces Ines Duarte).
Photos: cropped from your supplied images (hero and product/dish/project photos) and stored as app images; no unrelated new AI imagery. The current NORTHLINE streetwear sample is renamed internally to avoid the name clash with Northline Studio — I'll keep it available as a theme sample but not on the homepage.
Each gets "Start with this design", which opens setup with that design loaded.

## Phase 3 — Homepage refresh
- Four experiences: Online Store → Veridian, Food & Ordering → Hearth & Grain, Business → Northline Studio, Creative → Elara Hayes; stationary screenshots captured from the real renderer at full height (no cropping).
- "A starting point. Not a limitation." → one large stationary Northline Studio screenshot, full composition including its closing block, natural proportions on desktop/tablet/phone.
- "Modular by design." Commerce card uses the Avara screenshot with the existing copy kept exactly. Other modules: keep or replace with real dashboard screenshots (customers, bookings, invoices); tools not yet built stay labelled "Coming soon".
- Loumilab main homepage sample tiles switch to the same new screenshots.

## Phase 4 — Verification and report
- Build one of the samples from scratch in Site Studio as a test merchant to prove it's reproducible, then delete it.
- Check old saved designs still render the same (tests on existing presets + a published site).
- Visual checks at 1920 / 1440 / 1024 / 768 / 390.
- Completion report saved to your Files: sections changed, images used/altered/omitted, new controls and sections, remaining gaps, before/after screenshots.

## Not changing
Prices, plans, 0% fee, Stripe, merchant sites, module settings, custom request form, tracking.

## Technical details
- schema.ts: optional fields `eyebrow`, `cta2`, `info`, `linkLabel`, `bgImage`, `overlay (0–80)`, `focus (x,y %)`, `captions[{title,tags}]` in props; `header: {style, cta, tagline}` in props of header; product `cardStyle`; new SECTION_TYPES `imageText`, `splitClose`; FONTS extended. Keep SCHEMA_VERSION 1 (additive). Renderer defaults when absent.
- SiteRenderer.tsx + index.css theme rules extended; Site Studio inspector controls added; presets.ts new SHOWCASE entries; showcaseImages test updated (unique photos per sample).
- Images: crops via PIL from uploads → lovable-assets pointers (WebP, 2 sizes).
- Screenshots: Playwright capture of SitePreview at 1440 width, 2x, animations off → WebP asset pointers used by MarketingSiteScreenshot.
- Tests: schema back-compat (old presets parse/render unchanged), new fields validated, publish check parity.

## Optional ideas
- Hero slideshow (Elara's 01/04 arrows) — skipped for now since you asked for stationary visuals.
- Search, account and wishlist icons in headers — only if those features exist; shown as cart only.
