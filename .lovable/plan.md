# Sites and Loumilab homepage refresh

Refresh the two homepages from the brand brief. No changes to pricing, payments, accounts, storefronts or old Orders links. Reuse current pages, imagery, hero video and shared parts; no AI calls, no new paid services.

## Phase 1 — Sites homepage (/sites)
In order, top to bottom:
1. **Hero** — "Your corner of the internet." with the brief's supporting lines, "Create your site" + "Explore designs", and "Free to start. No platform transaction fees." Keep the current cinematic hero film and photo fallback (mobile, slow connections, reduced motion). Final frame line: "Something of your own starts here."
2. **Four website experiences** — "Different businesses. Different websites." Online Store, Food & Ordering, Business Website, Creative Website, each with a real rendered preview from the shared design system, its statement, and a "Start" link into setup with that type picked.
3. **Make it yours** — current interactive customize showcase, recaptioned; "Start creating" / "Explore website designs".
4. **Design gallery** — "A starting point. Not a limitation." Only the six working themes, desktop/mobile toggle, links to the themes page. No premium-theme wording.
5. **Your sales. Your business.** — big "0%" with "Loumilab platform transaction fees", plus a clear line that standard card processing fees still apply. (Fees are already off on live payments.)
6. **Start with a website. Build a business.** — website in the centre, tools around it, read from the module list: available tools look active, others marked "Coming soon". Pick a business type (clothing brand, photographer, food business, service business) to light up its example path. Closing line "More than a website. Less than everything you don't need."
7. **How it works** — five steps from the brief, with real screenshots.
8. **Pricing** — "Free to start. Built to grow." Read from the existing pricing data. Features not built yet (branding removal, enhanced SEO, version history, priority support, custom domains) are shown as "Coming soon", never as included. "Create your free site" / "Compare plans", processing-fee note.
9. **Built around your independence.** — short list using only things that exist today; no uptime, compliance or portability claims.
10. **Closing** — "Something of your own starts here." + "Create your site" + "Independent by design."

Sites menu: Create, Explore Designs, Features, Business Tools, Pricing, Resources, plus "Create your site" and "Sign in". Existing links (Local, tools, dashboard, /orders storefronts, checkout, QR codes) keep working.

## Phase 2 — Main homepage (/)
- Hero: "We build what's next." with the company statement, "Explore Loumilab"; keep current hero imagery.
- Featured Sites block: label, headline, the four experiences, "Free. $15. $29. Start where you are. Grow when you're ready.", "Explore Sites" / "Create your site".
- "Different ideas. One direction." — Sites, Spaces, Senti with their current status wording (Spaces beta, Senti research).
- Studio "Technology with a purpose.", Workflow Optimization "Better technology. Better business.", Managed Services "The infrastructure behind your business." (Domains, Business Email, connected infrastructure; no claim they come with free hosting).
- "Technology deserves a closer look." — The Dot. and Knowledge Center with recent articles from the existing system.
- Closing: "Technology should move us forward." with both actions and "We build what's next."

## Phase 3 — Shared
- Menus/footer/search: replace leftover "Orders" product naming with Sites; keep "Orders" where it means food ordering.
- Page titles and descriptions from the brief for /sites and /, plus raw-page versions for search engines; no duplicate Sites/Orders pages.
- Tracking events: sites_homepage_viewed, website_experience_selected, theme_explored, module_explored, plan_selected, cta_click — through the existing consent-aware tracker, no duplicates.
- Check desktop and phone, links, reduced motion; finish with the completion report from the brief.

## Brief vs. current house style
The brief asks for fewer rounded cards and no decorative blue dots. I'll keep the Blue Dot only where it already marks the brand (not as decoration) and use flatter, editorial layouts in the new sections, without changing the site-wide style.

## Technical details
- Sites page: src/pages/Orders.tsx; experiences + gallery reuse builder/presets.ts and SiteRenderer (SitePreview, MountWhenNear for lazy mount); ecosystem reads src/lib/sites/modules.ts; pricing reads src/data/orders/pricing.ts + _shared/sitesPlans.ts with an explicit "available" flag per feature.
- New pieces: SitesExperiences, ModuleEcosystem, SitesHowItWorks under src/components/orders/home; copy in src/data/orders/homepage.ts.
- Main page: src/pages/Index.tsx reusing Flow/Tiles/story components; nav in src/data/navigation.ts.
- SEO via SEOHead + scripts/prerender-heads.ts staticMeta; events via src/lib/tracking track().
- No database, payment or route changes.
