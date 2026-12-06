# Modular by design — Sites and Loumilab homepage refinements

A refinement of the current pages. Look, structure, prices, plans, billing and links stay as they are.

## Sites homepage (/sites)

1. **Hero** — keep "Free to start. Built to grow." Add one small line: "Modular by design. Independent by nature."
2. **New "Modular by design." section**, placed right after the four website experiences (near the top).
   - "One foundation. More possibilities." plus the brief's description.
   - Interactive layout: the website in the centre, tools around it (Commerce, Food & Ordering, Customer Management, Appointments, Invoicing & Estimates, Marketing, Automation, Analytics, Documents, Cybersecurity, Business Email, Domains).
   - Picking a tool shows what it does, how it helps, what it connects to, a real example, and whether it is Available, Coming soon, or a Service. Available tools show a real screen from the app where one exists.
   - Nothing unavailable can be bought. Availability is read from the existing tool list, and I'll make it readable for visitors who aren't signed in so "Available" shows correctly. That list is public product information, nothing private.
   - Seven benefit lines: start with what you need, add when ready, and the rest from the brief.
3. **"Different businesses. Different needs. One foundation."** — the existing business picker is expanded to the brief's four examples: Photographer, Retailer, Food business and Service business. Each shows its starting site, the tools it adds step by step (unbuilt ones marked "Coming soon"), and one line on how customer details move between tools without being typed twice.
4. **"Your software should fit your business. Not the other way around."** — a quiet two-column comparison, "Traditional approach" next to "Modular approach". No competitor names. Ends with "More than a website. Less than everything you don't need."
5. **How it works** — the steps become: Choose, Customize, Publish, Connect the tools you need, Expand as you grow.
6. **Pricing** — add one line saying plans are the foundation and optional tools come later. Free $0, Plus $15 and Pro $29 stay unchanged, and no tool or bundle prices are shown.
7. **Closing** — "Start with what you need. Build what comes next." with "Create your website today. Connect more possibilities tomorrow."

## Loumilab homepage (/)

1. **Featured Sites section** — remove "Free. $15. $29." and its supporting line. Add "Modular by design." with the brief's short line. Keep the "Explore Sites" and "Create your site" buttons.
2. **Four website previews** — swap the current images, including the photo of a woman used for Food & Ordering, for real screenshots of the four sample sites. They'll be captured from the Sites renderer at one fixed browser size and saved as optimised images. They'll use one shared shape with nothing important cut off, so header, navigation and hero all stay visible. Food & Ordering will show the menu, prices, order buttons and pickup details from the fictional sample business. Each preview links to its live example on /sites.
3. **Products section** — add "Technology should adapt to you." with the brief's statement. It's worded so it doesn't suggest Spaces or Senti work the same way.

## Checks

- Desktop, tablet and phone screenshots of both pages, with no overflow and no cropped previews.
- Reduced-motion check of the interactive section.
- Existing tracking still fires. The tool picker reuses the current "tool explored" event.
- The pricing page is unchanged, and existing tests pass.

## Technical details

- Reuse `ModuleEcosystem.tsx` (extended), `src/data/orders/homepage.ts` (module details and paths) and the `useModuleCatalog` status. Add a public, safe-fields-only catalog read (key and status) with an anon grant so anonymous status is right.
- Screenshots: a Playwright capture of `SitePreview` for presets streetwear, catering, home and creative at 1280x1600. Saved as WebP through lovable-assets and lazy-loaded, using `aspect-[4/5] object-top` with a matched capture ratio so nothing is cropped by accident.
- No new paid services and no changes to URLs or navigation.
