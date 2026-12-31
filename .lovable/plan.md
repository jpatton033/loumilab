# The Dot. — Artistic Editorial Refinement

## Goal
Turn The Dot. into an independent-feeling digital magazine about technology, business, culture, creativity and human perspectives. Make discovery enjoyable without changing its newsletter identity or the rest of Loumilab.

## Confirmed direction
- Use the uploaded screenshots as inspiration only, not as website assets or literal layouts.
- Use still photography, not a looping video.
- Keep the approved bold **The Dot.** wordmark, blue dot and smaller **Newsletter** subline.
- Give The Dot. a publication-specific warm ivory and ink foundation, with selective oxblood, burgundy and evergreen surfaces.
- Use high-contrast serif editorial headlines with Space Grotesk supporting text. The wordmark stays bold sans-serif. This exception does not alter Loumilab’s site-wide typography.
- Reader questions use reflection and reveal: show a question and let the reader reveal an editorial perspective. Collect no answers, votes or personal information.
- Keep email branding and the newsletter invitation unchanged.

## Current foundation
The homepage currently has a photographic PageHero, subscription panel, latest-issue card and archive list. Issue pages already support plain and sanitized rich content, short stories, resource links, a closing thought, cover-image metadata and the existing soft subscription gate.

The editor already supports reusable templates, cover uploads, draft previews, publishing and test emails. The database has no selectable layout, presentation-theme or reader-question fields. Published issues are publicly readable; issue editing and templates are restricted to administrators. Delivery details remain separate from public issue reads.

## Implementation order

### 1. Establish the publication design system
Create scoped editorial styles for The Dot. only:
- Warm ivory `#F5F1E8`, ink `#191919`, oxblood `#5C1929`, burgundy `#782F42`, forest `#203A30` and evergreen `#101F19`.
- A high-contrast serif such as Bodoni Moda for large headlines and statements; readable sans-serif interface text.
- Fine rules, generous margins, deliberately varied image proportions and minimal decoration.
- Blue reserved for the approved dot and small details.
- Burgundy and green used purposefully, not alternating mechanically. No glass surfaces or excessive gradients.

Retain Loumilab’s shared navigation and footer, and support the publication composition through the shared page-flow foundation rather than changing every public page.

### 2. Produce a small original photographic collection
Generate three still images after approval using the Lovable CLI:
1. Monochrome architecture with dramatic geometry, directional light and a small human figure.
2. An oxblood-toned sculptural or folded-paper fine-art composition.
3. An evergreen-toned human-scale architectural or cultural scene.

Create original compositions, not copies of the screenshots. Use photographs without baked-in typography, device mockups or generic office props. Inspect proportions and focal points, optimize delivery, and store the images as Lovable assets. The image-generation estimate is under one credit for three default-model stills, excluding implementation work; no video or unapproved retry batch is included.

Use an issue’s own cover when available. Publication artwork can provide a clearly decorative fallback, never pretend to document the subject of an article.

### 3. Recompose the homepage as a magazine
Proposed reading order:

```text
The Dot. masthead + compact publication links
        ↓
Magazine cover: oversized headline + architectural photograph
        ↓
Latest issue: real title, subtitle, date and reading link
        ↓
Asymmetric issue selections + quiet archive list
        ↓
Typography-led editorial statement / photographic interlude
        ↓
Reflection-and-reveal reader question
        ↓
Evergreen or burgundy subscription composition
```

- Make reading the latest issue and subscribing easy to find without letting the form dominate the opening.
- Use actual published issues and their existing destinations. Do not invent articles, dates, authors or issue counts to fill the design.
- Use different compositions for featured content, supporting selections and the archive instead of repeated cards.
- With few issues, simplify the composition rather than repeat the same issue in several collections.
- Add deliberate loading, empty and failed-load states.
- Preserve existing subscription destinations and source identifiers.

### 4. Add selectable issue presentations
Extend the existing editor with a compact **Presentation** section:
- Layout: **Classic**, **Cover story**, or **Photo essay**.
- Theme: **Ivory**, **Monochrome**, **Burgundy**, or **Forest**.
- Optional pull quote and attribution.
- Optional reader question and reveal text.

Save these settings with the issue and reusable templates. Provide draft previews using the same rendering as the published issue.

Presentation behavior:
- Cover story gives the issue cover and title a strong opening composition.
- Photo essay uses existing cover and rich-content images with generous spacing and preserved proportions.
- Burgundy and forest primarily affect the cover, editorial accents and feature sections; long-form reading remains on a light, comfortable surface.
- Pull quotes remain plain text, not arbitrary HTML or CSS.
- A question is shown only when both the question and editorial perspective are supplied.
- Without a suitable image, layouts fall back gracefully to a typography-led treatment.
- Existing issues retain a safe Classic/Ivory default. Do not rewrite their writing, publishing state or send history.

### 5. Preserve content, security and integration
- Keep `/the-dot`, issue URLs, unsubscribe links and admin destinations.
- Keep SEOHead, canonical addresses, structured data and existing search metadata sources.
- Preserve subscription actions, interest preferences, analytics and the current free-read allowance.
- Keep the full issue content in the page and retain the existing soft gate; do not add a paywall or hide content from crawlers.
- Keep rich HTML sanitization and the styling allowlist intact.
- Preserve administrator-only editing and delivery details accessible only through the existing protected delivery function.
- Presentation changes do not send an email automatically or reset the one-send-per-issue protection.
- Do not change Knowledge Center pages, other products, payment behavior, hosting, DNS or email design.

### 6. Verify the finished experience
- Check desktop at 1280×1800, tablet and phone at 393×852, plus a narrow-phone width.
- Verify typography wraps, natural image proportions, readable contrast, no horizontal overflow and reachable navigation.
- Exercise reflection and reveal with keyboard controls and reduced motion.
- Exercise latest-issue and archive navigation, subscription validation, draft preview and saved presentation reload where signed-in access is available.
- Keep tests for layout/theme validation, safe defaults, template persistence and the no-response-collection interaction.
- Run the relevant editorial, rich-content, read-allowance and subscription tests; fix new build errors.
- Verify that editing a presentation preserves content and send metadata, and that anonymous readers cannot read drafts or delivery details.
- Clearly report any signed-in editor or real email checks that could not be exercised. Do not publish or send a subscriber blast as part of verification.

## Technical details
- Keep shared publication compositions in `src/components/thedot`, presentation helpers in `src/lib/thedot`, and scoped semantic tokens in the existing design system.
- Add one validated `presentation` JSON field to `dot_issues`, with a backward-compatible default. It holds only the requested layout, theme, pull quote, attribution, question and reveal text.
- Verify current live grants, constraints and triggers before the migration; add the presentation field’s explicit public SELECT grant without exposing `emailed_at` or `emailed_count`. Keep current row-level editing restrictions.
- Use fixed layout/theme enums and bounded plain-text fields, validated on both client and database. Never accept arbitrary class names, inline styles or executable markup in presentation settings.
- Include presentation settings in template content and the explicit issue-select list; normalize missing or older settings safely.
- Do not create response tables, poll endpoints or browser-stored reader answers.
- Website presentation settings are separate from email rendering; the existing issue email remains compatible.

## Completion criteria
The Dot. feels like a cohesive contemporary publication across homepage and issue pages. Editors can choose a presentation without disrupting existing content or newsletter delivery. Readers can discover real issues, reflect on questions and subscribe comfortably on every screen size.
