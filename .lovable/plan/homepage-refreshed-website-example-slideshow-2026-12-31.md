# Homepage — Refreshed Website Example Slideshow

## Goal
Update the website example slideshow beneath “Start with a website. Build a business.” on the Loumilab homepage with the current editorial website visions. Keep the rest of the homepage unchanged.

## Website examples
- Lead with Avara, followed by Atelier, Bloom, FORM and Gather.
- Reuse the existing refreshed preview images, design names and industry descriptions from the shared Sites design catalog.
- Keep these examples consistent with Sites and its Themes collection; do not create new designs or remove existing designs elsewhere.

## Presentation and behavior
- Preserve the current slideshow placement, rounded frame, restrained transitions and automatic rotation.
- Retain arrows, pause/play, keyboard navigation, swipe and reduced-motion behavior.
- Adjust image fitting only as necessary so every preview fills its frame without empty space or a border extending past the image. Check phone and desktop crops so the website identity remains visible.
- Replace the older captions with the matching refreshed design names and descriptions.
- Preserve the slideshow’s current destination and the existing “Explore Sites” and “Create your site” buttons.

## Technical details
- Update the homepage selection in `src/pages/Index.tsx` to reference the shared entries in `src/data/orders/designs.ts`.
- Adapt `src/components/home/SitesSampleSlideshow.tsx` to display those catalog preview images rather than the older screenshot-only selection.
- Leave the shared designs, Themes page, builder, tracking, pricing and sign-in behavior unchanged.
- No new imagery, stored-data changes or infrastructure changes are needed.

## Verification
- Check the running homepage at phone, tablet and desktop sizes.
- Cycle through all five examples and confirm matching captions, loaded images, clean frames and no horizontal overflow.
- Exercise arrows, pause/play, keyboard navigation, swipe and reduced-motion behavior; verify the existing links still reach their intended destinations.
- Check the build result and run the existing relevant regression tests before reporting completion.
