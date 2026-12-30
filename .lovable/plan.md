# Sites editorial refresh

## Objective
Make the existing Sites homepage feel like a creative and commercial platform: cinematic storytelling first, distinctive website inspiration next, then clear demonstrations of what customers can create and sell.

Refresh `/sites` across desktop, tablet and phone. Preserve the Loumilab logo, navigation, sign-in, creation flow, integrations, prices, routes and infrastructure. This is a presentation refresh, not a customer-editor rebuild.

## 1. Keep the cinematic opening
- Retain the five-scene film sequence, warm visual treatment, cross-fades, pause/play, mobile crops and still fallbacks.
- Keep “Your Business. Beyond Boundaries.” as the main headline.
- Incorporate “Your vision deserves a website.” as a short supporting emphasis within the opening, with enough separation from the practical description to avoid a crowded text block.
- Keep the existing description, “Get Started” and “Explore Sites”, their destinations and the free-start reassurance.
- Adjust type scale and spacing only where needed for the additional line, especially at the current 778 × 665 window and on small phones.

## 2. Lead with editorial website discovery
The current opening gallery uses five small sample cards; replace that presentation with generous previews and more varied compositions.

- Lead with a dramatic fashion/retail feature inspired by the preferred screenshot: strong portrait photography, dark negative space and confident typography.
- Follow with an asymmetric editorial arrangement spanning creative portfolios, beauty/services, business/architecture and hospitality. Keep the mix broad rather than making Sites fashion-only or food-first.
- Use fewer, larger previews per row; show complete, recognizable website compositions rather than tiny thumbnail grids or decorative device mockups.
- Keep preview and design-start actions clearly attached to the real sample they open. Retain existing gallery samples and access to all designs.
- On phones, use readable stacked features or deliberate horizontal browsing with visible navigation cues. Do not shrink a desktop collage until its content becomes illegible.

### Image integrity
- Use the preferred screenshot as an art-direction reference, not as a product screenshot or a copied interface.
- Use the supplied Atelier, Bloom, Gather and FORM concepts to guide industry coverage, texture and composition. Do not present those concept images as ready-to-use Sites templates.
- Use supplied standalone photography where appropriate. If original dramatic photography is needed to achieve the preferred portrait direction, create new still imagery, not additional films.
- Keep inspiration images visually distinct from actual Sites previews and label concepts as inspiration where shown.
- Real product demonstrations must come from the shared Sites renderer. Do not fabricate dashboards or imply that a reference design is already available.

## 3. Give creation and customization room to breathe
The page already contains website-experience selection and a live “Make it yours” demonstration. Preserve their controls while improving the surrounding presentation.

- Move from repetitive boxed sections to a spacious editorial composition: short outcome-led text beside an oversized website preview.
- Refine the experience selector with clear active states and readable descriptions.
- Restyle the live demonstration without changing style, palette, font, layout, reset, sample navigation, pause/play or desktop/phone controls.
- Keep “Start With This Design” carrying the visitor’s actual modified design into the creation flow.
- Keep the phone journey concise. Do not automatically expose every desktop demonstration on phones; preserve access to the same creation and design destinations.

## 4. Connect the design story to business outcomes
- Refine the growth/tools section around concrete outcomes: establish a presence, showcase services, sell products, receive inquiries and add tools as needed.
- Use editorial image breaks, larger type and restrained layouts rather than repeating the same card grid.
- Preserve tool availability, included/paid labels, existing links and prices from their current sources.
- Give the existing 0% platform-fee message a strong, uncluttered treatment, retaining the card-processing qualification.
- Retain business examples, comparisons and custom-solution access on the devices where they are currently shown; improve their hierarchy without changing their behavior.

## 5. Finish with a clear decision path
- Refine “How it works”, plans and questions into quieter, highly readable sections after the image-led material.
- Keep the existing monthly/yearly plan selection, trial wording, pricing links, questions and answers.
- Retain access to template discovery without introducing a second competing small-card catalogue.
- Finish with a confident creative/commercial statement and the existing “Create your free website” action and reassurance.
- Preserve the phone sticky action and its visibility rules. No pop-ups, artificial urgency, invented testimonials or customer counts.

## Visual direction
- Obsidian foundation, warm ivory type, neutral reading/decision surfaces and rich photographic contrast.
- Burgundy, copper, forest and midnight tones come from images or soft light, never solid colored section backgrounds.
- Satoshi headlines and Space Grotesk body/UI; no italic-serif accents in Loumilab page typography, no glass effects and no generic software illustrations.
- Asymmetric layouts, generous whitespace, hairline borders and restrained rounded framing.
- Use subtle reveal transitions only; no forced scroll, heavy parallax or new background films. Respect reduced motion.

## Technical details and build order
1. Before implementation, check the live hero experiment state. If a test is running, hold deployment of conversion-affecting changes until its period is deliberately ended or reset; never change the experiment automatically.
2. Update the opening copy in `src/pages/Orders.tsx` without rewriting the cinematic playback component.
3. Refine `DesignGallery`, `SitesExperiences`, `CustomizeShowcase` and the page composition using existing brand atmosphere/story utilities and semantic tokens.
4. Keep sample designs grounded in `SHOWCASE` and the shared renderer. Do not change preset content or the builder schema solely to make marketing imagery match a reference.
5. If a featured real preview needs a new capture, capture the actual sample; keep its image, name and destination aligned. Preserve shared previews used elsewhere.
6. Optimize new imagery into appropriate wide/phone sizes, upload app media through Lovable Assets and keep pointer files in the project. Reserve image dimensions and defer below-opening images and live demonstrations.
7. Keep existing SEO metadata, structured data, anchors, tracking events and primary-action markers intact. No schema, payment or authentication changes.

## Verification
- Review the whole page in the running app at 1280px desktop, portrait tablet, 778 × 665 and 390/320px phone sizes.
- Confirm readable type, balanced crops, no horizontal page overflow, accessible contrast, keyboard focus and reduced-motion behavior.
- Watch the five-scene loop, pause/resume it and check a still fallback after the opening copy change.
- Exercise preview links, design-start actions and modified-design handoff; check that an existing valid draft is not replaced.
- Exercise the experience selector and customization controls, including reset and phone/desktop preview modes.
- Check plan selection, questions, navigation anchors and the phone sticky action; run the existing tests covering hero experiments and design handoff.
- Resolve fresh build errors before reporting completion. Report any imagery as generated/inspiration rather than real customers or available templates.

## Out of scope
New ready-to-use template families, changes to the customer editor, new capabilities, price/fee changes, sign-in changes, infrastructure work and advertising campaign changes. The supplied concept images are not a request to silently add new builder templates.
