# Fit the slideshow photos to their frames

## What's happening

The slideshow frame has a fixed height, but each photo is only scaled to the frame's width. The six original sample photos are wider than they are tall, so they stop short of the bottom of the frame and leave a strip of empty border below them — 90–130 px on a desktop, 153–173 px on a phone. The four newer photos are taller than the frame, so they get cut off at the bottom instead.

## What to change

- Make every photo fill its framed box, so the border always hugs the photo on all four sides with no empty strip underneath.
- Keep the photo's top edge in view when it has to be cropped, so the site's header and opening section stay visible.
- Apply the same fit to the matching editorial design cards on the Themes page and beneath the editorial section, which use the identical frame-and-photo pattern.

## What stays the same

- The slideshow itself: arrows, swipe, pause/play, direct design selection, auto-rotation, and the "Use this design" / "Preview website" actions.
- Frame size, rounded corners, and the thin border.
- The cinematic opening, all designs, prices, and sign-in.

## How it will be checked

- Open the Sites page in a browser and measure the frame against the photo for all ten slides on desktop (1280 px) and phone (393 px): the photo should match the frame's height with no empty strip.
- Look at screenshots of the before/after frames.
- Re-run the existing design and page tests, and confirm the build is clean.

## Technical detail

- `src/components/orders/home/DesignGallery.tsx`: the preview link keeps `h-[430px] sm:h-[580px] lg:h-[650px] overflow-hidden rounded-3xl border`; the `<img>` changes from `h-auto w-full object-top` to `h-full w-full object-cover object-top`.
- `src/components/orders/home/EditorialDesignCollection.tsx`: the same change on its `h-[320px]` card image (`w-full` → `h-full w-full object-cover object-top`).
- No data, preset, routing, or experiment changes.
