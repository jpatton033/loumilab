// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.
// Static routes plus published storefronts and published Knowledge Center articles.
import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { SEO_ROUTES } from "../src/data/seoRoutes";

const BASE_URL = "https://loumilab.com";

interface Entry {
  path: string;
  /** Only ever a real per-page change date from the database; never the build date. */
  lastmod?: string;
}

const staticEntries: Entry[] = Object.entries(SEO_ROUTES)
  .filter(([, r]) => !r.noindex)
  .map(([path]) => ({ path }));

function readEnv(): Record<string, string> {
  const env: Record<string, string> = { ...(process.env as Record<string, string>) };
  try {
    for (const line of readFileSync(resolve(".env"), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2];
    }
  } catch {
    /* no .env */
  }
  return env;
}

async function rest<T>(url: string, key: string, query: string): Promise<T[]> {
  try {
    const res = await fetch(`${url}/rest/v1/${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return [];
    return (await res.json()) as T[];
  } catch {
    return [];
  }
}

async function localBusinesses(url: string, key: string): Promise<{ slug: string }[]> {
  try {
    const res = await fetch(`${url}/rest/v1/rpc/search_local_businesses`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ _q: null, _place: null, _radius_miles: 25, _category: null, _pickup: false, _delivery: false, _accepting: false, _featured_only: false, _limit: 500 }),
    });
    if (!res.ok) return [];
    return ((await res.json()) as { slug?: string }[]).filter((r): r is { slug: string } => !!r.slug);
  } catch {
    return [];
  }
}

const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : undefined);

async function dynamicEntries(): Promise<Entry[]> {
  const env = readEnv();
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];

  const [stores, articles, dotIssues, sections, local] = await Promise.all([
    rest<{ slug: string; updated_at?: string }>(
      url,
      key,
      "merchant_storefronts?select=slug,updated_at&is_published=eq.true&status=eq.published",
    ),
    rest<{ slug: string; updated_at?: string; kc_sections: { slug: string } | null }>(
      url,
      key,
      "kc_articles?select=slug,updated_at,kc_sections(slug)&status=eq.published&noindex=eq.false&canonical_url=is.null",
    ),
    rest<{ slug: string; updated_at?: string }>(url, key, "dot_issues?select=slug,updated_at&status=eq.published"),
    rest<{ slug: string }>(url, key, "kc_sections?select=slug&is_visible=eq.true"),
    localBusinesses(url, key),
  ]);

  return [
    ...sections.map((s) => ({ path: `/resources/${encodeURIComponent(s.slug)}` })),
    ...dotIssues.map((i) => ({
      path: `/the-dot/issue/${encodeURIComponent(i.slug)}`,
      lastmod: day(i.updated_at),
    })),
    ...local.map((l) => ({ path: `/sites/local/${encodeURIComponent(l.slug)}` })),
    ...stores.map((s) => ({
      path: `/orders/store/${encodeURIComponent(s.slug)}`,
      lastmod: day(s.updated_at),
    })),
    ...articles
      .filter((a) => a.kc_sections?.slug)
      .map((a) => ({
        path: `/resources/${a.kc_sections!.slug}/${encodeURIComponent(a.slug)}`,
        lastmod: day(a.updated_at),
      })),
  ];
}

function render(entries: Entry[]) {
  const urls = entries.map((e) =>
    [
      "  <url>",
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      "  </url>",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, "</urlset>", ""].join("\n");
}

const entries = [...staticEntries, ...(await dynamicEntries())];
writeFileSync(resolve("public/sitemap.xml"), render(entries));
console.log(`sitemap.xml written (${entries.length} entries)`);
