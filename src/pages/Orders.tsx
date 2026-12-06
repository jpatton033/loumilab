import { lazy, Suspense, useEffect } from "react";
import CustomSolutions from "@/components/brand/CustomSolutions";
import { SITES_CUSTOM_EXAMPLES } from "@/data/customSolutions";
import { MountWhenNear } from "@/components/orders/showcase/SitePreview";
const CustomizeShowcase = lazy(() => import("@/components/orders/showcase/CustomizeShowcase"));
const SiteShowcase = lazy(() => import("@/components/orders/showcase/SiteShowcase"));
const SitesExperiences = lazy(() => import("@/components/orders/home/SitesExperiences"));
const ModuleEcosystem = lazy(() => import("@/components/orders/home/ModuleEcosystem"));
const BusinessPaths = lazy(() => import("@/components/orders/home/ModuleEcosystem").then((m) => ({ default: m.BusinessPaths })));
import { COMPARE, HOW_STEPS, HOME_PLAN_FEATURES, INDEPENDENCE, MODULAR_BENEFITS } from "@/data/orders/homepage";
import CinematicOrdersHero from "@/components/orders/hero/CinematicOrdersHero";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { ORDERS_CTA } from "@/data/orders/cta";
import { trackCtaClick, trackSites } from "@/lib/tracking";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import Reveal from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { pricingHeading, pricingPlans } from "@/data/orders/pricing";
import { COMPETITORS } from "@/data/orders/competitors";
import { Glow } from "@/components/brand/atmosphere";
import dashboardShot from "@/assets/orders/screens/merchant-dashboard-4x3.jpg";

const ordersJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Loumilab Sites",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "Create a website, launch an online store, showcase your work and connect the business tools you need. Start free with 0% Loumilab platform transaction fees.",
    url: "https://loumilab.com/sites",
    publisher: { "@type": "Organization", name: "Loumilab", url: "https://loumilab.com" },
    offers: pricingPlans
      .filter((p) => /^\$\d/.test(p.price))
      .map((p) => ({
        "@type": "Offer",
        name: `${p.name} plan`,
        price: p.price.replace(/[^0-9.]/g, ""),
        priceCurrency: "USD",
        description: [p.description, p.transactionFee].filter(Boolean).join(" "),
        url: "https://loumilab.com/sites/get-started",
      })),
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Loumilab", item: "https://loumilab.com/" },
      { "@type": "ListItem", position: 2, name: "Loumilab Sites", item: "https://loumilab.com/sites" },
    ],
  },
];

const SITES_NAV: [string, string][] = [["Create", "#create"], ["Explore Designs", "/sites/themes"], ["Features", "#features"], ["Business Tools", "/sites/tools"], ["Pricing", "/sites/pricing"], ["Resources", "/resources"]];
const HOME_PLANS = pricingPlans.filter((p) => p.id in HOME_PLAN_FEATURES);
const dark = "relative overflow-hidden bg-atmo-obsidian text-atmo-ivory";
const h2 = "font-hero text-4xl font-semibold leading-tight text-atmo-ivory lg:text-6xl";

const Orders = () => {
  useEffect(() => { trackSites("sites_homepage_viewed"); }, []);
  return (
    <Layout>
      <SEOHead
        title="Loumilab Sites — Free Website Builder, Online Stores & Business Tools"
        description="Create a website, launch an online store, showcase your work and connect the business tools you need. Start free with Loumilab Sites and pay no Loumilab platform transaction fees."
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Products", path: "/products" }, { name: "Loumilab Sites", path: "/sites" }]}
        path="/sites"
        jsonLd={ordersJsonLd}
      />

      {/* 1 · Hero */}
      <CinematicOrdersHero>
        <p className="mb-6 text-xs font-semibold uppercase tracking-[0.16em] text-inverse/75">Loumilab Sites</p>
        <h1 className="font-hero text-5xl font-semibold leading-[1.02] tracking-tight text-inverse sm:text-6xl lg:text-7xl">Free to start. Built to grow.</h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-inverse/85">Create a website. Open a store. Showcase your work. Build a business. Make it yours.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button size="lg" asChild className="bg-background text-foreground hover:bg-background/90"><Link to={ORDERS_CTA.href} onClick={() => trackCtaClick("hero", ORDERS_CTA.variant)}>{ORDERS_CTA.label}</Link></Button>
          <a href="#designs" onClick={() => trackCtaClick("hero-secondary", "explore-designs")} className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-medium text-inverse/85 underline-offset-4 hover:text-inverse hover:underline">Explore designs <ArrowRight className="h-4 w-4" aria-hidden /></a>
        </div>
        <p className="mt-4 text-sm text-inverse/65">Free to start. No platform transaction fees.</p>
        <p className="mt-8 font-hero text-base font-semibold text-inverse/90">Modular by design. Independent by nature.</p>
      </CinematicOrdersHero>

      <nav aria-label="Loumilab Sites" className="border-b border-atmo-ivory/10 bg-atmo-obsidian text-atmo-ivory">
        <div className="section-container flex items-center gap-1 overflow-x-auto py-2 text-sm [scrollbar-width:none]">
          {SITES_NAV.map(([l, h]) => h.startsWith("#")
            ? <a key={l} href={h} className="inline-flex min-h-11 shrink-0 items-center px-3 text-atmo-ivory/75 hover:text-atmo-ivory">{l}</a>
            : <Link key={l} to={h} className="inline-flex min-h-11 shrink-0 items-center px-3 text-atmo-ivory/75 hover:text-atmo-ivory">{l}</Link>)}
          <span className="ml-auto flex shrink-0 items-center gap-1">
            <Link to="/orders/sign-in" className="inline-flex min-h-11 items-center px-3 text-atmo-ivory/75 hover:text-atmo-ivory">Sign in</Link>
            <Link to={ORDERS_CTA.href} onClick={() => trackCtaClick("sites-nav", ORDERS_CTA.variant)} className="inline-flex min-h-10 items-center rounded-full bg-atmo-ivory px-4 font-semibold text-atmo-obsidian">Create your site</Link>
          </span>
        </div>
      </nav>

      {/* 2 · Four experiences */}
      <section id="create" aria-labelledby="exp-title" className={`${dark} scroll-mt-24 py-20 lg:py-28`}>
        <div className="section-container relative">
          <Reveal className="max-w-2xl">
            <h2 id="exp-title" className={h2}>Different businesses. Different websites.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Start with an experience designed around what you do. Customize it into something entirely your own.</p>
          </Reveal>
          <div className="mt-14"><MountWhenNear minHeight={640}><Suspense fallback={null}><SitesExperiences /></Suspense></MountWhenNear></div>
        </div>
      </section>

      {/* 2b · Modular by design */}
      <section id="features" aria-labelledby="eco-title" className={`${dark} scroll-mt-24 pb-20 lg:pb-28`}>
        <Glow tone="teal" className="right-[-10%] top-1/4 h-[30rem] w-[30rem] opacity-40" />
        <div className="section-container relative border-t border-atmo-ivory/10 pt-20 lg:pt-28">
          <Reveal className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-atmo-ivory/60">Your business isn't one-size-fits-all. Your software shouldn't be either.</p>
            <h2 id="eco-title" className={`${h2} mt-4`}>Modular by design.</h2>
            <p className="mt-4 font-hero text-2xl font-semibold text-atmo-ivory/90">One foundation. More possibilities.</p>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Start with a website. Add commerce, customer management, appointments, invoicing and other business tools as your needs evolve. Everything is designed to work together, so growing your business doesn't have to mean rebuilding your technology.</p>
          </Reveal>
          <ul className="mt-10 grid gap-x-8 gap-y-3 text-sm text-atmo-ivory/80 sm:grid-cols-2 lg:grid-cols-4">
            {MODULAR_BENEFITS.map((b) => <li key={b} className="border-l border-atmo-ivory/25 pl-3">{b}</li>)}
          </ul>
          <div className="mt-14"><MountWhenNear minHeight={560}><Suspense fallback={null}><ModuleEcosystem /></Suspense></MountWhenNear></div>
          <p className="mt-6 text-xs text-atmo-ivory/55">Availability is shown as it is today. Tools marked “Coming soon” can't be turned on or bought yet; Business Email and Domains are separate services.</p>
          <CustomSolutions context="sites_home" variant="section" tone="dark" bare title="Modular by design. Custom when needed." items={SITES_CUSTOM_EXAMPLES} className="mt-16 pb-0 lg:pb-0" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(["module_crm", "module_appointments", "module_commerce", "module_invoicing", "module_automation"] as const).map((k) => <CustomSolutions key={k} context={k} tone="dark" />)}
          </div>
        </div>
      </section>

      {/* 3 · Site Studio */}
      <section id="site-showcase" aria-labelledby="showcase-title" className={`${dark} scroll-mt-24 pb-20 lg:pb-28`}>
        <Glow tone="midnight" className="left-[-10%] top-[-10%] h-[34rem] w-[34rem] opacity-60" />
        <div className="section-container relative border-t border-atmo-ivory/10 pt-20 lg:pt-28">
          <Reveal className="max-w-2xl">
            <h2 id="showcase-title" className={h2}>Make it yours.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Your website should reflect your ideas, your work and your business — not the limitations of a template. Try themes, colors, type and layout right here.</p>
          </Reveal>
          <div className="mt-10"><MountWhenNear minHeight={760}><Suspense fallback={null}><CustomizeShowcase /></Suspense></MountWhenNear></div>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" asChild className="bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/90"><Link to={ORDERS_CTA.href} onClick={() => trackCtaClick("make-it-yours", "start-creating")}>Start creating</Link></Button>
            <Link to="/sites/themes" onClick={() => trackSites("theme_explored", { from: "studio" })} className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-medium text-atmo-ivory/85 hover:text-atmo-ivory hover:underline">Explore website designs <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
        </div>
      </section>

      {/* 4 · Design gallery */}
      <section id="designs" aria-labelledby="designs-title" className={`${dark} scroll-mt-24 pb-20 lg:pb-28`}>
        <div className="section-container relative border-t border-atmo-ivory/10 pt-20 lg:pt-28">
          <Reveal className="max-w-2xl">
            <h2 id="designs-title" className={h2}>A starting point. Not a limitation.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Real sample websites, built with the same designs you edit. Every one can be personalized in Site Studio.</p>
          </Reveal>
          <div className="mt-12"><MountWhenNear minHeight={1100}><Suspense fallback={null}><SiteShowcase /></Suspense></MountWhenNear></div>
          <Link to="/sites/themes" onClick={() => trackSites("theme_explored", { from: "gallery" })} className="mt-8 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-atmo-ivory hover:underline">See every theme <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </section>

      {/* 5 · 0% */}
      <section aria-labelledby="fees-title" className={`${dark} py-24 lg:py-32`}>
        <div className="section-container relative grid gap-10 border-t border-atmo-ivory/10 pt-20 lg:grid-cols-2 lg:items-end">
          <Reveal>
            <h2 id="fees-title" className={h2}>Your sales. Your business.</h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-atmo-ivory/75">Sell your products, accept orders and grow your business without giving Loumilab a percentage of every sale. You set your products and prices, and you can start selling on the free plan.</p>
          </Reveal>
          <Reveal delay={120}>
            <p className="font-hero text-[clamp(6rem,20vw,13rem)] font-bold leading-none tracking-[-0.05em] text-atmo-ivory">0%</p>
            <p className="mt-2 font-hero text-2xl font-semibold text-atmo-ivory">Loumilab platform transaction fees.</p>
            <p className="mt-4 text-sm text-atmo-ivory/60">Standard Stripe card processing fees still apply on each payment.</p>
          </Reveal>
        </div>
      </section>

      {/* 6 · Business examples + comparison */}
      <section aria-labelledby="paths-title" className={`${dark} pb-24 lg:pb-32`}>
        <div className="section-container relative border-t border-atmo-ivory/10 pt-20 lg:pt-28">
          <Reveal className="max-w-2xl">
            <h2 id="paths-title" className={h2}>Different businesses. Different needs. One foundation.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Two businesses on Loumilab Sites don't need the same software. Pick an example to see how each one grows.</p>
          </Reveal>
          <div className="mt-12"><MountWhenNear minHeight={420}><Suspense fallback={null}><BusinessPaths /></Suspense></MountWhenNear></div>
        </div>
        <div className="section-container relative mt-24 border-t border-atmo-ivory/10 pt-20 lg:mt-32 lg:pt-28">
          <Reveal className="max-w-3xl"><h2 id="compare-title" className={h2}>Your software should fit your business. Not the other way around.</h2></Reveal>
          <div className="mt-12 grid gap-12 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-atmo-ivory/50">A traditional software approach</p>
              <ul className="mt-5 space-y-3 border-t border-atmo-ivory/12 pt-5 text-atmo-ivory/60">{COMPARE.traditional.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-atmo-ivory/80">Loumilab's modular approach</p>
              <ul className="mt-5 space-y-3 border-t border-atmo-ivory/40 pt-5 text-atmo-ivory">{COMPARE.modular.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
          <p className="mt-6 text-xs text-atmo-ivory/50">Some businesses will still use other software alongside Loumilab — and that's fine.</p>
          <p className="mt-14 max-w-3xl font-hero text-2xl font-semibold leading-snug text-atmo-ivory lg:text-4xl">More than a website. Less than everything you don't need.</p>
        </div>
      </section>

      {/* 7 · How it works */}
      <section id="how-it-works" aria-labelledby="hiw-title" className="relative scroll-mt-24 bg-background">
        <div className="section-container relative pb-16 pt-28 lg:pb-20 lg:pt-36">
          <Reveal className="max-w-2xl">
            <h2 id="hiw-title" className="font-hero text-4xl font-semibold leading-tight lg:text-5xl">How Loumilab Sites works.</h2>
            <p className="mt-4 text-muted-foreground">Design first. You only create an account when you're ready to publish.</p>
          </Reveal>
          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <ol className="grid gap-6 border-t border-border pt-8">
              {HOW_STEPS.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[2.5rem_1fr] gap-2">
                  <p className="font-hero text-sm font-semibold text-muted-foreground">0{i + 1}</p>
                  <div><h3 className="font-display text-lg font-semibold">{s.t}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.d}</p></div>
                </li>
              ))}
            </ol>
            <img src={dashboardShot} alt="The Loumilab Sites dashboard with today's revenue and a queue of orders" loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-xl border border-border object-cover shadow-xl" />
          </div>
        </div>
      </section>

      {/* 8 · Pricing */}
      <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-24 bg-background pb-20 lg:pb-28">
        <div className="section-container border-t border-border pt-16 lg:pt-20">
          <Reveal className="max-w-2xl">
            <h2 id="pricing-title" className="font-hero text-4xl font-semibold leading-tight lg:text-5xl">Free to start. Built to grow.</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">A website should be an opportunity, not another financial barrier. Your plan is the foundation; optional business tools let you shape the rest as you grow.</p>
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
            {HOME_PLANS.map((p) => (
              <div key={p.id} className="flex flex-col bg-background p-7">
                <p className="font-hero text-xl font-semibold">{p.name}</p>
                <p className="mt-3"><span className="font-hero text-5xl font-bold tracking-tight">{p.price}</span><span className="ml-1 text-sm text-muted-foreground">/month</span></p>
                <p className="mt-2 text-sm font-medium">0% Loumilab platform transaction fees</p>
                <ul className="mt-6 space-y-2 text-sm">
                  {HOME_PLAN_FEATURES[p.id].map((f) => (
                    <li key={f.t} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                      <span className={f.soon ? "text-muted-foreground" : ""}>{f.t}{f.soon && <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide">Coming soon</span>}</span></li>
                  ))}
                </ul>
                <Link to={ORDERS_CTA.href} onClick={() => trackSites("plan_selected", { plan: p.name.toLowerCase() })} className="mt-auto pt-8 text-sm font-semibold underline-offset-4 hover:underline">Start on {p.name} <ArrowRight className="inline h-4 w-4" aria-hidden /></Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">{pricingHeading.footnote}</p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Button size="lg" asChild className="rounded-full"><Link to={ORDERS_CTA.href} onClick={() => trackCtaClick("pricing", ORDERS_CTA.variant)}>Create your free site <ArrowRight size={18} /></Link></Button>
            <Link to="/sites/pricing" onClick={() => trackSites("pricing_viewed", { from: "homepage" })} className="inline-flex items-center gap-1 text-sm font-semibold hover:underline">Compare plans <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      {/* 9 · Independence */}
      <section aria-labelledby="ind-title" className="bg-background pb-24">
        <div className="section-container border-t border-border pt-16">
          <h2 id="ind-title" className="font-hero text-4xl font-semibold leading-tight lg:text-5xl">Built around your independence.</h2>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {INDEPENDENCE.map((i) => (<div key={i.t} className="border-t border-border pt-4"><dt className="font-semibold">{i.t}</dt><dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{i.d}</dd></div>))}
          </dl>
        </div>
      </section>

      {/* 10 · Closing */}
      <section className={dark}>
        <Glow tone="midnight" className="left-1/2 top-1/3 h-[30rem] w-[30rem] -translate-x-1/2 opacity-50" />
        <div className="section-container relative px-6 pb-20 pt-32 text-center sm:px-12 lg:pb-28 lg:pt-40">
          <Reveal><h2 className="font-hero text-[clamp(2.25rem,7vw,5rem)] font-semibold leading-[1] tracking-[-0.03em] text-atmo-ivory">Start with what you need. Build what comes next.</h2></Reveal>
          <Reveal delay={140}><p className="mx-auto mt-8 max-w-md text-lg text-inverse-muted">Create your website today. Connect more possibilities tomorrow.</p></Reveal>
          <Reveal delay={260} className="mt-10 flex flex-col items-center gap-3">
            <Button size="lg" asChild className="rounded-full bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/90">
              <Link to={ORDERS_CTA.href} onClick={() => trackCtaClick("closing", ORDERS_CTA.variant)}>{ORDERS_CTA.label} <ArrowRight size={18} /></Link>
            </Button>
            <p className="text-sm text-inverse-muted">Free to start. No platform transaction fees.</p>
            <p className="text-sm text-inverse-muted">Compare alternatives:{" "}
              {COMPETITORS.map((c, i) => (<span key={c.slug}>{i > 0 && " · "}<Link to={`/sites/compare/${c.slug}`} className="font-semibold text-inverse underline-offset-4 hover:underline">{c.name}</Link></span>))}
            </p>
          </Reveal>
          <p className="mt-12 font-hero text-lg font-semibold text-atmo-ivory">Independent by design.</p>
          <p className="mt-4 text-xs text-muted-foreground">
            <Link to="/sites/local" className="underline underline-offset-4 hover:text-foreground">Loumilab Local</Link><span className="px-2">·</span>
            <Link to="/sites/tools" className="underline underline-offset-4 hover:text-foreground">Free Business Tools</Link><span className="px-2">·</span>
            <Link to="/orders/terms" className="underline underline-offset-4 hover:text-foreground">Terms &amp; Conditions</Link><span className="px-2">·</span>
            <Link to="/orders/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy Policy</Link>
          </p>
        </div>
      </section>
    </Layout>
  );
};

export default Orders;
