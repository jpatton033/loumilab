# The Dot. — Richer Contrast and Clearer Typography

## Direction

Preserve the established magazine composition, photography, approved wordmark and Newsletter subline. Improve the entire publication’s readability and enrich its surfaces without redesigning the website.

The supplied phone screenshot shows the archive’s delicate serif letterforms. The current shared editorial font is Bodoni Moda at weight 500 with negative tracking; another small weight adjustment is not the proposed solution.

## Typography

- Replace Bodoni Moda within The Dot. with Libre Baskerville, using its stronger letterforms for headlines, archive titles and selected statements.
- Use bold weight for article and archive titles, and regular weight only for larger expressive statements where it remains clear.
- Retune sizes for the new font rather than retaining dimensions blindly. Keep the smaller phone opening established by the previous refinement.
- Remove aggressive negative tracking; use comfortable headline leading, natural word wrapping and balanced lines where helpful.
- Keep article bodies, descriptions, navigation, metadata and interactive controls in the publication’s legible sans-serif. Improve tiny captions and overly spaced metadata where necessary.
- Pay particular attention to long archive titles on phones: clear individual letters, comfortable line spacing and no squeezed lines.

## Richer light contrast

The confirmed direction is pearl-white, pale blush and soft sage, with existing ivory, ink, burgundy and forest retained as anchors. Use pearl #FAF8F4, blush #EFE1DF and sage #E1E9DF as the light surface references, translated into scoped semantic HSL tokens.

- Introduce publication-only light surface tokens, with ink text on pale surfaces.
- Give the latest-issue area a pearl reading surface, the reflection area a subtle complementary light tint, and archive rows gentle separation rather than one uninterrupted cream field.
- Retain forest and burgundy for selective emphasis, complemented by the chosen lighter colors rather than adding more dark bands.
- Keep long-form articles on a quiet light reading surface; preserve the existing four issue presentation options.
- Give links, focus indicators, metadata and controls explicit readable foreground/background pairs. Keep Loumilab Blue reserved for the approved dot and small details.
- Do not mechanically alternate colors or turn the archive into a generic card grid.

## Preserve

No changes to photography, logos, issue content, routes, SEO, subscriptions, reflection behavior, the soft reading gate, publishing, security or email branding. No new issue settings or stored fields are needed.

## Technical scope

- Update the font loading in `index.html` without changing other site fonts or metadata.
- Scope font, surface and contrast rules to the existing publication styles in `src/index.css`.
- Apply targeted presentation classes in the homepage, issue page and shared editorial elements where necessary; keep the shared page opening’s non-editorial variants untouched.
- Keep lighter palette additions as semantic HSL tokens. Existing issue theme values and validation remain unchanged.

## Verification

- Check the homepage, complete archive and a published article at 320, 393, 768 and 1280 pixels, including font-loaded rendering.
- Compare the phone archive with the supplied screenshot, checking letter clarity, long titles, wrapping and horizontal overflow.
- Check all four issue themes and photographic headline backgrounds; target at least 4.5:1 for normal text and 3:1 for large text, using stronger contrast where practical.
- Exercise archive navigation, reflection reveal, subscription validation and the existing reading flow.
- Run the relevant existing regression checks and confirm a clean build. Do not add styling snapshots or change business rules.
