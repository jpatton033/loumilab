# Sites template and screenshot refinement

A targeted visual update only. Existing customer websites, selected themes, prices, billing, navigation and unrelated sections stay unchanged.

## 1. Improve the four real sample sites

Refine the separate demonstration configurations in `src/lib/orders/builder/presets.ts`; these are not existing merchant designs.

- **Northline — Online Store:** keep the Northline name, monochrome identity and existing photography. Improve the editorial collection rhythm and make shopping actions visible.
- **Ember Kitchen — Food & Ordering:** use a warmer hospitality identity, realistic menu categories and item descriptions, visible prices and order buttons, plus clear pickup and delivery details near the menu.
- **Business Website:** replace the generic cleaning demonstration with an independent architecture studio using supported hero, services, portfolio, about and contact sections.
- **Creative Website:** turn the creative sample into a curated multidisciplinary portfolio with large project imagery, selected work, about and contact content; commissions remain supported below the portfolio.

Add realistic sample-only product descriptions and action labels through the existing `SitePreview` card renderer. Use existing photography and the existing schema/renderer; no fake interfaces or unavailable features.

## 2. Replace the moving design carousel

Below **“A starting point. Not a limitation.”**:

- Remove auto-rotation, auto-panning, fixed-height clipping and perspective/device effects.
- Show one prominent, straight-on, stationary Northline screenshot captured from the actual shared Sites renderer.
- Preserve the headline, supporting copy and “Start with this template” / theme exploration actions.
- Let the image container follow the screenshot’s natural aspect ratio so Northline’s footer and bottom content are never clipped.

## 3. Standardize marketing screenshots

- Capture the four improved sample sites from the real renderer at high resolution, with intentional compositions that include navigation and meaningful functionality.
- Save optimized WebP assets through Lovable Assets.
- Use the same actual screenshots in the four-experience section on `/sites` and the curated Sites section on `/`.
- Use responsive containers with `object-contain` or natural height, never accidental `object-cover` cropping. Do not reintroduce “Free. $15. $29.”
- Keep the interactive “Make it yours” customization area unchanged.

## 4. Verification

- Inspect both homepages at 1920, 1440, 1024, 768 and 390 pixels.
- Confirm all four identities are distinct; Food shows a real menu, prices, ordering actions and pickup/delivery; Northline’s bottom is visible; screenshots remain still; no horizontal overflow or console errors.
- Check reduced motion and existing theme-start links.
- Run the existing test suite and review the build log.
- Save before/after comparison screenshots for the changed showcases.

## Technical notes

Changes are limited to sample data, shared sample-preview presentation, the design showcase component and marketing image references. No database, payment, entitlement or merchant-site migration is needed. New sample fields remain plain validated data and do not alter the published merchant schema.
