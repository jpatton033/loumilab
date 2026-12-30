# Sites slideshow and usable editorial designs

## Goal

Turn the website discovery area into a cohesive slideshow, make Atelier, Bloom, FORM and Gather real editable starting designs, and connect them consistently to the Themes page. Combine close visual fidelity with usable Sites editing—not flattened screenshot websites or generic substitutes.

Keep the five-scene video opening and its copy, destinations and playback unchanged.

## 1. Make website discovery a slideshow

- Replace the static website grid in the “Make your collection the main event.” area with one generous slideshow, starting with Avara and retaining the existing business, creative, services, retail and food samples.
- Include the four new editorial designs once they are implemented.
- Keep the featured introduction; give each active slide its own clear name, industry, description, “Preview website” and “Use this design” actions. Both actions always target the currently displayed design.
- Use a stable preview frame and restrained fades, avoiding large page-height jumps between samples.
- Add previous/next, an understandable slide position, direct selection, phone swipe and pause/play. Use calm auto-advance only while the slideshow is visible; stop rotation during keyboard focus or pointer interaction, and disable automatic motion for reduced-motion preferences.
- Keep previews readable on phones, tablets and desktop. Do not mount every full website at once.
- Preserve the separate “Make it yours” customization experience rather than replacing it with a second copy of this gallery.

## 2. Build all four editorial starting designs

Create additive sample designs alongside the existing samples, using the same design data and renderer as public sites and the editor.

| Design | Visual direction to preserve | Editable website content |
| --- | --- | --- |
| Atelier | Warm neutral fashion photography, oversized dark type, collection-led rhythm | Collection opening, products, brand story and contact/policy pages |
| Bloom | Cream and burgundy, beauty portrait, botanical product imagery, generous editorial rhythm | Skincare opening, products, brand story and contact pages |
| FORM | Architectural light and shadow, strong sans-serif headings, contrasting project imagery | Studio introduction, services, project portfolio and inquiry/contact pages |
| Gather | Candlelit dining, warm ivory, deep olive imagery and inviting editorial headings | Restaurant opening, menu, dining story, hours and contact/request information |

- Aim for close composition, image placement, hierarchy and mood. Adapt overlaps and asymmetric arrangements where necessary for readable mobile layouts and real editing.
- Use supported text, photo, palette, font, section, page and image-position controls first. Do not change existing customer layouts globally to match a reference.
- Keep every displayed heading and product/service description as editable text. Do not use a full reference screenshot as the website itself.
- Extract suitable text-free photography from supplied concepts where it remains usable; otherwise create original complementary still photography. Do not stretch tiny crops or embed reference navigation and text into photos. No new video production.
- Use sample names, prices and business details only as clearly labeled demonstration content. Do not add fabricated reviews or claims of real customers.
- Show only actions supported by Sites. A dining request is not advertised as confirmed table-booking availability; newsletter, search, account and cart icons from the references are not copied as nonworking controls.
- Keep selling samples compatible with current product-section requirements. FORM remains a studio/service starting design; it must not silently activate commerce.
- Label the new designs as available starting designs only after their previews and setup handoff work. Replace the current “concepts, not selectable templates” treatment with real previews and selection actions.

## 3. Make Themes cohesive without conflating themes and designs

The current Themes page presents six structural themes; the new editorial concepts are complete starting designs, not automatically four additional structural themes.

- Preserve the six theme choices and existing theme-start behavior.
- Add a clearly named editorial starting-design collection featuring Atelier, Bloom, FORM and Gather, using the same names, imagery, descriptions and preview/start actions as the Sites homepage.
- Explain the distinction briefly: a starting design supplies a complete sample website; a theme changes its presentation.
- Bring the page’s surrounding presentation into the same obsidian, ivory, hairline-border and generous-preview direction as Sites, while allowing individual website previews to retain their own palettes.
- Keep the existing Themes opening image; no replacement video is part of this request.
- Link from the homepage editorial collection to the matching Themes collection and from Themes to each public preview.
- Choosing an editorial design carries its complete look into setup; do not immediately reapply a generic theme and erase the reference styling.

## 4. One consistent preview and creation journey

- Keep one shared sample catalog and design factories for homepage discovery, editorial cards, Themes, public preview and customization.
- Add all four designs to the public preview lookup and the relevant sample selectors. Preserve existing sample keys and links.
- Ensure images shown in marketing are captured from the actual implemented designs, not from the aspirational reference screenshots. Refresh captured previews for changed surfaces only.
- Carry the selected design and appropriate website type into setup and sign-up through the existing handoff. Preserve a returning merchant’s valid saved draft.
- Keep tracking tied to the actual selected design and originating surface.

## Technical implementation order

1. Check the live hero-experiment state before changing the landing page; if running, record the changed landing-page period without altering hero assignment.
2. Build the four additive designs in the shared preset/catalog structure using existing validated fields and layout options.
3. Prepare independent photo assets and validate every design. Retain existing trusted-image restrictions and draft/live separation.
4. Wire public previews and selection; then capture real rendered previews.
5. Implement the gallery slideshow and convert editorial concept cards into available design cards.
6. Update Themes and relevant sample selectors from the shared catalog.
7. Review all start-design handoff paths. If touching pending-design storage, centralize the paired design/template storage operations while preserving setup’s non-consuming read and the editor’s saved-draft precedence.

No database schema change is planned. If a reference truly needs a new persisted layout option, expand the implementation plan explicitly before adding it; keep client and publication validation aligned and preserve legacy defaults. Do not weaken validation to make an image or design pass.

## Verification

- Add regression tests for all four valid designs, catalog/preview consistency, correct active-slide actions and design selection from both homepage and Themes.
- Test that theme switching retains content and that selected editorial styling survives the setup handoff.
- Test paired handoff storage if changed, including expired/invalid selections and returning-account draft precedence.
- In the browser, exercise slideshow cycling and wraparound, direct selection, pause/play, focus behavior, swipe, reduced motion and correct preview/start links.
- Review each new public preview and representative editing controls. Confirm desktop, tablet, 778×665, 393×706 and narrow-phone layouts, image loading, text contrast, stable slideshow height and no horizontal overflow.
- Verify the existing video opening, customization controls, Themes choices and setup flow remain intact.
- Confirm publication validation accepts the new designs without publishing or changing a real customer site. Report any authenticated publish path that cannot be exercised.

## Out of scope

- Replacing the cinematic opening or producing additional films.
- Changing prices, plans, payments, sign-in, integrations or customer sites.
- New reservation engines, newsletters or unsupported controls copied from the reference images.
- A general editor rebuild, unrestricted positioning or four new structural theme families.

## Acceptance criteria

The discovery area is one usable slideshow; all four editorial designs visibly reflect the supplied references, render as real editable websites, and can be previewed and selected from both Sites and Themes. Existing designs, theme choices, customer drafts and the cinematic opening remain intact.