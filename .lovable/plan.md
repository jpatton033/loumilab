# Refine the Loumilab Sites cinematic opening

## Goal
Evolve the existing `/sites` opening into a warm, premium, inclusive celebration of business ownership. Keep the cinematic experience and all existing destinations; leave the rest of the landing page unchanged.

## Confirmed starting point
- The opening uses `CinematicOrdersHero` and a shared scene list in `src/data/ordersHero.ts`: four film scenes and two coded bakery/order demonstrations.
- The headline is currently “Free to start. Built to grow.” The primary link opens `/sites/get-started`; the secondary link jumps to `#designs`.
- The component already supports portrait media, still-image fallback, reduced motion, data saving, pause/play, and off-screen suspension.
- The phone film-versus-still experiment is in draft, not running, according to the live experiment record checked for this plan. Preserve its assignment and measurement logic.

## 1. Refine messaging and visual hierarchy
Use the supplied copy exactly:

**Your Business. Beyond Boundaries.**

Build your website, sell your products and manage your digital presence. All in one place.

- Rename the opening buttons to **Get Started** and **Explore Sites**, retaining `/sites/get-started` and `#designs`, respectively, and their existing tracking.
- Keep the text and buttons stationary during scene transitions.
- Retain Satoshi headlines, Space Grotesk supporting text, approved branding, and generous negative space.
- Remove the extra opening slogan and competing decorative text. Keep a single quiet, truthful free-start reassurance where it does not crowd the main message.

## 2. Warm the opening without redesigning the website
- Treat the brief’s light, warm direction as an exception for this opening only; do not change the site-wide obsidian foundation.
- Favor natural daylight, creams and neutral earth tones in the imagery. Reduce the heavy full-image dark wash, retaining localized overlays only where text and navigation need contrast.
- Use semantic color tokens, with dark text/buttons on light areas and ivory on dark areas where necessary.
- Blend the lower edge naturally into the existing dark product navigation and following section, without changing those sections.

## 3. Refine the scene sequence
- Review every existing wide and portrait scene visually before deciding what to keep; preserve original video assets.
- Retain footage that fits the warmer direction. Improve scene order, cropping and treatment instead of replacing the cinematic system.
- Balance professional services, retail, independent studios, online/product businesses, and hospitality; do not lead with a food-only story.
- Aim for organic representation across roughly three to five cultural backgrounds where the retained/new scene count permits, with varied adult ages, genders and skin tones. Avoid stereotypes or demographic labels in the page.
- Remove the bespoke floating bakery checkout/order mockups from this opening. If a digital-presence scene genuinely helps, use a capture of the actual shared Sites renderer or an existing accurate product preview, clearly understood as a sample—not a fabricated interface or customer endorsement.
- Add optimized editorial still photography only where existing media cannot provide a meaningful improvement. No new generated films; use gentle motion on stills alongside retained footage, consistent with the existing no-new-films preference.

## 4. Preserve understated motion and resilient delivery
- Reuse the current cinematic component and ordered scene data; refine crossfades and optional slow still-image panning/zooming without moving the foreground.
- Keep pause/play, off-screen suspension, autoplay-error handling, and static fallback.
- Reduced motion and constrained-data modes stay static and do not request video. Apply the same new copy and composition to both phone experiment versions.
- Prioritize the first optimized poster, defer later scenes, reserve layout space, and avoid unnecessary dependencies or new administration tools.

## 5. Verify the finished experience
- Check desktop, tablet, the current preview size, and small phones for readable text, intentional crops, accessible buttons, and no horizontal overflow.
- Exercise both button destinations, keyboard focus, pause/play, scene changes, reduced motion, and film-versus-still overrides.
- Confirm text stays fixed while scenes change and the header remains legible across light and dark imagery.
- Review screenshots and media for realism, balanced industries and inclusive representation; check runtime/network errors and the latest build result.
- Recheck experiment status before implementation. If it has started, hold rollout until the test is explicitly paused or ended; never mix the new creative into an active run or change experiment state silently.

## Technical scope
Primary changes: `src/pages/Orders.tsx`, `src/components/orders/hero/CinematicOrdersHero.tsx`, and `src/data/ordersHero.ts`; scoped semantic styling and media pointers only as needed. Any new imagery uses the Lovable media CLI and CDN asset pointers. Keep shared CTA definitions for unrelated placements unchanged by setting the requested labels locally.

No database/schema changes, pricing changes, customer-site edits, new integrations, routes, admin interfaces, email changes, or alterations below the opening. Retain existing experiment identifiers and event hooks.
