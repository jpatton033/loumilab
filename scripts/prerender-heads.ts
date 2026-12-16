// Runs after `vite build` (postbuild). Writes dist/<route>/index.html for every public
// indexable route with that route's own title, description, canonical, og/twitter tags
// and a screen-reader-only H1 + summary inside #root, so crawlers that read raw HTML
// never see the homepage head on inner pages. React replaces #root on load.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { LEGACY_REDIRECTS, SEO_ROUTES, routeCrumbs } from "../src/data/seoRoutes";

const BASE_URL = "https://loumilab.com";
const DIST = resolve("dist");

interface Meta {
  path: string; title: string; description: string; ogType?: string; image?: string | null; noindex?: boolean;
  /** Breadcrumb name for this page (dynamic pages). */
  name?: string;
  /** Extra structured data for this page. */
  jsonLd?: Record<string, unknown>[];
  /** When set, this page is only a forwarding stub for an old address. */
  redirectFrom?: string;
}

const S = (path: string, title: string, description: string, name?: string): Meta => ({ path, title, description, name });

const ORG = { "@type": "Organization", name: "Loumilab", url: BASE_URL };

/** Structured data that only some static pages carry. */
const extraJsonLd: Record<string, Record<string, unknown>[]> = {
  "/sites/tools/food-pricing-calculator": [{
    "@context": "https://schema.org", "@type": "WebApplication", name: "Food Cost Calculator",
    applicationCategory: "BusinessApplication", operatingSystem: "Any",
    url: `${BASE_URL}/sites/tools/food-pricing-calculator`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: ORG,
  }],
  "/sites/pricing": [{
    "@context": "https://schema.org", "@type": "Product", name: "Loumilab Sites",
    description: SEO_ROUTES["/sites/pricing"].description, brand: { "@type": "Brand", name: "Loumilab" },
    url: `${BASE_URL}/sites/pricing`,
    offers: [
      { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD", url: `${BASE_URL}/sites/pricing` },
      { "@type": "Offer", name: "Plus", price: "15", priceCurrency: "USD", url: `${BASE_URL}/sites/pricing` },
      { "@type": "Offer", name: "Pro", price: "29", priceCurrency: "USD", url: `${BASE_URL}/sites/pricing` },
    ],
  }],
};

const staticMeta: Meta[] = Object.entries(SEO_ROUTES)
  .filter(([path]) => path !== "/")
  .map(([path, r]) => ({ path, title: r.title, description: r.description, noindex: r.noindex, jsonLd: extraJsonLd[path] }));

/** Old Orders addresses: a stub that names the new page as the real one and forwards visitors. */
const legacyMeta = (extra: Meta[]): Meta[] => [
  ...Object.entries(LEGACY_REDIRECTS).map(([from, to]) => ({ ...S(to, SEO_ROUTES[to].title, SEO_ROUTES[to].description), redirectFrom: from })),
  ...extra.filter((m) => m.path.startsWith("/sites/local/")).map((m) => ({ ...m, jsonLd: undefined, redirectFrom: m.path.replace(/^\/sites/, "/orders") })),
];

function readEnv(): Record<string, string> {
  const env: Record<string, string> = { ...(process.env as Record<string, string>) };
  try {
    for (const line of readFileSync(resolve(".env"), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2];
    }
  } catch { /* no .env */ }
  return env;
}

async function rest<T>(url: string, key: string, query: string, body?: unknown): Promise<T[]> {
  try {
    const res = await fetch(`${url}/rest/v1/${query}`, {
      method: body ? "POST" : "GET",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return [];
    return (await res.json()) as T[];
  } catch { return []; }
}

const clip = (s: string | null | undefined, n = 160) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

const article = (path: string, headline: string, description: string, image: string | null | undefined, published: string | null | undefined, modified: string | null | undefined, author: string | null | undefined) => ({
  "@context": "https://schema.org", "@type": "Article", headline, description,
  ...(image && /^https:\/\//.test(image) ? { image } : {}),
  ...(published ? { datePublished: published } : {}),
  ...(modified ? { dateModified: modified } : {}),
  author: { "@type": "Organization", name: author || "Loumilab" },
  publisher: ORG, mainEntityOfPage: `${BASE_URL}${path}`,
});

async function dynamicMeta(): Promise<Meta[]> {
  const env = readEnv();
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  type Art = { slug: string; title: string; summary?: string | null; author?: string | null; seo_title?: string | null; seo_description?: string | null; og_image_url?: string | null; hero_image_url?: string | null; published_at?: string | null; created_at?: string | null; updated_at?: string | null; kc_sections: { slug: string; title?: string } | null };
  const [sections, articles, stores, local, issues] = await Promise.all([
    rest<{ slug: string; title: string; description?: string | null }>(url, key, "kc_sections?select=slug,title,description&is_visible=eq.true"),
    rest<Art>(url, key, "kc_articles?select=*,kc_sections(slug,title)&status=eq.published&noindex=eq.false&canonical_url=is.null"),
    rest<{ slug: string; name?: string | null; tagline?: string | null; description?: string | null }>(url, key, "merchant_storefronts?select=*&is_published=eq.true&status=eq.published"),
    rest<{ slug: string; display_name?: string | null; name?: string | null; tagline?: string | null; description?: string | null; city?: string | null }>(url, key, "rpc/search_local_businesses", { _q: null, _place: null, _radius_miles: 25, _category: null, _pickup: false, _delivery: false, _accepting: false, _featured_only: false, _limit: 500 }),
    rest<{ slug: string; title: string; subtitle?: string | null; story_title?: string | null; cover_image_url?: string | null; published_at?: string | null; updated_at?: string | null }>(url, key, "dot_issues?select=slug,title,subtitle,story_title,cover_image_url,published_at,updated_at&status=eq.published"),
  ]);
  return [
    ...sections.map((s) => S(`/resources/${s.slug}`, `${s.title} Resources | Loumilab`, clip(s.description || `Loumilab guides on ${s.title.toLowerCase()} for business owners and teams.`), s.title)),
    ...articles.filter((a) => a.kc_sections?.slug).map((a) => {
      const path = `/resources/${a.kc_sections!.slug}/${encodeURIComponent(a.slug)}`;
      const description = clip(a.seo_description || a.summary || a.title);
      const image = a.og_image_url || a.hero_image_url || null;
      return {
        path, name: a.title, title: a.seo_title || `${a.title} | Loumilab`, description, ogType: "article", image,
        jsonLd: [article(path, a.title, description, image, a.published_at ?? a.created_at, a.updated_at, a.author)],
      };
    }),
    ...stores.filter((s) => s.slug).map((s) => {
      const n = s.name || "Storefront";
      return S(`/orders/store/${encodeURIComponent(s.slug)}`, `${n} — Order Online | Loumilab Sites`, clip(s.tagline || s.description || `Order online from ${n} on Loumilab Sites.`), n);
    }),
    ...local.filter((l) => l.slug).map((l) => {
      const n = l.display_name || l.name || "Local business";
      return S(`/sites/local/${encodeURIComponent(l.slug)}`, `${n}${l.city ? ` in ${l.city}` : ""} | Loumilab Local`, clip(l.tagline || l.description || `Discover and order from ${n} on Loumilab Local.`), n);
    }),
    ...issues.filter((i) => i.slug).map((i) => {
      const path = `/the-dot/issue/${encodeURIComponent(i.slug)}`;
      const description = clip(i.subtitle || i.story_title || `${i.title} — A brief from Loumilab.`);
      return {
        path, name: i.title, title: `${i.title} — The Dot. | Loumilab`, description, ogType: "article", image: i.cover_image_url || null,
        jsonLd: [article(path, i.title, description, i.cover_image_url, i.published_at, i.updated_at, null)],
      };
    }),
  ];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function setTag(html: string, re: RegExp, tag: string) {
  return re.test(html) ? html.replace(re, tag) : html.replace("</head>", `    ${tag}\n  </head>`);
}

const jsonLdTag = (blocks: unknown[]) =>
  `<script type="application/ld+json" id="seo-jsonld-route">${JSON.stringify(blocks.length === 1 ? blocks[0] : blocks).replace(/</g, "\\u003c")}</script>`;

function render(template: string, m: Meta) {
  const url = `${BASE_URL}${m.path}`;
  const t = esc(m.title), d = esc(m.description);
  let h = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
  if (m.noindex) h = setTag(h, /<meta\s+name="robots"[^>]*>/, '<meta name="robots" content="noindex,follow" />');
  h = setTag(h, /<meta\s+name="description"[^>]*>/, `<meta name="description" content="${d}" />`);
  h = setTag(h, /<link\s+rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  h = setTag(h, /<meta\s+property="og:title"[^>]*>/, `<meta property="og:title" content="${t}" />`);
  h = setTag(h, /<meta\s+property="og:description"[^>]*>/, `<meta property="og:description" content="${d}" />`);
  h = setTag(h, /<meta\s+property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
  h = setTag(h, /<meta\s+property="og:type"[^>]*>/, `<meta property="og:type" content="${m.ogType ?? "website"}" />`);
  h = setTag(h, /<meta\s+name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${t}" />`);
  h = setTag(h, /<meta\s+name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${d}" />`);
  if (m.image && /^https:\/\//.test(m.image)) {
    h = setTag(h, /<meta\s+property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(m.image)}" />`);
    h = setTag(h, /<meta\s+name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${esc(m.image)}" />`);
  }
  const h1 = t.replace(/\s*\|\s*Loumilab.*$/, "");
  if (m.redirectFrom) {
    // Forward before the app loads, keeping any query and hash; the canonical tells crawlers which page is real.
    const fwd = `<script>location.replace(${JSON.stringify(m.path)}+location.search+location.hash)</script><noscript><meta http-equiv="refresh" content="0;url=${url}" /></noscript>`;
    h = h.replace("</head>", `    ${fwd}\n  </head>`);
    return h.replace(/<div id="root"><\/div>/, `<div id="root"><div class="sr-only"><h1>${h1}</h1><p>This page has moved to <a href="${m.path}">${url}</a>.</p></div></div>`);
  }
  if (!m.noindex) {
    const crumbs = routeCrumbs(m.path, m.name);
    const blocks: unknown[] = [
      ...(m.jsonLd ?? []),
      { "@context": "https://schema.org", "@type": "WebPage", name: m.title, description: m.description, url, isPartOf: { "@type": "WebSite", name: "Loumilab", url: BASE_URL } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${BASE_URL}${c.path}` })) },
    ];
    h = h.replace("</head>", `    ${jsonLdTag(blocks)}\n  </head>`);
  }
  const shell = `<div class="sr-only"><h1>${h1}</h1><p>${d}</p><a href="/">Loumilab</a></div>`;
  return h.replace(/<div id="root"><\/div>/, `<div id="root">${shell}</div>`);
}

const templatePath = resolve(DIST, "index.html");
if (!existsSync(templatePath)) {
  console.log("prerender-heads: dist/index.html missing, skipped");
} else {
  const template = readFileSync(templatePath, "utf8");
  const dynamic = await dynamicMeta();
  const all = [...staticMeta, ...dynamic, ...legacyMeta(dynamic)];
  for (const m of all) {
    const out = resolve(DIST, `.${decodeURIComponent(m.redirectFrom ?? m.path)}`, "index.html");
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, render(template, m));
  }
  console.log(`prerender-heads: wrote ${all.length} route heads`);
}
