# The Dot. Newsletter wording

## Goal
Use **“The Dot. Newsletter”** with a capital **N** as the standard public-facing name wherever the website presents The Dot. as a publication. Preserve the existing blue-dot styling, page structure and subscription behavior.

## Public wording updates
- Update the shared The Dot. sign-up component so its masthead, description, email labels, join button, success messages and topic-prompt context use “The Dot. Newsletter”. Keep the existing twice-monthly and unsubscribe wording.
- Update The Dot. landing page: hero and supporting copy, sign-up panel, page title, search description, breadcrumbs and structured data. Keep “A Loumilab Brief” only where it still reads naturally beside the new name.
- Update issue pages: back links, breadcrumbs, browser titles and fallback descriptions. Issue titles and issue content remain unchanged.
- Update the soft reading gate and article engagement prompt, including their join buttons, success messages and accessible labels.
- Update the homepage reading section and issue labels, the Resources navigation description, site-wide search group/placeholder, and The Dot. sign-up calls to action on the Knowledge Center hub, sections and articles.
- Update the public unsubscribe page so its confirmation and return link name “The Dot. Newsletter”.
- Update `/the-dot` in `src/data/seoRoutes.ts` so browser metadata and prerendered search metadata use the same name.

## Scope limits
- Do not change URLs, subscription logic, tracking event names, internal comments, database names or admin screens.
- Do not change email sender names or email templates; this request covers the public website.
- Do not rename the publication to remove “The Dot.”; only add “Newsletter” and adjust immediately surrounding wording where needed for natural English.

## Technical details
- Primary files: `src/components/thedot/TheDotSignup.tsx`, `EngagementPrompt.tsx`, `DotSoftGate.tsx`, `SiteNewsletter.tsx`; `src/pages/thedot/Index.tsx`, `Issue.tsx`, `Unsubscribe.tsx`; `src/pages/Index.tsx`; `src/pages/resources/Index.tsx`, `Section.tsx`, `Article.tsx`; `src/components/SiteSearch.tsx`; `src/data/navigation.ts`; `src/data/seoRoutes.ts`.
- Keep the blue period as a separate styled element where the current markup uses one.
- No database or backend changes are needed.

## Verification
- Search the public frontend for remaining “The Dot.” wording and confirm every publication-facing mention either includes “Newsletter” or is intentionally internal.
- Check the landing page, homepage, navigation/search, Resources sign-up, an article prompt, an issue page and the unsubscribe page at phone and desktop sizes for natural wording and no text overflow.
- Confirm the sign-up button and success wording render through the shared component without changing subscription behavior.
- Confirm the app build/typecheck remains clean.
