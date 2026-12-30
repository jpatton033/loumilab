# Simplify The Dot. references across the website

## Goal
Use **The Dot.** as the publication name in ordinary website copy, without routinely adding “Newsletter.” It remains a newsletter, and the word can still describe its format where useful.

## Changes
1. Shorten references on The Dot. homepage, issue pages and unsubscribe page: “The Dot. is a brief…”, “Back to The Dot.” and similar wording.
2. Update shared signup forms, footer invitations, reading prompts and confirmation messages to use “Join The Dot.” and “You're on The Dot.” Keep exactly one period after Dot, avoiding doubled punctuation.
3. Update site navigation, search, homepage issue cards and Knowledge Center invitations to use the same shorter name.
4. Align page titles, search descriptions, breadcrumbs, structured data and accessibility labels with “The Dot.”
5. Preserve the newly approved homepage logo, including its smaller “Newsletter” descriptor beneath “The Dot.” This is a logo treatment rather than an everyday reference. Keep the blue dot and existing layout unchanged.

## Boundaries
No changes to subscription behavior, issue content, email templates, email addresses, admin reports, URLs or internal identifiers. Do not remove generic uses of “newsletter” that explain what readers receive.

## Technical details
The references are present in `src/pages/thedot`, `src/components/thedot`, the main homepage, Knowledge Center pages, `SiteSearch`, `src/data/navigation.ts` and `src/data/seoRoutes.ts`. Update only their publication-name copy. Keep static public metadata in `seoRoutes.ts` and continue rendering it through `SEOHead`.

## Verification
- Search public-facing source for remaining “The Dot. Newsletter” references and inspect any deliberately retained logo wording.
- Check The Dot. homepage, a published issue, shared footer signup, navigation/search and Knowledge Center invitations in the running app.
- Check mobile and desktop for awkward wrapping, double periods and unchanged links.
- Confirm the latest build check passes. Do not submit real subscriptions merely to test copy.