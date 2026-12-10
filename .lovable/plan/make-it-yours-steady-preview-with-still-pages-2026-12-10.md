# Make it yours — steady preview with still pages

## Goal
Clicking a style, color, font or layout option (or changing slides) must never move the page. The sample website shows as a still view of its top screen instead of slowly scrolling down. The slideshow between sample websites stays.

## What changes for visitors
- The preview window shows the top of each sample website, held still — no automatic scrolling down the page.
- Choosing Style, Colors, Fonts or Layout updates the preview in place; the page stays exactly where it is.
- The slideshow keeps rotating between sample websites (pause, previous/next, dots, swipe, phone/desktop toggle all stay). It still stops once a visitor customizes a design.
- Slides switch with a soft fade only; nothing resizes.

## Steps
1. Reproduce the jump in the preview at desktop and phone sizes, clicking each option row and switching slides, and confirm which of the suspected causes below is responsible before changing anything.
2. Remove the auto-scroll inside the preview window so each sample website is a still view of its top screen.
3. Keep the preview window, caption row and option panel at fixed sizes so changing fonts, layouts or slides can't change their height.
4. Stop the preview from being rebuilt from scratch on every change (it currently re-fades and re-measures), so option clicks swap the design in place.
5. Keep the browser from scrolling to keep focused buttons in view when the option rows update.
6. Check desktop, tablet and phone: click every option and every slide control and confirm the page position doesn't move, with reduced-motion on and off.

## Technical details
- File: `src/components/orders/showcase/CustomizeShowcase.tsx` only; no changes to designs, presets, the builder or the "Start With This Design" handoff.
- Suspected causes (to confirm in step 1): the `pan` effect animating `translateY` over 4s and resetting on slide/viewport change; the inner `key={site.key-viewport}` remount with `animate-in fade-in`; option rows with `overflow-x-auto` scrolling the pressed chip into view; `MountWhenNear` placeholder (`minHeight={760}`) differing from the real height on first mount, shifting content below.
- Remove `pan`, `frame`/`inner` refs and the pan effect; keep the frame at its fixed height with `overflow-hidden`, content anchored to top.
- Fade via a crossfade on slide change only (opacity), not a remount on design edits; add `overflow-anchor: none` / fixed min-heights where needed, and match `MountWhenNear` minHeight to the rendered height.
