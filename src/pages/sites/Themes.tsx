import { useCallback } from "react";
import CustomSolutions from "@/components/brand/CustomSolutions";
import { useNavigate } from "react-router-dom";
import heroImg from "@/assets/heroes/pricing.jpg";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { PageHero, ClosingCta } from "@/components/brand/flow/Flow";
import { Button } from "@/components/ui/button";
import SiteRenderer, { siteCardStyle } from "@/components/orders/builder/SiteRenderer";
import { SHOWCASE, setPendingDesign, type SampleProduct } from "@/lib/orders/builder/presets";
import { SITE_THEMES, applySiteTheme } from "@/lib/orders/builder/themes";
import type { SiteLayout } from "@/lib/orders/builder/schema";

/** Each theme is shown on a different, clearly labeled sample business. */
const SAMPLE_FOR: Record<SiteLayout, string> = {
  essential: "home", editorial: "bakery", studio: "creative", local: "catering", signature: "beauty", expressive: "streetwear",
};

const Products = ({ items }: { items: SampleProduct[] }) => (
  <div className="grid gap-4 sm:grid-cols-3">
    {items.map((p) => (
      <div key={p.id} className="overflow-hidden" style={siteCardStyle}>
        {p.image && <img src={p.image} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />}
        <div className="p-4"><p className="font-semibold">{p.name}</p><p className="mt-1 text-sm opacity-70">{p.price}</p></div>
      </div>
    ))}
  </div>
);

const Themes = () => {
  const navigate = useNavigate();
  const use = useCallback((key: SiteLayout, design: ReturnType<typeof applySiteTheme>) => {
    setPendingDesign(design);
    navigate(`/sites/get-started?theme=${key}`);
  }, [navigate]);

  return (
    <Layout>
      <SEOHead title="Themes | Loumilab Sites" description="Six Loumilab Sites themes — Essential, Editorial, Studio, Local, Signature and Expressive. Each changes layout, not just color, and keeps your content when you switch." path="/sites/themes" />
      <PageHero image={heroImg} title="Six themes. One is yours." lede="Each theme changes the structure of your site, not just its colors. Switch anytime — your words, photos and products stay." />
      <section className="bg-background py-20">
        <div className="section-container space-y-24">
          {SITE_THEMES.map((th) => {
            const sample = SHOWCASE.find((s) => s.key === SAMPLE_FOR[th.key]) ?? SHOWCASE[0];
            const design = applySiteTheme(sample.design(), th.key);
            return (
              <article key={th.key} id={th.key} className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:items-start">
                <div className="lg:sticky lg:top-28">
                  <h2 className="font-hero text-4xl font-semibold tracking-tight">{th.name}.</h2>
                  <p className="mt-4 text-lg text-muted-foreground">{th.summary}</p>
                  <p className="mt-3 text-sm text-muted-foreground">Best for: {th.bestFor}</p>
                  <Button className="mt-6 rounded-full" onClick={() => use(th.key, design)}>Start with {th.name}</Button>
                </div>
                <figure>
                  <div className="max-h-[560px] overflow-hidden rounded-3xl border border-border shadow-sm" aria-label={`${th.name} theme sample`}>
                    <div className="pointer-events-none origin-top">
                      <SiteRenderer design={design} store={{ ...sample.store, name: sample.storeName }} renderProducts={() => <Products items={sample.products} />} />
                    </div>
                  </div>
                  <figcaption className="mt-3 text-xs text-muted-foreground">Sample business: {sample.storeName} · not a real store</figcaption>
                </figure>
              </article>
            );
          })}
        </div>
        <CustomSolutions context="sites_themes" variant="section" className="mt-8" />
      </section>
      <ClosingCta title="Make it yours." lede="Pick a theme now or later. Every theme works on every plan." cta={{ label: "Create your site", to: "/sites/get-started" }} tone="dark" />
    </Layout>
  );
};

export default Themes;
