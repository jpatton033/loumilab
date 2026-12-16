# SEO refresh for Google and Bing

## What the review found

Checked today against the live site and Google Search Console (Nov 15 – Dec 12: 1,132 appearances, 7 clicks, average position 15.6).

1. **Old "Orders" addresses are losing their rankings.** Google still ranks the old addresses, for example the food pricing calculator at `/orders/tools/food-pricing-calculator` (162 appearances for "food cost calculator", position 15, 0 clicks). Those old addresses now hand search engines the homepage title and tell them the page *is* the homepage, instead of pointing to the new `/sites/...` page. Ten old addresses are affected.
2. **Bing has not been set up.** There is no Bing Webmaster verification and no fast-notify (IndexNow) for new or changed pages. Google is verified; Bing is not.
3. **Page descriptions for search results are out of date in places.** The About page still says "like Orders"; the AI-crawler summary file still lists "Loumilab Orders" with the old 5% fee and $19/$49 plans; the company details given to search engines link to old `/orders` addresses.
4. **Rich information is only added after the page loads.** Breadcrumbs, article details and page type are added by the browser, so crawlers reading the first response see only the company block. Bing relies on the first response more than Google does.
5. **The best-performing pages have titles that don't match what people type.** People search "food cost calculator" and "can a business refuse cash"; titles can lead with those exact phrases to earn more clicks from positions 5–15.
6. **Housekeeping.** Private areas (`/sites/dashboard`, `/sign-in`, `/spaces/app`, `/senti/studio`, booking and unsubscribe links) are not listed as off-limits to crawlers; the sitemap has no "last updated" dates for main pages (Bing uses them); there is no sitewide share image.

Not checked: the automatic SEO scan cannot run while planning. It runs as the first build step and anything it adds is folded into step 6.

## What will change

### 1. Keep the rankings of the old Orders addresses
- Each old address (`/orders`, `/orders/get-started`, `/orders/pricing`, `/orders/tools`, `/orders/tools/food-pricing-calculator`, `/orders/compare/square|shopify|toast`, `/orders/local`, `/orders/local/join`, each `/orders/local/<business>`, `/orders/custom`) gets its own small forwarding page that names the new `/sites/...` page as the real one and sends visitors there immediately.
- `/orders/store`, receipts, quotes, invoices, sign-in, terms and privacy stay where they are.

### 2. Set up Bing
- Add IndexNow: a key file on the site plus a notify step, so Bing (and Yandex, Naver, Seznam) learn about new and changed pages within minutes. It runs when a Knowledge Center article or The Dot. issue is published, and from a "Notify search engines" button in the admin for a full refresh after publishing the site.
- Add the Bing Webmaster verification tag. **Your part:** sign in at Bing Webmaster Tools and choose "Import from Google Search Console" (about two minutes, no code). If you prefer the tag method, send the code and it goes into the site.
- Name the sitemap for Bing explicitly and keep the crawler rules identical for both engines.

### 3. Refine titles and descriptions
- Food calculator: lead with "Free Food Cost Calculator" and mention catering, per-serving and per-portion costs in the description.
- Cashless article: confirm the title leads with "Can a Business Refuse Cash?" and tighten its description to answer the question directly.
- Homepage, About, Sites, Get Started, Products, Tools, Local and Compare pages: remove leftover "Orders" wording, keep titles under about 60 characters and descriptions under about 155, each one distinct.
- Make the title a visitor sees in the browser match the one search engines receive on every public page.

### 4. Give search engines the rich details up front
- Put page type, breadcrumbs and (for articles and issues) headline, dates, author and image into the first response for every public page.
- Add a "free web tool" description for the food calculator and a product description with the Free / Plus / Pro prices for Sites pricing.
- Update the company block: Sites, Local and Spaces with their current addresses.

### 5. Housekeeping
- Crawler rules: mark the private areas above as off-limits.
- Sitemap: add "last updated" dates to main pages; drop the fields search engines ignore.
- Rewrite the AI-crawler summary file with current products, addresses and prices (Free, Plus $15, Pro $29, 0% platform fees).
- After you publish: resubmit the sitemap to Google and send the full page list to Bing through IndexNow.

### 6. Check and report
- Run the automatic SEO scan and fix what it flags.
- Build the site and confirm, page by page, that each public address returns its own title, description, canonical address and rich details, and that each old Orders address points to its new page.
- Tests for the forwarding list and the sitemap so a renamed page cannot silently lose its forwarding.

## Optional ideas
- A sitewide share image (1200×630) for links shared in messages and social posts. It would be generated in the brand style; say the word and it is added.
- A short "how to price catering food" guide linking to the calculator, to support the search it already nearly ranks for.
- Unknown addresses currently answer as if they were the homepage. A proper "not found" answer needs server rendering, which the app can get by upgrading to Lovable's latest template ([what the upgrade gives you](https://lovable.dev/blog/building-apps-using-tanstack-start)).

## Technical details
- `scripts/prerender-heads.ts`: add a `legacyRedirects` map (old path → new path) that writes `dist/<old>/index.html` with `<link rel="canonical">` to the new URL, `<meta http-equiv="refresh" content="0;url=…">`, `noindex,follow` omitted so the canonical is honoured, and a plain link in the body. Dynamic `/orders/local/<slug>` stubs come from the same `search_local_businesses` call already used. Also emit per-route JSON-LD (`WebPage`, `BreadcrumbList`, `Article` for `kc_articles`/`dot_issues`, `WebApplication` for the calculator, `Product`/`Offer` for Sites pricing) into the static head.
- Route metadata moves to one manifest (`src/data/seoRoutes.ts`) read by `SEOHead` pages, `prerender-heads.ts` and `generate-sitemap.ts`, which closes the known three-places-to-update gap. `LegacyOrdersRedirect` reads the same redirect map.
- `scripts/generate-sitemap.ts`: `lastmod` for static routes from the manifest; remove `changefreq`/`priority`.
- `public/robots.txt`: add `Disallow` for `/sites/dashboard`, `/sign-in`, `/orders/sign-in`, `/spaces/sign-in`, `/spaces/app`, `/spaces/invite/`, `/senti/studio`, `/orders/book/`, `/orders/subscribe/`, `/sites/unsubscribe/`, `/the-dot/unsubscribe`, `/services/business-email/status/`, `/oauth/`.
- IndexNow: `public/<key>.txt`; new staff-only edge function `indexnow-submit` (validates caller as admin, accepts only `https://loumilab.com/` URLs, posts to `api.indexnow.org`); called from the article and issue publish actions and an admin button that submits the sitemap's URLs. No new paid service, no new secret (the key is public by design).
- `index.html`: `msvalidate.01` meta when a code is supplied; updated `Organization` JSON-LD; align `DEFAULT_TITLE`/`DEFAULT_DESCRIPTION` in `SEOHead.tsx` with `index.html`.
- `public/llms.txt` rewritten from the manifest.
- Memory `seo/strategy.md` and the AGENTS.md SEO rules updated to the manifest and redirect map.
- All head changes reach loumilab.com only after the next publish.
