# Sites — Properly Fitted Website Examples

## Goal
Make every example beside “Use this design” fit its display clearly, using Atelier as the visual reference. Preserve the websites themselves and the existing Sites design direction.

## Confirmed cause
The Sites slideshow puts all preview images into fixed-height frames and uses `object-cover`. That fills the border but crops images whenever their proportions differ from the frame. The editorial collection on Themes uses the same approach in a 320px-high frame. The full “Preview website” page instead renders the actual website and is a separate display path.

## Changes
1. Inspect all ten slideshow images at phone, tablet and desktop sizes, comparing each with Atelier. Identify cropping, oversized content and any whitespace already inside the source image.
2. Replace the forced cover crop with proportional sizing that shows the full width of each website screenshot without stretching or cutting off its sides. Let the bordered image frame follow the image proportions rather than leaving empty space below it. For unusually long screenshots, use an intentional scrollable preview only if needed to keep the display practical; do not squeeze an entire long webpage into unreadable text.
3. Keep the surrounding slideshow composition stable as examples change, without using an oversized bordered frame. Preserve rounded corners, captions, design choices, arrows, pause/play, swipe and existing links.
4. Apply the same fitting treatment to the editorial examples on Themes so the same designs are presented consistently. Keep Atelier’s successful appearance as close as possible.
5. Inspect the full “Preview website” pages for the affected examples. Change them only if they independently show a fitting problem; leave website designs, selection and saved work untouched.

## Verification
- Check every slideshow example at 393px, 768px and 1280px, plus a narrow 320px phone.
- Confirm proportional images, readable website composition, no clipped sides, no horizontal page overflow and no border extending beyond the image.
- Check Atelier, Bloom, FORM and Gather on Themes.
- Exercise slide selection, arrows, swipe, pause/play, “Preview website” and “Use this design”.
- Run the relevant existing design tests and check the latest build result.

## Scope boundaries
No changes to photography, website presets, the cinematic opening, homepage slideshow, pricing, sign-in, publishing, customer data or infrastructure.

## Technical details
Primary files: `src/components/orders/home/DesignGallery.tsx` and `src/components/orders/home/EditorialDesignCollection.tsx`. Reuse `src/data/orders/designs.ts` without changing the shared designs. Inspect `src/pages/sites/DesignPreview.tsx` and `SitePreview` only for the separate full-preview check.
