// IndexNow lets Bing (and Yandex, Naver, Seznam) learn about new or changed pages right away.
// The key is public by design: search engines read it from the key file on the site.
export const INDEXNOW_HOST = "loumilab.com";
export const INDEXNOW_KEY = "71c6a15ab98ca51d5b378e7bda268316";
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_MAX_URLS = 10000;

/** Keeps only https://loumilab.com page addresses, without duplicates. */
export function cleanUrls(urls: string[]): string[] {
  const out = new Set<string>();
  for (const raw of urls) {
    try {
      const u = new URL(raw);
      if (u.protocol === "https:" && u.hostname === INDEXNOW_HOST && !u.username && !u.port) {
        u.hash = "";
        out.add(u.toString());
      }
    } catch { /* skip */ }
  }
  return [...out].slice(0, INDEXNOW_MAX_URLS);
}

export const sitemapUrls = (xml: string): string[] =>
  [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
