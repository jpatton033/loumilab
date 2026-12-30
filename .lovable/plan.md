# All-video opening for Loumilab Sites

## Goal
Turn the Sites opening into one short brand film made entirely of real motion footage: five business owners at work, playing as a seamless 20-second loop behind a headline and buttons that never move.

Approved spend: about 10 credits (five 4-second clips at 1080p plus their guiding frames). No paid retries without asking first.

## What visitors will see
- Headline: "Your Business. Beyond Boundaries."
- Supporting text: "Build your website, sell your products and manage your digital presence. All in one place."
- Buttons: "Get Started" and "Explore Sites", going where they go today.
- A warm, daylight film in five scenes of about four seconds each:

```text
1  Boutique     A woman unlocks and opens her independent boutique in morning light
2  Café         A café owner prepares coffee in a bright, modern café
3  Storefront   An entrepreneur manages their online shop from a laptop at a studio desk
4  Shipping     A small business owner packs and labels products for shipment
5  Customer     A professional greets and helps a customer, then loops back to scene 1
```

- People from five different cultural backgrounds, with a natural range of complexions, genders and adult ages.
- One consistent look across all scenes: warm neutrals, natural light, gentle camera movement, soft cross-fades.
- A pause/play button, as today.
- The opening blends into the next section rather than ending abruptly.

## Steps
1. Guiding frames: create one opening frame per scene in a shared style so all five match in light, color and framing. Review them before filming; redo a frame only if it looks artificial or off-brief.
2. Filming: generate the five 4-second clips from those frames, silent, at 1080p widescreen.
3. Review every clip for natural movement, faces and hands. A clip that fails is reported to you as missing footage, with what it would cost to redo, not replaced by a still.
4. Prepare for the web: one lighter widescreen version and one tall phone crop per clip, framed so the person stays visible beside or above the text, plus a first-frame poster for each.
5. Rebuild the opening to play the five clips in order as a loop, loading one clip ahead so there is no visible buffering, with cross-fades between scenes and from the last scene back to the first.
6. Remove the three still-image scenes and the gentle image-zoom effect from the opening, so nothing in the film is simulated motion.
7. Check on desktop, tablet and phone: text readability, cropping, no layout shift, loop timing, pause/play, reduced-motion behaviour, and that both buttons still work.

## What stays the same
- Everything below the opening on the Sites page, the navigation, and all button destinations.
- Reduced motion, data saver, slow connections and blocked autoplay still show a still poster only, with no video requested.
- The phone test (film versus still) keeps working as built; it is currently a draft and not running, so this change does not disturb any results. Its still version will use the first frame of the new film.
- The three existing films and three recent photographs stay in storage; they are only taken out of the opening.

## Technical details
- Media: `google/gemini-omni-1.2-flash`, 5 × 4 s at 1080p (about 8.34 credits) with a start frame per clip; guiding frames via the media CLI. Encode with ffmpeg to H.264 MP4 (wide ~1600px, tall 9:16 crop ~720px, no audio track, faststart), WebP posters from frame 0. Upload with `lovable-assets` under `src/assets/video/sites/`.
- `src/data/ordersHero.ts`: replace the six mixed scenes with five film scenes (ids boutique, cafe, storefront, shipping, customer), every scene with clip, tall clip, posters and byte sizes; `ORDERS_SCENE_SECONDS = 4`; drop `kind` and the photo imports; poster = first scene.
- `src/components/orders/hero/CinematicOrdersHero.tsx`: keep the existing contract (`videoMode`, `onMedia`, fallback reasons, `data-hero-*` attributes) so `src/lib/experiments/sitesHero.ts` and its tests are untouched; advance scenes on the playing clip's end rather than a fixed timer so cuts never land mid-buffer; preload only the next clip; remove the photo-drift branch.
- `src/index.css`: remove `.sites-scene-drift` and its keyframes; retune `.sites-hero-readability` and per-scene `object-position` for the new footage; soften the bottom edge into the next section.
- Do not delete existing asset pointers (memory: keep original video files). Remove only unused imports.
- Run the experiment tests and a browser check at 320, 390, 820, 1280 and 1536 px, including reduced motion.

## Not included
- Sound, voice-over or on-screen captions.
- Changes to ads, the phone test's rules, or other pages.
