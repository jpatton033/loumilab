import { lazy, Suspense, useEffect } from "react";
import CustomSolutions from "@/components/brand/CustomSolutions";
import { SITES_CUSTOM_EXAMPLES } from "@/data/customSolutions";
import { MountWhenNear } from "@/components/orders/showcase/SitePreview";
const CustomizeShowcase = lazy(() => import("@/components/orders/showcase/CustomizeShowcase"));
const HomePlans = lazy(() => import("@/components/orders/home/HomePlans"));
const SitesExperiences = lazy(() => import("@/components/orders/home/SitesExperiences"));
const ModuleEcosystem = lazy(() => import("@/components/orders/home/ModuleEcosystem"));
const BusinessPaths = lazy(() => import("@/components/orders/home/ModuleEcosystem").then((m) => ({ default: m.BusinessPaths })));
import { COMPARE, GROWTH_PATH, HOW_STEPS, INDEPENDENCE } from "@/data/orders/homepage";
import { SITES_FAQ } from "@/data/orders/faq";
import DesignGallery from "@/components/orders/home/DesignGallery";
import SitesEditorial from "@/components/orders/home/SitesEditorial";
import StickyCreateCta from "@/components/orders/home/StickyCreateCta";
import { MODULE_PRICES } from "../../supabase/functions/_shared/sitesPlans";
import CinematicOrdersHero from "@/components/orders/hero/CinematicOrdersHero";
import { useSitesHero } from "@/lib/experiments/sitesHero";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ORDERS_CTA, SITES_FREE_CTA, SITES_REASSURANCE } from "@/data/orders/cta";
import { trackCtaClick, trackSites } from "@/lib/tracking";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import Reveal from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { pricingHeading, pricingPlans } from "@/data/orders/pricing";
import { COMPETITORS } from "@/data/orders/competitors";
import { Glow } from "@/components/brand/atmosphere";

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
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SITES_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  },
];

const SITES_NAV: [string, string][] = [["Designs", "#designs"], ["Create", "#create"], ["Features", "#features"], ["Pricing", "#pricing"], ["Questions", "#questions"], ["Business Tools", "/sites/tools"], ["Resources", "/resources"]];
const dark = "relative overflow-hidden bg-atmo-obsidian text-atmo-ivory";
const h2 = "font-hero text-[clamp(2.25rem,4.6vw,4.5rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-atmo-ivory";
const price = (key: string) => `$${(MODULE_PRICES.find((m) => m.key === key)?.monthlyPriceCents ?? 0) / 100}/mo`;

/** The one main action below the hero, with the same reassurance line everywhere. */
const FreeCta = ({ at, tone = "dark", className = "", children }: { at: string; tone?: "dark" | "light"; className?: string; children?: React.ReactNode }) => (
  <div className={className}>
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Button size="lg" asChild className={tone === "dark" ? "rounded-full bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/90" : "rounded-full"}>
        <Link data-primary-cta to={SITES_FREE_CTA.href} onClick={() => trackCtaClick(at, SITES_FREE_CTA.variant)}>{SITES_FREE_CTA.label} <ArrowRight size={18} aria-hidden /></Link>
      </Button>
      {children}
    </div>
    <p className={`mt-3 text-xs ${tone === "dark" ? "text-atmo-ivory/55" : "text-muted-foreground"}`}>{SITES_REASSURANCE}</p>
  </div>
);
const sideLink = (tone: "dark" | "light") => `inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium underline-offset-4 hover:underline ${tone === "dark" ? "text-atmo-ivory/85 hover:text-atmo-ivory" : "text-foreground"}`;

const Orders = () => {
  useEffect(() => { trackSites("sites_homepage_viewed"); }, []);
  const hero = useSitesHero();
  return (
    <Layout>
      <SEOHead
        title="Loumilab Sites — Free Website Builder, Online Stores & Business Tools"
        description="Create a website, launch an online store, showcase your work and connect the business tools you need. Start free with Loumilab Sites and pay no Loumilab platform transaction fees."
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Products", path: "/products" }, { name: "Loumilab Sites", path: "/sites" }]}
        path="/sites"
        jsonLd={ordersJsonLd}
      />

      {/* 1 · Cinematic opening; shared composition for both phone test variants. */}
      <CinematicOrdersHero videoMode={hero.videoMode} onMedia={hero.onMedia}>
        <h1 className="font-hero text-[clamp(2.6rem,6vw,5rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-atmo-obsidian">Your Business.<br />Beyond Boundaries.</h1>
        <p className="mt-5 font-hero text-lg font-semibold text-atmo-obsidian sm:text-xl">Your vision deserves a website.</p>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-atmo-obsidian/80 sm:text-lg">Build your website, sell your products and manage your digital presence. All in one place.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button size="lg" asChild className="rounded-full bg-atmo-obsidian text-atmo-ivory hover:bg-atmo-obsidian/90"><Link to={ORDERS_CTA.href} onClick={() => trackCtaClick("hero", ORDERS_CTA.variant)}>Get Started <ArrowRight className="h-4 w-4" aria-hidden /></Link></Button>
          <a href="#designs" onClick={() => trackCtaClick("hero-secondary", "explore-designs")} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-atmo-obsidian/30 px-6 text-sm font-medium text-atmo-obsidian transition-colors hover:bg-atmo-obsidian/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dot">Explore Sites <ArrowRight className="h-4 w-4" aria-hidden /></a>
        </div>
        <p className="mt-4 text-xs text-atmo-obsidian/75">Free to start. No platform transaction fees.</p>
      </CinematicOrdersHero>
      <StickyCreateCta />

      <nav aria-label="Loumilab Sites" className="border-b border-atmo-ivory/10 bg-atmo-obsidian text-atmo-ivory">
        <div className="section-container flex items-center gap-1 overflow-x-auto py-2 text-sm [scrollbar-width:none]">
          {SITES_NAV.map(([l, h]) => h.startsWith("#")
            ? <a key={l} href={h} className={`min-h-11 shrink-0 items-center px-3 text-atmo-ivory/75 hover:text-atmo-ivory ${h === "#create" ? "hidden md:inline-flex" : "inline-flex"}`}>{l}</a>
            : <Link key={l} to={h} className="inline-flex min-h-11 shrink-0 items-center px-3 text-atmo-ivory/75 hover:text-atmo-ivory">{l}</Link>)}
          <span className="ml-auto flex shrink-0 items-center gap-1">
            <Link to="/orders/sign-in" className="inline-flex min-h-11 items-center px-3 text-atmo-ivory/75 hover:text-atmo-ivory">Sign in</Link>
            <Link to={SITES_FREE_CTA.href} onClick={() => trackCtaClick("sites-nav", SITES_FREE_CTA.variant)} className="hidden min-h-10 items-center rounded-full bg-atmo-ivory px-4 font-semibold text-atmo-obsidian md:inline-flex">{SITES_FREE_CTA.label}</Link>
          </span>
        </div>
      </nav>

      <SitesEditorial />

      {/* 2 · Sample websites: what you can build, first */}
      <section id="designs" aria-labelledby="designs-title" className={`${dark} scroll-mt-24 py-14 lg:py-24`}>
        <div className="section-container relative">
          <div className="max-w-2xl">
            <p className="mb-5 text-xs uppercase tracking-[0.2em] text-atmo-ivory/60">Real websites. Ready to make yours.</p>
            <h2 id="designs-title" className={h2}>The possibilities.<br />Made tangible.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Preview websites made with Sites. Find a direction for your business, then make it your own — no account needed to explore.</p>
          </div>
          <div className="mt-10"><DesignGallery /></div>
          <FreeCta at="designs" className="mt-10">
            <Link to="/sites/themes" onClick={() => trackSites("theme_explored", { from: "gallery" })} className={sideLink("dark")}>Explore designs <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </FreeCta>
        </div>
      </section>

      {/* 3 · Four experiences */}
      <section id="create" aria-labelledby="exp-title" className={`${dark} scroll-mt-24 pb-20 max-md:hidden lg:pb-28`}>
        <div className="section-container relative border-t border-atmo-ivory/10 pt-20 lg:pt-28">
          <Reveal className="max-w-2xl">
            <h2 id="exp-title" className={h2}>Built around what you do.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Start with an experience designed around what you do. Customize it into something entirely your own.</p>
          </Reveal>
          <div className="mt-14"><MountWhenNear minHeight={640}><Suspense fallback={null}><SitesExperiences /></Suspense></MountWhenNear></div>
        </div>
      </section>

      {/* 4 · Site Studio */}
      <section id="site-showcase" aria-labelledby="showcase-title" className={`${dark} scroll-mt-24 pb-20 max-md:hidden lg:pb-28`}>
        <Glow tone="midnight" className="left-[-10%] top-[-10%] h-[34rem] w-[34rem] opacity-60" />
        <div className="section-container relative border-t border-atmo-ivory/10 pt-20 lg:pt-28">
          <Reveal className="max-w-2xl">
            <p className="mb-5 text-xs uppercase tracking-[0.2em] text-atmo-ivory/60">Try it here. Take it with you.</p>
            <h2 id="showcase-title" className={h2}>Your eye. Your style.<br />Your website.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75">Change the style, colors, type and layout right here. What you make opens in Site Studio when you start.</p>
          </Reveal>
          <div className="mt-10"><MountWhenNear minHeight={760}><Suspense fallback={null}><CustomizeShowcase /></Suspense></MountWhenNear></div>
        </div>
      </section>

      {/* 5 · Modular by design */}
      <section id="features" aria-labelledby="eco-title" className={`${dark} scroll-mt-24 pb-20 max-md:pb-12 lg:pb-28`}>
        <Glow tone="teal" className="right-[-10%] top-1/4 h-[30rem] w-[30rem] opacity-40" />
        <div className="section-container relative border-t border-atmo-ivory/10 pt-20 max-md:pt-12 lg:pt-28">
          <Reveal className="max-w-3xl">
            <h2 id="eco-title" className={h2}>Start with what you need. Add more as you grow.</h2>
            <p className="mt-5 text-lg leading-relaxed text-atmo-ivory/75"><span className="max-md:hidden">Your website can evolve with your business. </span>Begin with a simple site, then turn on selling, bookings, invoicing and other tools only when you need them<span className="max-md:hidden">, without rebuilding anything</span>.</p>
          </Reveal>
          <ol className="mt-10 grid gap-x-8 gap-y-6 max-md:mt-7 sm:grid-cols-2 lg:grid-cols-5">
            {GROWTH_PATH.map((g, i) => (
              <li key={g.t} className="flex flex-col border-t border-atmo-ivory/25 pt-5 max-md:pt-4">
                <p className="text-xs text-atmo-ivory/50">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-2 font-medium text-atmo-ivory max-md:mt-0.5">{g.t}</p>
                <p className="mt-1 text-sm text-atmo-ivory/65">{g.d}</p>
                <p className="mt-auto pt-4 text-[11px] uppercase tracking-wider text-atmo-ivory/70 max-md:pt-1.5">
                  {g.cost === "free" ? "Free" : g.module ? `${g.freeFirst ? "Free · " : ""}add-on ${price(g.module)}` : "Optional add-ons"}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-atmo-ivory/55 max-md:hidden">Free: included on every plan. Add-on: optional, billed monthly, cancel anytime. Coming soon: not available to turn on yet. Plus and Pro raise your page, product and storage limits.</p>
          <div className="mt-14 max-md:hidden"><MountWhenNear minHeight={560}><Suspense fallback={null}><ModuleEcosystem /></Suspense></MountWhenNear></div>
          <p className="mt-6 text-xs text-atmo-ivory/55 max-md:hidden">Business Email and Domains are separate services.</p>
          <Link to="/sites/pricing#tools" onClick={() => trackCtaClick("modular", "tool-prices")} className={`${sideLink("dark")} mt-3 md:hidden`}>See all tools and prices <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          <FreeCta at="modular" className="mt-10 max-md:hidden">
            <Link to="/sites/pricing#tools" onClick={() => trackCtaClick("modular", "tool-prices")} className={sideLink("dark")}>See tool prices <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </FreeCta>
          <CustomSolutions context="sites_home" variant="section" tone="dark" bare title="Modular by design. Custom when needed." items={SITES_CUSTOM_EXAMPLES} className="mt-16 pb-0 max-md:hidden lg:pb-0" />
          <div className="mt-8 grid gap-4 max-md:hidden sm:grid-cols-2 lg:grid-cols-5">
            {(["module_crm", "module_appointments", "module_commerce", "module_invoicing", "module_automation"] as const).map((k) => <CustomSolutions key={k} context={k} tone="dark" />)}
          </div>
        </div>
      </section>

      {/* 6 · 0% */}
      <section aria-labelledby="fees-title" className={`${dark} py-24 max-md:pb-14 max-md:pt-0 lg:py-32`}>
        <div className="section-container relative grid gap-10 border-t border-atmo-ivory/10 pt-20 max-md:gap-5 max-md:pt-12 lg:grid-cols-2 lg:items-end">
          <Reveal>
            <h2 id="fees-title" className={h2}>Your sales. Your business.</h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-atmo-ivory/75">Sell your products, accept orders and grow your business without giving Loumilab a percentage of every sale. You set your products and prices, and you can start selling on the free plan.</p>
          </Reveal>
          <Reveal delay={120}>
            <p className="font-hero text-[clamp(6rem,20vw,13rem)] max-md:text-[4.5rem] font-bold leading-none tracking-[-0.05em] text-atmo-ivory">0%</p>
            <p className="mt-2 font-hero text-2xl font-semibold text-atmo-ivory">Loumilab platform transaction fees.</p>
            <p className="mt-4 text-sm text-atmo-ivory/60">Standard Stripe card processing fees still apply on each payment.</p>
          </Reveal>
        </div>
      </section>

      {/* 7 · Business examples + comparison */}
      <section aria-labelledby="paths-title" className={`${dark} pb-24 max-md:hidden lg:pb-32`}>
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
          <FreeCta at="compare" className="mt-12" />
        </div>
      </section>

      {/* 8 · How it works */}
      <section id="how-it-works" aria-labelledby="hiw-title" className="relative scroll-mt-24 bg-background">
        <div className="section-container relative pb-16 pt-28 max-md:pb-12 max-md:pt-14 lg:pb-20 lg:pt-36">
          <Reveal className="max-w-2xl">
            <h2 id="hiw-title" className="font-hero text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">From possibility<br />to your first page.</h2>
            <p className="mt-4 text-muted-foreground">Design first. You only create an account when you're ready to publish.</p>
          </Reveal>
          <div className="mt-12 max-w-2xl max-md:mt-7">
            <ol className="grid gap-6 border-t border-border pt-8 max-md:gap-4 max-md:pt-6">
              {HOW_STEPS.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[2.5rem_1fr] gap-2">
                  <p className="font-hero text-sm font-semibold text-muted-foreground">0{i + 1}</p>
                  <div><h3 className="font-display text-lg font-semibold">{s.t}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.d}</p></div>
                </li>
              ))}
            </ol>
            <FreeCta at="how-it-works" tone="light" className="mt-10 max-md:hidden" />
          </div>
        </div>
      </section>

      {/* 9 · Pricing */}
      <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-24 bg-background pb-20 max-md:pb-12 lg:pb-28">
        <div className="section-container border-t border-border pt-16 max-md:pt-12 lg:pt-20">
          <Reveal className="max-w-2xl">
            <h2 id="pricing-title" className="font-hero text-4xl font-semibold leading-tight lg:text-5xl">Start free. Move up when you need more.</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">Three plans, published prices. Try Plus or Pro free for seven days, or stay on Free for as long as you like.</p>
          </Reveal>
          <div className="mt-10"><MountWhenNear minHeight={620}><Suspense fallback={null}><HomePlans /></Suspense></MountWhenNear></div>
          <p className="mt-6 text-sm text-muted-foreground">{pricingHeading.footnote} Optional business tools are billed separately, from {price("invoicing")}; several are free.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link to="/sites/pricing" onClick={() => trackSites("pricing_viewed", { from: "homepage" })} className={sideLink("light")}>Compare plans <ArrowRight size={15} aria-hidden /></Link>
            <Link to="/sites/pricing#tools" onClick={() => trackCtaClick("pricing", "tool-prices")} className={sideLink("light")}>View pricing for business tools <ArrowRight size={15} aria-hidden /></Link>
          </div>
        </div>
      </section>

      {/* 10 · Questions */}
      <section id="questions" aria-labelledby="faq-title" className="scroll-mt-24 bg-background pb-20 max-md:pb-14 lg:pb-28">
        <div className="section-container border-t border-border pt-16 max-md:pt-12 lg:pt-20">
          <h2 id="faq-title" className="font-hero text-4xl font-semibold leading-tight lg:text-5xl">Questions, answered.</h2>
          <div className="mt-8 max-w-3xl divide-y divide-border border-y border-border">
            {SITES_FAQ.map(([q, a]) => (
              <details key={q} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45">+</span></summary>
                <p className="pb-5 pr-8 text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
          <FreeCta at="questions" tone="light" className="mt-10" />
        </div>
      </section>

      {/* 11 · Independence */}
      <section aria-labelledby="ind-title" className="bg-background pb-24 max-md:hidden">
        <div className="section-container border-t border-border pt-16">
          <h2 id="ind-title" className="font-hero text-4xl font-semibold leading-tight lg:text-5xl">Built around your independence.</h2>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {INDEPENDENCE.map((i) => (<div key={i.t} className="border-t border-border pt-4"><dt className="font-semibold">{i.t}</dt><dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{i.d}</dd></div>))}
          </dl>
        </div>
      </section>

      {/* 12 · Closing */}
      <section className={dark}>
        <Glow tone="midnight" className="left-1/2 top-1/3 h-[30rem] w-[30rem] -translate-x-1/2 opacity-50" />
        <div className="section-container relative px-6 pb-20 pt-32 text-center max-md:pb-16 max-md:pt-20 sm:px-12 lg:pb-28 lg:pt-40">
          <Reveal><h2 className="font-hero text-[clamp(2.25rem,7vw,5rem)] font-semibold leading-[1] tracking-[-0.03em] text-atmo-ivory">Your next chapter.<br />Starts with your site.</h2></Reveal>
          <Reveal delay={140}><p className="mx-auto mt-8 max-w-md text-lg text-inverse-muted">Create your website today. Connect more possibilities tomorrow.</p></Reveal>
          <Reveal delay={260} className="mt-10 flex flex-col items-center gap-3">
            <Button size="lg" asChild className="rounded-full bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/90">
              <Link data-primary-cta to={SITES_FREE_CTA.href} onClick={() => trackCtaClick("closing", SITES_FREE_CTA.variant)}>{SITES_FREE_CTA.label} <ArrowRight size={18} /></Link>
            </Button>
            <p className="text-xs text-inverse-muted">{SITES_REASSURANCE}</p>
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
