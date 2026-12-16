import { describe, it, expect } from "vitest";
import { cleanUrls, sitemapUrls } from "../../supabase/functions/_shared/indexnow";

describe("IndexNow submissions", () => {
  it("only ever submits https://loumilab.com pages", () => {
    expect(
      cleanUrls([
        "https://loumilab.com/sites",
        "https://loumilab.com/sites",
        "http://loumilab.com/sites",
        "https://evil.example/sites",
        "https://loumilab.com.evil.example/",
        "not a url",
      ]),
    ).toEqual(["https://loumilab.com/sites"]);
  });

  it("reads page addresses from the sitemap", () => {
    expect(sitemapUrls("<urlset><url><loc>https://loumilab.com/</loc></url><url><loc> https://loumilab.com/sites </loc></url></urlset>")).toEqual([
      "https://loumilab.com/",
      "https://loumilab.com/sites",
    ]);
  });
});
