# Crown Studio — polished, high-contrast sample site

## Goal
Bring the Crown Studio slide up to the level of Northline Studio, Elara Hayes, Avara and Veridian: an editorial header, a confident full-width photo opening, and real sections below — with a bold, high-contrast look of its own.

## What visitors will see
- **Look:** deep espresso/near-black background, warm ivory text, a single copper-gold accent for buttons and small details. Strong contrast, still warm and salon-appropriate.
- **Header:** "Crown Studio" with a small tagline ("Hair · Braids · Natural Care") and a "Book now" button, like the other polished samples.
- **Opening:** the existing salon photo full-width with a soft darkening behind the text, a small label above the headline ("Natural hair studio · Brooklyn"), headline "Care that feels like you.", short line, two buttons ("Book a service", "View services"), and an info line with hours and address.
- **Below the opening:**
  - Services as four columns (Braids, Silk press, Cut & style, Treatments) with one-line descriptions.
  - Services & prices list (Knotless braids $180, Silk press $85, Cut & style $55) with "View all →".
  - A short closing booking section on a contrasting band, then the footer.
- Fonts: an elegant serif for headlines with a clean sans for text, matching the editorial feel of the other samples.

## Steps
1. Restyle the Crown Studio sample design with the theme, header, opening and sections above, using only existing Site Studio options (no new features).
2. Check the slide in the "Make it yours" preview at desktop and phone sizes: the top screen should read as a finished website, the photo uncropped in a pleasing way, text legible over it.
3. Confirm Style/Colors/Fonts/Layout buttons still work on this slide and "Start With This Design" carries the new design into setup.

## Technical details
- Only `src/lib/orders/builder/presets.ts`, the `beauty` SHOWCASE entry: theme (`layout: "essential"`, dark background/surface, ivory text, copper accent, `headingFont: "Newsreader"`, `bodyFont: "Inter"`, `contentWidth: "wide"`), header `tagline`/`headerCta`, hero `layout: "full"` with `overlay`, `focus`, `eyebrow`, `cta2`, `info`, then `services` (4 items), `products` with `linkLabel`, `contact` on `background: "surface"` or `inverse`, footer.
- No new images; reuse the existing salon photo. No screenshot assets change (Crown Studio has no marketing screenshot).
- Photos for the three services keep the existing braids/silk/cut images.
