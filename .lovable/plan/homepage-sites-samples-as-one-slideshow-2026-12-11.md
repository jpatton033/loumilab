# Homepage Sites samples as one slideshow

## What changes
On the homepage "Start with a website. Build a business." section, the four sample website tiles become a single slideshow showing one sample at a time, large, in this order:

1. Online Store — Veridian
2. Creative Website — Elara Hayes
3. Food & Ordering — Hearth & Grain
4. Business Website — Northline Studio

Each slide shows the full still screenshot, the category name and "Sample site: …" caption, and keeps the existing link to the Sites samples.

## Controls
- Auto-advances every ~6 seconds with a calm crossfade; pause/play button.
- Previous / next arrows, four labelled dots (category names), swipe on phones, arrow keys when focused.
- Pauses on hover/focus; no auto-advance and no fade for reduced-motion visitors.
- Fixed frame shape so the page never jumps between slides.

The "Modular by design." block and buttons below stay as they are. Nothing else on the page changes.

## Technical details
- `src/pages/Index.tsx`: reorder `siteExperiences` and replace the 4-column `<ul>` with a new `SitesSampleSlideshow` component.
- New `src/components/home/SitesSampleSlideshow.tsx`: stacked `MarketingSiteScreenshot`s (first eager, rest lazy) with opacity transition, `aria-roledescription="carousel"`, slide labels, live region only when paused. Styling follows the obsidian/ivory system (rounded-3xl, hairline border, no glass).
- Verify in the browser at 1280 and 390 widths: order, arrows/dots, no layout shift.
