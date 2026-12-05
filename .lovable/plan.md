# Loumilab Orders becomes Loumilab Sites

This brief is very large, so the work happens in phases. Each phase leaves the site working. Existing stores, orders, payouts, plans, fees and links stay exactly as they are.

## Phase 1: New name, new pages, safe links
- Rename "Loumilab Orders" to "Loumilab Sites" on public pages, in navigation, search, the footer, merchant screens, sign-in, emails, admin labels and search-engine text. "Orders" stays as the name of the order inbox inside Sites.
- New Sites home page: "Your corner of the internet.", "Create a website. Open a store. Build a business. Make it yours.", "Independent by design." Buttons read "Create your site" and "Explore designs". The current cinematic film and showcase stay in place.
- New addresses /sites, /sites/get-started, /sites/themes, /sites/pricing, /sites/dashboard, /sites/tools and /sites/local. Every old /orders address forwards to its new address, so saved links and QR codes keep working. Checkout, payment returns and current store links stay as they are.
- The website editor is renamed Site Studio.
- Prices, fees and agreements stay the same. Older Terms text that names "Orders" gets a note saying the product is now called Sites.

## Phase 2: Four kinds of website and the new setup flow
- The first setup step asks what kind of site the person wants: Online Store, Food & Ordering, Business Website or Creative Website. The choice sets the starting design, sections and questions. Owners can change it later.
- The setup flow follows the brief's steps: choose a type, tell us about the business, choose a design, make it yours (a simple Site Studio with the live preview), then sign in and publish. Progress is kept through sign-in.
- Business and Creative sites can go live without connecting payments. Payments are needed only before taking money.
- The dashboard menu shows only the tools each site uses, and owners can turn more tools on.

## Phase 3: Site Studio and themes
- Six themes: Essential, Editorial, Studio, Local, Signature and Expressive. They differ in layout, not just color. Switching themes keeps the site's content.
- More sections: announcement bar, services, portfolio, testimonials, FAQ, business hours, contact and quote forms, video, countdown, email signup and others.
- More pages: About, Shop, Menu, Services, Portfolio, Contact, FAQ and policy pages, each with its own title, address and visibility. Policy pages start as clearly labeled templates for the owner to review.
- New design controls cover fonts, spacing, buttons, corners, grids and tablet preview. Custom code and scripts are still not allowed.
- The /sites/themes gallery shows each theme on a clearly labeled sample business.

## Phase 4: Retail selling (planned separately)
Product sizes and colors, stock for each option, collections, shipping, discount codes, preorders, scheduled releases and refunds. All totals are checked on the server. This phase gets its own plan because it changes checkout.

## Phase 5: Domains (planned separately)
A Domains page in the dashboard shows the site address, lets owners connect a domain they already own, and links to domain purchase and Business Email. Store addresses of the form name.loumilab.com go live only after the website-address settings are switched on.

## Not changing
- No new fees and no price changes.
- No existing data is deleted or reset.
- No new logo.
- Spaces and Senti are not touched.

## Technical details
- Routes: add /sites/* in App.tsx and keep /orders/* as client `<Navigate replace>` redirects. Add static 301s for prerendered routes in the prerender/sitemap scripts and update staticMeta.
- Branding text lives in a single `src/data/sites/brand.ts`. Update navigation.ts, products.ts, SEO and JSON-LD, and email templates in the edge functions.
- Phase 2 adds a `site_type` column (text, default 'food' for existing stores) and a `features` jsonb column to merchant_storefronts. Both are additive migrations.
- Phase 3 extends builder/schema.ts, presets.ts and SiteRenderer with new section types and a `pages[]` array, so the showcase and editor keep sharing one schema. Older designs load through a versioned schema upgrade, and server validation is updated to match.
- Analytics keeps the existing event names and adds a `product: "sites"` property, so conversions are not counted twice.
- Tests: redirect map, schema upgrade, theme switching keeps content, and a check that no fee or plan values changed.
