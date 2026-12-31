# The Dot. — Editorial Typography Readability

## Goal
Refine typography throughout The Dot. so the publication remains artistic and editorial while becoming easier to read on phones and desktops. Preserve the existing layouts, photography, color palette, approved logos and functionality.

## Current typography
- The publication uses Bodoni Moda for `.dot-serif` headlines and Space Grotesk for supporting text and interface elements.
- Bodoni Moda is already loaded in weights 400 and 500 with an optical-size axis; `.dot-serif` currently selects weight 400 and `letter-spacing: -.055em`.
- The mobile opening headline currently uses `clamp(3.65rem, 14vw, 6rem)` with `line-height: .91`, making its minimum size 58.4px.
- Article bodies already use comfortable sans-serif text, but small metadata, tight display lettering and several very large statements need a consistent readability review.

## Implementation

### 1. Keep Bodoni Moda, with a more readable treatment
- Retain Bodoni Moda rather than introducing Playfair Display or another replacement.
- Use the already-loaded 500 weight for major headlines, issue titles, pull quotes and selected editorial statements; keep body and interface text in Space Grotesk.
- Enable optical sizing and moderate the extreme negative tracking so thin letterforms remain distinct without losing the refined high-contrast character.
- Keep the approved bold The Dot. wordmark and blue dot unchanged.

### 2. Create a consistent publication type scale
- Scope all changes to The Dot.’s existing publication styles and components.
- Distinguish expressive display text from reading text: serif for headlines, quotations and selected statements; highly legible sans-serif for article bodies, descriptions, navigation, links, forms and controls.
- Use more open headline line heights, approximately 1.0–1.12 depending on size, and comfortable body leading around 1.65–1.75.
- Maintain comfortable article measure and paragraph spacing; avoid long lines, cramped text blocks and excessive uppercase or wide tracking in small metadata.
- Adjust responsive wrapping with balanced text and sensible maximum widths. Preserve intentional desktop line breaks, but prevent forced breaks from creating awkward mobile lines.

### 3. Reduce the mobile opening headline
- Reduce the phone hero headline by approximately 15–20%: target roughly 48–50px where the current minimum is 58.4px, with a proportionally smaller responsive scale.
- Slightly open its line height so the smaller title remains clear rather than compressed.
- Keep the existing opening composition and still photography; the smaller title should reveal more of the photograph and introductory content without moving or replacing them.
- Leave the desktop editorial composition visually intact apart from the improved weight, spacing and wrapping.

### 4. Protect contrast without changing the palette
- Verify text on ivory, monochrome, burgundy and forest surfaces, including muted metadata, links, buttons, form labels and the reflection reveal.
- Check the opening title where it overlaps photography. Use existing ink/ivory tokens and, only if necessary, a restrained local contrast treatment; do not replace photographs or introduce new colors.
- Preserve visible keyboard focus and ensure interactive text remains readable in default, hover and focus states.

### 5. Preserve everything outside typography
- Do not change issue layouts, image selections, presentation themes, routes, SEO, subscriptions, the soft gate, reflection behavior, publishing workflows or email design.
- Do not change other Loumilab pages, site-wide fonts or the shared brand palette.
- Make no database or content changes.

## Verification
- Check the publication homepage and a real published issue at 320px, 393px, 768px and 1280px widths.
- Exercise representative Classic, Cover story and Photo essay presentations across ivory, monochrome, burgundy and forest themes, including long titles, subtitles, pull quotes, reflections and rich article content.
- Confirm no clipped letters, horizontal overflow, unintended overlaps or awkward forced wrapping; confirm the mobile hero reduction and improved visibility of photography and introductory content.
- Check keyboard navigation, focus visibility, form controls and reduced-motion behavior.
- Run the existing publication and full regression tests and confirm the build is clean. Add no styling-only snapshot tests.

## Technical details
- Primary files: `src/index.css`, `src/components/brand/flow/Flow.tsx`, `src/pages/thedot/Index.tsx`, `src/pages/thedot/Issue.tsx`, `src/components/thedot/Reflection.tsx` and `src/components/thedot/IssueRichContent.tsx` only where needed.
- Reuse the existing Google Fonts Bodoni Moda 400/500 optical-size loading; no additional font dependency is required.
- Keep typography rules scoped with `.dot-publication`, `.dot-serif`, `.dot-cover-title` and related publication classes rather than changing global brand typography.

## Completion criteria
The Dot. retains its contemporary magazine character, with clearer Bodoni headlines, a smaller and more balanced mobile opening, comfortable article reading and reliable contrast across every existing presentation.
