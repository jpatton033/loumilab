import { Atmosphere, Glow, Kicker, Statement, Lede, EditorialImage } from "@/components/brand/atmosphere";
import stairLight from "@/assets/atmosphere/stair-light.jpg";
import runBakery from "@/assets/story/run/bakery-packing.jpg";
import runRetail from "@/assets/story/run/retail-counter.jpg";
import runService from "@/assets/story/run/service-work.jpg";
import runPickup from "@/assets/story/run/customer-pickup.jpg";
import Layout from "@/components/Layout";
import { Link } from "react-router-dom";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useState } from "react";
import { HERO_SCENES, HERO_POSTER, HERO_POSTER_TALL } from "@/data/homeHero";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Scene as CineScene, useSceneProgress } from "@/components/brand/story/Scene";
import { usePublishedArticles } from "@/lib/kc/queries";
import { usePublishedIssues } from "@/lib/thedot/queries";
import { AutoMarquee, LayeredStack, LoopVideo, TimedCrossfade, type Frame } from "@/components/brand/story/Horizontal";
import { FloatingGallery, VideoSequence, type FloatItem } from "@/components/brand/story/Cinematic";
import { MockDashboard, MockSchedule, MockSecurity, MockWorkflow } from "@/components/brand/story/mocks";
import siteHotel from "@/assets/story/sites/hotel.jpg";
import siteArch from "@/assets/story/sites/architecture.jpg";
import siteFlorist from "@/assets/story/sites/florist.jpg";
import siteLaw from "@/assets/story/sites/law.jpg";
import siteFashion from "@/assets/story/sites/fashion.jpg";
import siteMagazine from "@/assets/story/sites/magazine.jpg";
import archVideo from "@/assets/video/home/arch-light.mp4.asset.json";
import heroArchitect from "@/assets/video/home/hero-architect.mp4.asset.json";
import sketchVideo from "@/assets/video/home/sketch-layout.mp4.asset.json";
import archLight from "@/assets/story/home/arch-light.jpg";
import layoutsHands from "@/assets/story/home/layouts-hands.jpg";
import facadeGrid from "@/assets/story/home/facade-grid.jpg";
import floristOrder from "@/assets/story/home/florist-order.jpg";
import storeBuilder from "@/assets/orders/screens/store-builder.jpg";
import merchantDash from "@/assets/orders/screens/merchant-dashboard.jpg";
import market from "@/assets/people/local/market.jpg";
import scLocal from "@/assets/story/screens/local.jpg";
import pvStore from "@/assets/sites-previews/store.webp.asset.json";
import { HOME_HIGHLIGHTS, customHref } from "@/data/customSolutions";
import { trackCustom } from "@/lib/tracking";
import pvFood from "@/assets/sites-previews/food.webp.asset.json";
import pvBusiness from "@/assets/sites-previews/business.webp.asset.json";
import pvCreative from "@/assets/sites-previews/creative.webp.asset.json";

const homeJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Loumilab",
  url: "https://loumilab.com",
  email: "hello@loumilab.com",
  description: "Loumilab develops software, digital infrastructure and technology designed to help people and businesses build, operate and grow.",
  owns: [
    { "@type": "Product", name: "Loumilab Sites", url: "https://loumilab.com/sites" },
    { "@type": "Product", name: "Loumilab Local", url: "https://loumilab.com/sites/local" },
    { "@type": "Product", name: "Loumilab Spaces", url: "https://loumilab.com/spaces" },
  ],
};

const Pic = ({ src, alt, aspect = "aspect-[16/10]" }: { src: string; alt: string; aspect?: string }) => (
  <div className="overflow-hidden rounded-xl border border-inverse/15 bg-ink shadow-2xl">
    <img src={src} alt={alt} loading="lazy" className={`w-full object-cover object-top ${aspect}`} />
  </div>
);

const floatItems: FloatItem[] = [
  { src: siteArch, label: "Architecture studio", to: "/services/website-development", pos: "left-[4%] top-[4%]", w: "w-[46%] sm:w-[30%]", depth: 0 },
  { src: siteFlorist, label: "Florist shop", to: "/services/website-development", pos: "left-[40%] top-[2%]", w: "w-[22%] sm:w-[14%]", depth: 2, aspect: "aspect-[4/5]" },
  { src: merchantDash, label: "Loumilab Sites", to: "/sites", pos: "right-[4%] top-[8%]", w: "w-[40%] sm:w-[26%]", depth: 1, aspect: "aspect-[1914/732] !object-contain bg-ink" },
  { node: <MockDashboard />, label: "Custom software", to: "/services/custom-software", pos: "left-[28%] top-[30%]", w: "w-[58%] sm:w-[36%]", depth: 0 },
  { src: siteFashion, label: "Fashion retail", to: "/services/website-development", pos: "left-[2%] top-[38%]", w: "w-[24%] sm:w-[15%]", depth: 1, aspect: "aspect-[4/5]" },
  { src: siteMagazine, label: "Editorial magazine", to: "/services/website-development", pos: "right-[2%] top-[42%]", w: "w-[38%] sm:w-[24%]", depth: 2 },
  { node: <MockSecurity />, label: "Cybersecurity", to: "/services/cybersecurity", pos: "left-[6%] top-[66%]", w: "w-[54%] sm:w-[30%]", depth: 1 },
  { src: siteHotel, label: "Hospitality website", to: "/services/website-development", pos: "left-[42%] top-[70%]", w: "w-[44%] sm:w-[28%]", depth: 0 },
  { src: scLocal, label: "Loumilab Local", to: "/sites/local", pos: "right-[3%] top-[72%]", w: "w-[22%] sm:w-[14%]", depth: 2, aspect: "aspect-[4/5]" },
  { src: siteLaw, label: "Law firm", to: "/services/website-development", pos: "left-[60%] top-[22%]", w: "w-[30%] sm:w-[18%]", depth: 2 },
];


const statement = [
  { word: "Design", line: "Clear, considered experiences — shaped with people, not just pixels.", media: <LoopVideo src={sketchVideo.url} poster={layoutsHands} className="h-full w-full object-cover" /> },
  { word: "Build", line: "Fast, dependable websites and software, handed over in your name.", media: <img src={facadeGrid} alt="" loading="lazy" className="h-full w-full object-cover" /> },
  { word: "Innovate", line: "Products like Loumilab Sites help small businesses sell directly.", media: <img src={floristOrder} alt="" loading="lazy" className="h-full w-full object-cover" /> },
  { word: "Secure", line: "Security is part of every build, not an add-on at the end.", media: <LoopVideo src={archVideo.url} poster={archLight} className="h-full w-full object-cover" /> },
];

const productStack: Frame[] = [
  { src: storeBuilder, alt: "The Loumilab Sites store builder", caption: "Website builder — templates, colors, sections.", fit: "contain" },
  { src: scLocal, alt: "Loumilab Local business discovery", caption: "Local — free discovery for neighborhood businesses.", fit: "contain" },
  { src: merchantDash, alt: "The Loumilab Sites merchant dashboard", caption: "One dashboard for every order and payout.", fit: "contain" },
  { src: market, alt: "Neighbors shopping at an outdoor market", caption: "Built for the businesses on your street." },
];

const BuildRow = ({ name, to, line, flip, children }: { name: string; to: string; line: string; flip?: boolean; children: React.ReactNode }) => (
  <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
    <div className={`lg:col-span-4 ${flip ? "lg:order-2" : ""}`}>
      <h3 className="font-hero text-3xl font-bold tracking-tight text-inverse lg:text-5xl">{name}</h3>
      <p className="mt-4 max-w-sm text-lg text-inverse-muted">{line}</p>
      <Link to={to} className="mt-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-inverse underline-offset-4 hover:underline">Learn more <ArrowRight size={14} aria-hidden /></Link>
    </div>
    <div className={`lg:col-span-8 ${flip ? "lg:order-1" : ""}`}>{children}</div>
  </div>
);

const studio = [
  { name: "Websites", to: "/services/website-development", line: "Fast, clear sites for shops, studios, firms and brands." },
  { name: "Custom software", to: "/services/custom-software", line: "Dashboards and tools shaped around how your team works." },
  { name: "AI & automation", to: "/services/ai-automation", line: "AI when valuable. Software when sufficient." },
  { name: "Cybersecurity", to: "/services/cybersecurity", line: "Calm, visible protection for the systems you rely on." },
  { name: "Workflow optimization", to: "/services/workflow-optimization", line: "Simpler processes and better use of the tools you have." },
];

const family: { name: string; kind: string; title: string; line: string; tone: string; to: string }[] = [
  { name: "Loumilab Sites", kind: "Product", title: "Build your presence.", line: "Website creation, commerce and connected business tools.", tone: "burgundy", to: "/sites" },
  { name: "Loumilab Spaces", kind: "Product · Beta", title: "Build something useful.", line: "Simplifying the deployment, publishing and sharing of independent software.", tone: "teal", to: "/spaces" },
  { name: "Senti", kind: "Research", title: "Explore how we understand.", line: "Research into language, information, historical context and human understanding.", tone: "copper", to: "/senti" },
];

const siteExperiences = [
  { name: "Online Store", src: pvStore.url, sample: "Northline" }, { name: "Food & Ordering", src: pvFood.url, sample: "Ember Kitchen" },
  { name: "Business Website", src: pvBusiness.url, sample: "Brightside Cleaning" }, { name: "Creative Website", src: pvCreative.url, sample: "Ines Duarte Studio" },
];

const workflow = ["Find workflows that waste time", "Cut software you don't need", "Improve the systems you have", "Automate repetitive steps", "Use AI only where it pays off", "Reduce AI and API spend"];

const managed = [
  { name: "Business Domains", line: "Establish and manage your online identity.", to: "/services/domains" },
  { name: "Business Email", line: "Professional email set up and managed on supported providers.", to: "/services/business-email" },
  { name: "Connected infrastructure", line: "Help keeping the digital systems behind your business in order.", to: "/services" },
];



const Index = () => {
  const [heroPaused, setHeroPaused] = useState(false);
  const heroRef = useSceneProgress<HTMLElement>("exit");
  const { data: articles = [] } = usePublishedArticles({ limit: 6 });
  const { data: issues = [] } = usePublishedIssues(4);

  const reading = [
    ...articles.map((a) => ({ key: `a-${a.id}`, to: `/resources/${a.kc_sections?.slug ?? "articles"}/${a.slug}`, kind: "Knowledge Center", title: a.title, body: a.summary, img: a.hero_image_url })),
    ...issues.map((i) => ({ key: `d-${i.id}`, to: `/the-dot/issue/${i.slug}`, kind: `The Dot. · Issue ${String(i.issue_number).padStart(3, "0")}`, title: i.title, body: i.subtitle, img: i.cover_image_url })),
  ];

  return (
    <Layout>
      <SEOHead
        title="Loumilab — Software, Digital Infrastructure & Business Technology"
        description="Loumilab develops software, digital infrastructure and technology designed to help people and businesses build, operate and grow."
        path="/"
        jsonLd={homeJsonLd}
      />


      {/* 1 Full-bleed film hero */}
      <section ref={heroRef} data-page-hero className="scene-hero relative isolate -mt-16 overflow-hidden bg-[hsl(var(--atmo-obsidian))] text-inverse lg:-mt-20" aria-labelledby="hero-title">
        <div className="scene-hero-media absolute inset-0">
          <VideoSequence clips={HERO_SCENES.map((c) => c.wide)} tallClips={HERO_SCENES.map((c) => c.tall)} poster={HERO_POSTER} tallPoster={HERO_POSTER_TALL} paused={heroPaused} />
        </div>
        <div className="absolute inset-0 bg-ink/25" aria-hidden />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--ink)/0.55)_0%,hsl(var(--ink)/0.15)_55%,transparent_80%)]" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-b from-transparent to-[hsl(var(--atmo-obsidian))]" aria-hidden />
        <div className="scene-hero-dim pointer-events-none absolute inset-0 bg-ink" aria-hidden />
        <div className="scene-hero-copy section-container relative flex min-h-[92svh] flex-col items-center justify-center pb-[max(4rem,env(safe-area-inset-bottom))] pt-32 text-center lg:pt-40">
          <h1 id="hero-title" className="mx-auto max-w-5xl font-hero text-[3.2rem] font-bold leading-[0.95] tracking-[-0.04em] text-inverse sm:text-[5rem] lg:text-[7rem]">
            We build what's next.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-inverse/90 lg:text-xl">
            Software, digital infrastructure and technology designed to help people and businesses build, operate and grow.
          </p>
          <Button size="lg" asChild className="mt-10 bg-background text-foreground hover:bg-background/90"><a href="#sites-feature">Explore Loumilab</a></Button>
          <nav aria-label="Ways in" className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-2">
            {[["Studio", "/services"], ["Products", "/products"], ["Managed Services", "/services/business-email"]].map(([l, h]) => (
              <Link key={h + l} to={h} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-inverse/80 underline-offset-4 transition-colors hover:text-inverse hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{l}</Link>
            ))}
          </nav>
        </div>
        <button type="button" onClick={() => setHeroPaused((p) => !p)} aria-pressed={heroPaused} aria-label={heroPaused ? "Play background film" : "Pause background film"}
          className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-inverse/25 text-inverse/80 transition-colors hover:bg-inverse/10 hover:text-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {heroPaused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
        </button>
      </section>


      <Atmosphere>
        {/* Hero light carries straight into the studio chapter */}
        <Glow tone="midnight" className="-top-40 left-[-10%] h-[38rem] w-[38rem]" />
        <Glow tone="teal" className="top-[22rem] right-[-12%] h-[30rem] w-[30rem] opacity-40" />

        {/* 00 Featured product — Loumilab Sites */}
        <section id="sites-feature" className="section-container relative scroll-mt-24 pb-8 pt-24 lg:pt-32" aria-labelledby="sites-title">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-atmo-ivory-muted">Loumilab Sites</p>
          <Statement id="sites-title">Start with a website. Build a business.</Statement>
          <Lede>Create your website, sell your products, showcase your work and connect the business tools you need.</Lede>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {siteExperiences.map((e) => (
              <li key={e.name}>
                <Link to="/sites#create" className="group block" aria-label={`See the ${e.name} sample on Loumilab Sites`}>
                  <div className="overflow-hidden rounded-xl border border-atmo-ivory/12"><img src={e.src} alt={`${e.sample}, a sample ${e.name.toLowerCase()} made with Loumilab Sites`} width={768} height={960} loading="lazy" decoding="async" className="aspect-[4/5] w-full bg-atmo-ivory/5 object-cover object-top" /></div>
                  <p className="mt-3 font-semibold text-atmo-ivory">{e.name}</p>
                  <p className="text-xs text-atmo-ivory-muted">Sample site: {e.sample}</p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-12 grid gap-8 border-t border-atmo-ivory/12 pt-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="font-hero text-3xl font-bold tracking-tight text-atmo-ivory lg:text-5xl">Modular by design.</p>
              <p className="mt-2 max-w-xl text-atmo-ivory-muted">Start with a website. Connect the tools you need. Expand as your business evolves.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild className="bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/90"><Link to="/sites">Explore Sites</Link></Button>
              <Link to="/sites/get-started" className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-semibold text-atmo-ivory hover:underline">Create your site <ArrowRight size={14} aria-hidden /></Link>
            </div>
          </div>
        </section>

        {/* 01 Technology Studio — editorial list */}
        <section className="section-container relative pb-24 pt-24 lg:pb-36 lg:pt-32" aria-labelledby="build-title">
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
              <Kicker n="01">Loumilab Studio</Kicker>
              <Statement id="build-title">If it doesn't exist, let's build it.</Statement>
              <Lede>From specialized business applications and internal tools to custom SaaS platforms and connected systems, we develop software around what you're trying to accomplish.</Lede>
              <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-atmo-ivory/75">
                {HOME_HIGHLIGHTS.map((h) => <li key={h} className="border-l border-atmo-ivory/20 pl-3">{h}</li>)}
              </ul>
              <div className="mt-6 flex flex-wrap gap-x-6">
                <Link to="/services" onClick={() => trackCustom("custom_solutions_cta_clicked", { source: "home", product: "loumilab" })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-atmo-ivory hover:underline">Explore custom solutions <ArrowRight size={14} aria-hidden /></Link>
                <Link to={customHref("home")} onClick={() => trackCustom("custom_solutions_cta_clicked", { source: "home", product: "loumilab" })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-atmo-ivory/80 hover:underline">Tell us what you're building <ArrowRight size={14} aria-hidden /></Link>
              </div>
              <EditorialImage src={stairLight} alt="Light falling across a concrete stairwell" w={1600} h={1008} className="mt-10 hidden aspect-[4/3] rounded-3xl lg:block" fade="bottom" />
            </div>
            <ol className="lg:col-span-7">
              {studio.map((s, i) => (
                <li key={s.to} className="border-t border-atmo-ivory/12 last:border-b">
                  <Link to={s.to} className="group grid grid-cols-[3rem_1fr_auto] items-baseline gap-4 py-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:py-10">
                    <span className="font-mono text-xs text-atmo-ivory-muted">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="block font-hero text-3xl font-bold tracking-tight text-atmo-ivory transition-transform duration-500 group-hover:translate-x-2 lg:text-5xl">{s.name}</span>
                      <span className="mt-3 block max-w-md text-atmo-ivory-muted">{s.line}</span>
                    </span>
                    <ArrowRight className="text-atmo-ivory/50 transition-colors group-hover:text-atmo-ivory" size={20} aria-hidden />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
        {/* 02 Products */}
        <section className="relative py-24 lg:py-32" aria-labelledby="family-title">
          <div className="section-container relative">
            <Kicker n="02">Products</Kicker>
            <Statement id="family-title">Different ideas. One direction.</Statement>
            <Lede>Building technology that makes complex things more accessible.</Lede>
            <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-atmo-ivory/12 md:grid-cols-3">
              {family.map((f) => (
                <Link key={f.name} to={f.to} className="group block min-h-64 bg-atmo-charcoal/60 p-7 transition-colors hover:bg-atmo-charcoal">
                  <span className="block h-1 w-10 rounded-full" style={{ background: `hsl(var(--atmo-${f.tone}))` }} />
                  <span className="mt-8 block text-xs uppercase tracking-[0.16em] text-atmo-ivory-muted">{f.name} · {f.kind}</span>
                  <span className="mt-2 block font-hero text-3xl font-bold text-atmo-ivory">{f.title}</span>
                  <span className="mt-3 block text-sm text-atmo-ivory-muted">{f.line}</span>
                </Link>
              ))}
            </div>
            <div className="mt-14 grid gap-6 border-t border-atmo-ivory/12 pt-10 lg:grid-cols-[1fr_1.4fr]">
              <h3 className="font-hero text-2xl font-bold text-atmo-ivory lg:text-3xl">Technology should adapt to you.</h3>
              <p className="max-w-2xl text-atmo-ivory-muted">We believe software should be built around the needs of people and businesses. Through connected functionality, flexible architecture and thoughtful design, we're working to make technology more useful without making it unnecessarily complicated.</p>
            </div>
          </div>
        </section>

        {/* 03 Workflow Optimization */}
        <section className="section-container relative py-20 lg:py-28" aria-labelledby="wf-title">
          <div className="grid gap-12 border-t border-atmo-ivory/12 pt-16 lg:grid-cols-2">
            <div>
              <Kicker n="03">Workflow Optimization</Kicker>
              <Statement id="wf-title">Better technology. Better business.</Statement>
              <Lede>Technology should improve how a business operates — not simply introduce another system to manage.</Lede>
              <Link to="/services/workflow-optimization" className="mt-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-atmo-ivory hover:underline">Explore Workflow Optimization <ArrowRight size={14} aria-hidden /></Link>
            </div>
            <ul className="self-end">
              {workflow.map((w) => <li key={w} className="border-b border-atmo-ivory/12 py-4 text-lg text-atmo-ivory">{w}</li>)}
            </ul>
          </div>
        </section>

        {/* 04 Managed Services */}
        <section className="section-container relative py-20 lg:py-28" aria-labelledby="ms-title">
          <div className="border-t border-atmo-ivory/12 pt-16">
            <Kicker n="04">Managed Services</Kicker>
            <Statement id="ms-title">The infrastructure behind your business.</Statement>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {managed.map((m) => (
                <Link key={m.name} to={m.to} className="group block border-t border-atmo-ivory/25 pt-5">
                  <span className="block font-hero text-2xl font-bold text-atmo-ivory">{m.name}</span>
                  <span className="mt-2 block text-sm text-atmo-ivory-muted">{m.line}</span>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-atmo-ivory group-hover:underline">Learn more <ArrowRight size={14} aria-hidden /></span>
                </Link>
              ))}
            </div>
            <p className="mt-8 text-sm text-atmo-ivory-muted">Works with or without Loumilab Sites. Domains and managed email are separate services, not part of free hosting.</p>
          </div>
        </section>

        {/* Gallery of work */}
        <section id="work-gallery" className="relative scroll-mt-20 py-20 lg:py-28" aria-labelledby="gallery-title">
          <div className="section-container text-center">
            <h2 id="gallery-title" className="font-hero text-4xl font-bold tracking-tight text-atmo-ivory lg:text-6xl">A range of work.</h2>
            <p className="mx-auto mt-4 max-w-lg text-atmo-ivory-muted">Websites, software and products. Point at one to see what it is.</p>
          </div>
          <CineScene variant="drift" className="mt-10"><FloatingGallery items={floatItems} /></CineScene>
        </section>
      </Atmosphere>

      {/* 5 Knowledge Center & The Dot. — calm editorial grid on the dark band */}
      {reading.length > 0 && (
        <section className="relative bg-atmo-obsidian py-24 text-atmo-ivory lg:py-32" aria-labelledby="reading-title">
          <div className="section-container">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div><h2 id="reading-title" className="font-hero text-4xl font-semibold tracking-tight text-inverse lg:text-6xl">Technology deserves a closer look.</h2>
              <p className="mt-4 max-w-2xl text-inverse-muted"><strong className="text-inverse">The Dot.</strong> — perspectives on technology, business and culture. <strong className="text-inverse">Knowledge Center</strong> — practical explanations that help you make better technology decisions.</p></div>
              <div className="flex gap-6 text-sm font-semibold">
                <Link to="/resources" className="text-inverse/75 underline-offset-4 hover:text-inverse hover:underline">Knowledge Center</Link>
                <Link to="/the-dot" className="text-inverse/75 underline-offset-4 hover:text-inverse hover:underline">The Dot.</Link>
              </div>
            </div>
            <CineScene variant="rise" className="mt-12 grid gap-4 lg:grid-cols-12">
              {reading.slice(0, 4).map((r, i) => (
                <Link key={r.key} to={r.to} className={`group flex gap-5 rounded-3xl border border-atmo-ivory/10 bg-atmo-charcoal/50 p-6 transition-colors hover:border-inverse/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${i === 0 ? "flex-col lg:col-span-6 lg:row-span-3 lg:p-8" : "items-center lg:col-span-6"}`}>
                  {r.img && (
                    <div className={`shrink-0 overflow-hidden rounded-2xl bg-inverse/5 ${i === 0 ? "w-full" : "aspect-video w-32"}`}>
                      <img src={r.img} alt="" loading="lazy" className={`w-full object-contain grayscale contrast-[1.05] brightness-90 transition-[filter] duration-500 group-hover:grayscale-0 ${i === 0 ? "aspect-[16/10]" : "h-full"}`} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-inverse-muted">{r.kind}</p>
                    <h3 className={`mt-2 font-display font-semibold leading-snug text-inverse ${i === 0 ? "text-2xl lg:text-3xl" : "text-lg"}`}>{r.title}</h3>
                    {i === 0 && r.body && <p className="mt-3 line-clamp-3 text-inverse-muted">{r.body}</p>}
                  </div>
                </Link>
              ))}
            </CineScene>
          </div>
        </section>
      )}

      {/* 6 Closing (dark) with looping clip */}
      <section className="relative overflow-hidden bg-atmo-obsidian text-inverse" aria-labelledby="close-title">
        <Glow tone="midnight" className="left-[10%] top-0 h-[28rem] w-[40rem]" />
        <LoopVideo src={heroArchitect.url} poster={archLight} className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <CineScene variant="overlap" className="section-container relative py-28 text-center lg:py-40">
          <h2 id="close-title" className="mx-auto max-w-3xl font-hero text-4xl font-semibold tracking-tight text-inverse sm:text-5xl lg:text-7xl">Technology should move us forward.</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-inverse/85">We're building software, infrastructure and ideas around a simple belief: technology should make more possible, not make things unnecessarily complicated.</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" asChild className="bg-background text-foreground hover:bg-background/90"><Link to="/products">Explore what we're building</Link></Button>
            <Link to="/contact" className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-semibold text-inverse hover:underline">Work with Loumilab <ArrowRight size={14} aria-hidden /></Link>
          </div>
          <p className="mt-14 font-hero text-lg font-semibold text-inverse">We build what's next.</p>
        </CineScene>
      </section>
    </Layout>
  );
};

export default Index;
