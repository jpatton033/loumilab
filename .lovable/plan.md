# Loumilab homepage — visual corrections

## Likely reason the fixes look missing
The preview already has "Free. $15. $29." removed and real rendered previews (including Ember Kitchen's menu for Food & Ordering). The live site at loumilab.com only changes after publishing, so it is probably still showing the older version. Step 1 confirms this by comparing the live site to the preview.

## Fixes
1. **Pricing line** — confirm it is gone everywhere on the homepage (no duplicates, no hidden copies). Keep the "Modular by design." block, with the brief's exact line: "Start with a website. Connect the tools you need. Expand as your business evolves."
2. **Cut-off previews** — the four previews are forced into a tall 4:5 frame that crops the screenshot to fill it. Measure each screenshot and show it in a frame matching its real shape (shown in full, nothing cut off), all four the same size. Recapture any screenshot that is already cropped, using the real Sites rendering at one desktop width.
3. **Featured Sites visual** — the "Loumilab Sites" tile in the floating gallery uses the dashboard screenshot in a cropping frame. Show it in full in a frame matching its shape.
4. **Food & Ordering** — check that the preview is the rendered Ember Kitchen menu site (header, menu categories, dish photos, prices, add-to-cart, pickup/delivery). Recapture it if any of these are missing. No photographs.
5. **Check in a browser** at 1920, 1440, 1024, 768 and 390 widths: no cropping, no gaps, nothing spilling off the side, images sharp, animations don't clip. Take before and after screenshots.
6. **Publish** after you approve, so loumilab.com shows the fixes, then check the live site again.

## Not changing
Pricing, billing, merchant sites, site creation, the hero video, branding, Spaces, Senti, Studio, Managed Services, or other sections.

## Technical details
- `src/pages/Index.tsx`: the experiences grid uses `aspect-[4/5] object-cover` on the images. Change it to the screenshots' real aspect ratio with `object-contain`. Also check the FloatingGallery item that uses `merchantDash`.
- Captures come from the existing SiteRenderer sample presets, saved through lovable-assets. Add a short completion report covering each component, its cause, the files changed and the assets swapped.
