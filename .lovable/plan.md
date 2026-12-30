# Refine The Dot. homepage title

## Goal
Give the title on `/the-dot` a distinctive clean editorial logo treatment inspired by the supplied reference, without copying its script lettering or redesigning the page.

## Design
- Set **The Dot.** on the first line in bold Satoshi, with tighter, carefully balanced letter spacing.
- Keep the period Loumilab Blue; the lettering remains warm ivory against the existing dark photograph.
- Place **Newsletter** on a separate line beneath it in smaller, widely spaced Space Grotesk lettering. Keep the capital N and readable mixed-case wording.
- Center the two lines as one balanced logo, with generous but controlled space between them.
- Scale the title for phones, tablets and computers, keeping “The Dot.” together on one line and avoiding clipping.

## Implementation
The current homepage passes a single-line title into the shared PageHero. Replace only this page’s title content with a two-line typographic treatment inside its existing heading. Use real text and the existing fonts rather than embedding the reference image, so the title stays sharp and accessible at every size.

Use existing semantic colors and keep the shared PageHero’s behavior unchanged. Preserve the accessible heading name “The Dot. Newsletter,” including the period.

## Leave unchanged
- Existing background photograph, introductory label, tagline and navigation buttons.
- Signup form, latest issue, archive and page content.
- Other newsletter logos, issue pages, email templates, Loumilab branding and browser icon.
- All subscription and publishing behavior.

## Verification
Check the running `/the-dot` page at phone, tablet and desktop widths for title hierarchy, spacing, contrast, unclipped text and the correct accessible heading. Confirm Subscribe and Latest issue still lead to their existing sections, and review the latest build checks.
