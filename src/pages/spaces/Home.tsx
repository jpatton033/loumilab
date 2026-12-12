import { Link } from "react-router-dom";
import CustomSolutions from "@/components/brand/CustomSolutions";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Scene } from "@/components/brand/story/Scene";
import { SpacesHeroFilm } from "@/components/spaces/SpacesHeroFilm";
import { Glow, Chapter, Body, CinemaFrame, Surface } from "@/components/spaces/flow/Flow";
import { SpacesDomainBlock } from "@/components/domains/DomainPlacements";
import { downloadStarterKit } from "@/lib/spaces/starterKit";
import poster from "@/assets/spaces/built_by_people_poster.webp.asset.json";
import ceramics from "@/assets/spaces/maker-ceramics.jpg";
import developer from "@/assets/spaces/developer-night.jpg";
import craftsman from "@/assets/spaces/craftsman-workshop.jpg";
import team from "@/assets/spaces/team-night.jpg";
import musician from "@/assets/spaces/musician-blue.jpg";
import mural from "@/assets/spaces/mural-texture.jpg";
import libAnalytics from "@/assets/spaces/library-analytics.jpg";
import libProjects from "@/assets/spaces/library-projects.jpg";
import libBooking from "@/assets/spaces/library-booking.jpg";
import libInventory from "@/assets/spaces/library-inventory.jpg";

/** Demonstration applications only — no live deployments, links or usage. */
const demos = [
  { name: "Analytics Dashboard", category: "Analytics", desc: "Track business performance, visualize key metrics, and monitor trends.", img: libAnalytics, alt: "Analytics dashboard with KPI cards, a revenue line chart and channel bar chart" },
  { name: "Project Tracker", category: "Productivity", desc: "Manage projects, organize tasks, assign responsibilities, and monitor progress.", img: libProjects, alt: "Project tracker Kanban board with task columns and priority tags" },
  { name: "Booking Manager", category: "Scheduling", desc: "Manage appointments, availability, customer bookings, and schedules.", img: libBooking, alt: "Booking manager weekly calendar with appointments and booking details" },
  { name: "Inventory Manager", category: "Operations", desc: "Track inventory levels, monitor stock movement, and manage product records.", img: libInventory, alt: "Inventory manager with stock summary tiles, product table and stock movements" },
];

const ecosystem = [
  { name: "Spaces Personal", for: "Individuals, creators and developers", status: "Available in beta", live: true, body: "Deploy static apps, keep them private or share a link, track versions and export everything. Source imports are detected today; automated builds are in development." },
  { name: "Spaces Teams", for: "Small businesses and departments", status: "Available in beta", live: true, body: "Team workspaces, invites, four roles, optional deploy approvals, app transfers between workspaces and an activity history work today. Shared Library publication is implemented and undergoing beta validation." },
  { name: "Spaces Enterprise", for: "Organizations that need oversight", status: "Partly available", live: true, body: "Organization workspaces own their apps, so tools outlast any one employee. Deploy approvals and an activity history work today. Organization inventories, parent workspaces and offboarding controls are implemented and undergoing validation. Enterprise SSO remains planned." },
  { name: "Spaces Library", for: "Discovery and reuse", status: "In validation", live: false, body: "Browse intentionally published apps and try working static examples. Shared collections and authorized template copying are implemented; multi-user validation is still required." },
];

const ivory = "text-[hsl(var(--spaces-ivory))]";
const muted = "text-[hsl(var(--spaces-ivory-muted))]";
const line = "border-[hsl(var(--spaces-ivory)/0.12)]";
const btnPrimary = "bg-[hsl(var(--spaces-ivory))] text-[hsl(var(--spaces-obsidian))] hover:bg-[hsl(var(--spaces-ivory)/0.9)]";
const btnGhost = `border-[hsl(var(--spaces-ivory)/0.3)] bg-transparent ${ivory} hover:bg-[hsl(var(--spaces-ivory)/0.08)] hover:text-[hsl(var(--spaces-ivory))]`;


export default function SpacesHome() {
  return (
    <Layout>
      <SEOHead title="Loumilab Spaces | Innovation can originate anywhere" path="/spaces"
        description="Spaces is software deployment, distribution and governance infrastructure from Loumilab. The freedom to build. The infrastructure to govern. Free during the beta." />

      <div className="spaces-theme relative overflow-x-clip">
        {/* 1 — Create */}
        <section data-page-hero className="relative isolate -mt-16 overflow-hidden lg:-mt-20" aria-label="Introduction">
          <SpacesHeroFilm />
          <div className="section-container flex min-h-[100svh] flex-col justify-end pb-20 pt-32 lg:pb-28">
            <div className="max-w-3xl">
              <p className="mb-6 text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--spaces-ivory)/0.7)]">Loumilab Spaces · A Loumilab initiative</p>
              <h1 className={`font-hero text-5xl font-semibold leading-[1.0] tracking-tight sm:text-7xl lg:text-8xl ${ivory}`}>Innovation can originate anywhere.</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[hsl(var(--spaces-ivory)/0.85)] sm:text-xl">The freedom to build. The infrastructure to govern.</p>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[hsl(var(--spaces-ivory)/0.6)]">Spaces is being developed to simplify how software is deployed, shared, and utilized — from individual applications to collaborative organizational environments.</p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" asChild className={btnPrimary}><Link to="/spaces/app" onClick={()=>window.__lovableEvents?.track?.("project.spaces_start_clicked")}>Start free in beta</Link></Button>
                <Button size="lg" variant="outline" asChild className={btnGhost}><Link to="/spaces/guide">Deployment guide</Link></Button>
                <Button size="lg" variant="outline" asChild className={btnGhost}><Link to="/spaces/library">Try an example</Link></Button>
              </div>
            </div>
          </div>
          {/* Film light continues into the page instead of ending at an edge */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[hsl(var(--spaces-obsidian))]" />
        </section>

        {/* Problem — a large typographic moment, overlapping the film's warmth */}
        <section id="problem" className="relative pb-24 pt-16 lg:pb-36">
          <Glow tone="burgundy" className="-left-40 -top-32 h-[28rem] w-[28rem]" />
          <div className="section-container relative grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className={`mb-5 text-xs font-semibold uppercase tracking-[0.18em] ${muted}`}>The problem</p>
              <h2 className={`font-hero text-4xl font-semibold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl ${ivory}`}>Building software has changed. Managing it hasn't.</h2>
            </div>
            <p className={`self-end text-lg leading-relaxed lg:col-span-4 ${muted}`}>Apps now come from traditional development, AI-assisted coding, open source and custom work. Yet where they run, who owns the source, who can open them and how they're maintained is still scattered across accounts, inboxes and old laptops.</p>
          </div>
          <Scene variant="drift" className="section-container relative mt-16">
            <div className="flex flex-wrap gap-3">
              {["A host account", "A ZIP in email", "A repo nobody can find", "A password in a doc", "A build only one person can run", "An app with no owner", "A domain about to expire", "A version that broke"].map((t) => (
                <span key={t} className={`rounded-full border ${line} px-5 py-2.5 text-sm ${muted}`}>{t}</span>
              ))}
            </div>
          </Scene>
        </section>

        {/* 2 — Build anywhere: creativity meets software */}
        <section className="relative py-24 lg:py-36">
          <Glow tone="copper" className="right-[-10rem] top-10 h-[30rem] w-[30rem] opacity-40" />
          <div className="section-container relative grid items-end gap-10 lg:grid-cols-12">
            <Scene variant="expand" className="lg:col-span-7">
              <CinemaFrame src={ceramics} alt="A ceramic artist shaping clay at a wheel in warm window light" w={1536} h={1024} className="aspect-[4/3] sm:aspect-[3/2]" />
            </Scene>
            <div className="relative lg:col-span-5 lg:-ml-24 lg:mb-16">
              <div className="rounded-3xl bg-[hsl(var(--spaces-obsidian)/0.85)] p-0 lg:p-10">
                <Chapter n="02" label="Build anywhere" title="Your tools. Your workflow. Your software." />
                <Body>Whatever you make — and however you make it — Spaces is where the software lives on.</Body>
              </div>
            </div>
          </div>
          <div className="section-container relative mt-16">
            <dl className={`grid border-t ${line} sm:grid-cols-2 lg:grid-cols-4`}>
              {[["Traditional development", "Hand-written code in any framework that builds to static files."], ["AI-assisted", "Apps made with AI coding tools, exported as a build."], ["Hybrid", "People and AI working on the same codebase."], ["Open source", "Compatible projects you build and run yourself."]].map(([t, b]) => (
                <div key={t} className={`border-b ${line} py-7 pr-8 lg:border-b-0`}><dt className={`font-hero text-xl font-semibold ${ivory}`}>{t}.</dt><dd className={`mt-2 text-sm leading-relaxed ${muted}`}>{b}</dd></div>
              ))}
            </dl>
            <p className={`mt-6 text-sm ${muted}`}>Compatibility depends on what an app needs, not how it was made. Today Spaces runs static sites and compiled frontend apps.</p>
          </div>
        </section>

        {/* 3 — Deploy: teal/midnight product demonstration */}
        <section className="relative py-24 lg:py-36">
          <Glow tone="teal" className="-left-32 top-1/4 h-[34rem] w-[34rem]" />
          <Glow tone="midnight" className="right-0 bottom-0 h-[26rem] w-[26rem]" />
          <div className="section-container relative grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Chapter n="03" label="Spaces Deploy" title="From project to published." />
              <Body>Upload a ZIP of your build. Spaces checks it, publishes it, keeps every version and rolls back in one click.</Body>
              <SpacesDomainBlock ivory={ivory} muted={muted} line={line} />
            </div>
            <Scene variant="rise" className="relative lg:col-span-7">
              <CinemaFrame src={developer} alt="A developer working late, lit by his screens" w={1024} h={1280} className="ml-auto aspect-[4/5] w-3/4 sm:w-2/3" />
              <Surface title="Deploy · client-portal" className="relative -mt-16 w-[92%] sm:absolute sm:bottom-[-2rem] sm:left-0 sm:mt-0 sm:w-[70%]">
                <ul className="space-y-3 font-mono text-xs">
                  <li className="flex justify-between"><span>build.zip received</span><span className={muted}>42 files</span></li>
                  <li className="flex justify-between"><span>spaces.json valid</span><span className={muted}>✓</span></li>
                  <li className="flex justify-between"><span>index.html found</span><span className={muted}>✓</span></li>
                  <li className="flex justify-between"><span>Published v1.2.0</span><span className="text-[hsl(var(--spaces-ivory))]">Live</span></li>
                </ul>
              </Surface>
            </Scene>
          </div>
        </section>

        {/* 4 — Preserve: warm copper/burgundy */}
        <section className="relative py-28 lg:py-40">
          <Glow tone="copper" className="right-[-8rem] top-0 h-[32rem] w-[32rem] opacity-45" />
          <Glow tone="burgundy" className="left-1/4 bottom-[-6rem] h-[24rem] w-[24rem]" />
          <div className="section-container relative grid items-center gap-14 lg:grid-cols-12">
            <Scene variant="rise" className="relative order-2 lg:order-1 lg:col-span-6">
              <CinemaFrame src={craftsman} alt="A woodworker inspecting a handmade chair in his workshop" w={1024} h={1280} className="aspect-[4/5] w-4/5" />
              <Surface title="passport.json" className="relative -mt-16 ml-auto w-[92%] font-mono text-xs leading-7 sm:absolute sm:-bottom-8 sm:right-0 sm:mt-0 sm:w-[78%]">
                <p>app.id&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 7f3c…a91e</p><p>builtWith&nbsp; hybrid</p><p>versions&nbsp;&nbsp; 1.0.0 → 1.1.0 → 1.2.0</p>
                <p className={muted}>created · deployed · exported · rolled back</p>
              </Surface>
            </Scene>
            <div className="order-1 lg:order-2 lg:col-span-6">
              <Chapter n="04" label="Spaces Passport" title="Your software has a history. Keep it." />
              <Body>Every app gets a permanent identity and record — who created it, how it was built, every version, every deploy and every change. Export it any time.</Body>
            </div>
          </div>
        </section>

        {/* 5 — Own & Export: movement across the mural */}
        <section className="relative overflow-hidden py-28 lg:py-40">
          <img src={mural} alt="" aria-hidden="true" width={1920} height={1088} loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-50" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-[hsl(var(--spaces-obsidian))] via-[hsl(var(--spaces-obsidian)/0.4)] to-[hsl(var(--spaces-obsidian))]" />
          <div className="section-container relative grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6"><Chapter n="05" label="Portable export" title="Your software shouldn't be trapped." /></div>
            <div className="lg:col-span-6 lg:pt-16">
              <Body className="mt-0">Download a complete package — the built app, its manifest, its Passport and a README — that runs on any static host. Bring it back to Spaces the same way.</Body>
              <Scene variant="drift">
                <ul className={`mt-8 divide-y border-y text-sm ${line} divide-[hsl(var(--spaces-ivory)/0.12)]`}>
                  {["app/ — your built application", "spaces.json — the manifest", "passport.json — identity and history", "README.md — how to run it anywhere"].map((t) => <li key={t} className={`py-4 font-mono ${ivory}`}>{t}</li>)}
                </ul>
              </Scene>
            </div>
          </div>
        </section>

        {/* 6 — Standardize: minimal, centered */}
        <section className="relative py-28 text-center lg:py-40">
          <Glow tone="forest" className="left-1/2 top-1/3 h-[30rem] w-[40rem] -translate-x-1/2" />
          <div className="section-container relative">
            <div className="mx-auto max-w-4xl"><Chapter n="06" label="Spaces App Specification" title="A better way to build for what comes next." /></div>
            <Body className="mx-auto">An open, simple manifest — spaces.json — that describes an app so anyone can deploy, understand and maintain it. A new developer, agency or teammate can pick up exactly where the last one stopped.</Body>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild className={btnPrimary}><Link to="/spaces/specification">Explore the Specification</Link></Button>
              <Button size="lg" variant="outline" className={btnGhost} onClick={() => downloadStarterKit()}>Download Starter Kit</Button>
            </div>
          </div>
        </section>

        {/* 7 — Organize: Library interface */}
        <section className="relative py-24 lg:py-36">
          <Glow tone="midnight" className="-right-20 top-20 h-[30rem] w-[30rem]" />
          <div className="section-container relative">
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7"><Chapter n="07" label="Spaces Library" title="Every application. One organized space." /></div>
              <Body className="self-end lg:col-span-5">A private home for your team's apps with folders, tags, favorites and search. People only see what they're allowed to open. It's not a marketplace.</Body>
            </div>
            <Scene variant="rise" className="mt-14">
              <Surface title="Library · Studio workspace">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {demos.map((d) => (
                    <div key={d.name} className={`overflow-hidden rounded-xl border ${line}`}>
                      <img src={d.img} alt={d.alt} width={1536} height={1152} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover object-left-top" />
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2"><p className={`text-xs uppercase tracking-[0.14em] ${muted}`}>{d.category}</p><span className={`rounded-full border ${line} px-2 py-0.5 text-[10px] uppercase tracking-wider ${muted}`}>Demo</span></div>
                        <p className={`mt-2 font-medium ${ivory}`}>{d.name}</p><p className={`mt-1 text-sm ${muted}`}>{d.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className={`mt-4 text-xs ${muted}`}>Demonstration applications.</p>
              </Surface>
            </Scene>
          </div>
        </section>

        {/* 8 — Share & Manage */}
        <section className="relative py-24 lg:py-36">
          <Glow tone="forest" className="-left-24 bottom-0 h-[28rem] w-[28rem]" />
          <div className="section-container relative">
            <Scene variant="expand"><CinemaFrame src={team} alt="A small team reviewing work together around a table at night" w={1536} h={1024} className="aspect-[4/3] sm:aspect-[21/9]" /></Scene>
            <div className="mt-14 grid gap-14 lg:grid-cols-12">
              <div className="lg:col-span-5"><Chapter n="08" label="Security & access" title="Your software. Your rules." /></div>
              <div className={`grid gap-10 sm:grid-cols-2 lg:col-span-7 ${muted}`}>
                <div><p className={`mb-4 font-hero text-lg font-semibold ${ivory}`}>Access.</p><ul className="space-y-3"><li>Owner, admin, developer and viewer roles.</li><li>Private, workspace or link-only apps.</li><li>Every file checked on every request.</li><li>Apps run in a locked-down frame, isolated from your account.</li></ul></div>
                <div><p className={`mb-4 font-hero text-lg font-semibold ${ivory}`}>Know what's running.</p><ul className="space-y-3"><li>Status and live version for every app.</li><li>Deploy results with clear warnings.</li><li>Storage used per app.</li><li>A full activity log.</li></ul></div>
              </div>
            </div>
          </div>
        </section>

        {/* Foundation — people, platform independence, ecosystem, governance vision */}
        <section className="relative py-24 lg:py-32" aria-labelledby="sp-people">
          <div className="section-container grid gap-12 lg:grid-cols-12">
            <h2 id="sp-people" className={`font-hero text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:col-span-6 ${ivory}`}>The people doing the work should have the power to build the tools.</h2>
            <div className={`space-y-5 text-lg leading-relaxed lg:col-span-5 lg:col-start-8 ${muted}`}>
              <p>For decades, people adapted their work around the software they were given. That is changing. The person closest to a problem can now create the software that solves it.</p>
              <p>Spaces exists so that software can live somewhere safe once it's made — shared with the right people, owned by the right people, and kept running.</p>
            </div>
          </div>
        </section>

        <section className={`relative border-t ${line} py-24 lg:py-32`} aria-labelledby="sp-anywhere">
          <div className="section-container max-w-4xl">
            <h2 id="sp-anywhere" className={`font-hero text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl ${ivory}`}>Build anywhere. Operate in Spaces.</h2>
            <p className={`mt-6 text-lg leading-relaxed ${muted}`}>Lovable, ChatGPT, Claude, Cursor or a traditional editor — use whatever you prefer. Spaces doesn't need to own how software is made — it gives finished work a place to be deployed, shared and maintained, and you can export it whenever you want.</p>
          </div>
        </section>

        <section className={`relative border-t ${line} py-24 lg:py-32`} aria-labelledby="sp-lifecycle">
          <div className="section-container">
            <h2 id="sp-lifecycle" className={`max-w-3xl font-hero text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl ${ivory}`}>From creation to utilization.</h2>
            <ol className={`mt-12 grid border-t ${line} sm:grid-cols-3 lg:grid-cols-6`}>
              {[["Create", "Anywhere you like.", "Your choice"], ["Import", "Compiled ZIP today. Source ZIP read and checked; GitHub import in development.", "Beta"], ["Build", "Automated, isolated builds from source.", "In development"], ["Deploy", "Versions, approvals and rollback.", "Available"], ["Share", "Private, workspace or link.", "Available"], ["Govern", "Ownership, transfers, activity history. Organization-wide policies later.", "Partly available"]].map(([t, b, st], i) => (
                <li key={t} className={`border-b ${line} py-7 pr-6`}>
                  <p className={`text-xs ${muted}`}>{String(i + 1).padStart(2, "0")} · {st}</p>
                  <p className={`mt-2 font-hero text-xl font-semibold ${ivory}`}>{t}.</p>
                  <p className={`mt-2 text-sm leading-relaxed ${muted}`}>{b}</p>
                </li>))}
            </ol>
          </div>
        </section>

        <section className={`relative border-t ${line} py-24 lg:py-32`} aria-labelledby="sp-ecosystem">
          <div className="section-container">
            <h2 id="sp-ecosystem" className={`max-w-3xl font-hero text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl ${ivory}`}>One infrastructure. Different possibilities.</h2>
            <p className={`mt-6 max-w-2xl text-lg ${muted}`}>Four experiences on one account, one application model and one design language.</p>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {ecosystem.map((e) => (
                <article key={e.name} className={`rounded-3xl border ${line} bg-[hsl(var(--spaces-ivory)/0.03)] p-7`}>
                  <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${e.live ? ivory : muted}`}>{e.status}</p>
                  <h3 className={`mt-4 font-hero text-2xl font-semibold ${ivory}`}>{e.name}.</h3>
                  <p className={`mt-1 text-sm ${muted}`}>{e.for}</p>
                  <p className={`mt-5 text-sm leading-relaxed text-[hsl(var(--spaces-ivory)/0.8)]`}>{e.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={`relative border-t ${line} py-24 lg:py-32`} aria-labelledby="sp-control">
          <div className="section-container grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${muted}`}>Where Spaces is heading</p>
              <h2 id="sp-control" className={`mt-4 font-hero text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl ${ivory}`}>Innovation without losing control.</h2>
            </div>
            <div className={`space-y-5 text-lg leading-relaxed lg:col-span-5 lg:col-start-8 ${muted}`}>
              <p>Decentralized innovation. Centralized governance. Our long-term goal is for employees to build freely while organizations keep ownership, security and continuity — so a useful tool doesn't disappear when the person who made it moves on.</p>
              <p className="text-base">Organization workspaces, deploy approvals and an activity history are available in beta. Organization-wide policies are in development.</p>
            </div>
          </div>
        </section>

        {/* Who it's for + pricing — intimate, minimal */}
        <section className="relative py-24 lg:py-32">
          <div className="section-container relative grid items-center gap-14 lg:grid-cols-12">
            <Scene variant="drift" className="lg:col-span-4"><CinemaFrame src={musician} alt="A musician playing upright bass under blue stage light" w={1024} h={1280} className="aspect-[4/5]" /></Scene>
            <div className="lg:col-span-8">
              <h2 className={`font-hero text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl ${ivory}`}>Built for the people building what's next.</h2>
              <dl className={`mt-10 grid gap-x-8 border-t ${line} sm:grid-cols-2`}>
                {[["Individuals", "Keep your projects alive and yours."], ["Developers", "Ship builds with a clean record."], ["Freelancers", "Hand off work clients can keep."], ["Agencies", "Organize every client app in one place."], ["Organizations", "Know what software you own."]].map(([t, b]) => (
                  <div key={t} className={`border-b ${line} py-5`}><dt className={`font-hero font-semibold ${ivory}`}>{t}.</dt><dd className={`mt-1 text-sm ${muted}`}>{b}</dd></div>
                ))}
              </dl>
              <p className={`mt-10 font-hero text-2xl font-semibold ${ivory}`}>Free during the beta.</p>
              <p className={`mt-2 max-w-xl ${muted}`}>Every Phase 1 feature, with fair limits. Paid plans come later, and we'll tell you well before anything changes. We expect them to follow active apps and usage, not a price per person, so more people can build. <Link to="/spaces/pricing" className={`underline underline-offset-4 ${ivory}`}>See what's included</Link></p>
            </div>
          </div>
        </section>

        <CustomSolutions context="spaces" variant="section" tone="dark" items={[
          "Self-service deployment — publish a static app yourself with Spaces today.",
          "Custom software development — we build it with you, scoped separately.",
          "Assisted deployment — help getting an existing project live, reviewed case by case.",
          "Managed infrastructure — hosting needs beyond Spaces are evaluated individually.",
        ]} />

        {/* 9 — Final CTA echoes the hero film */}
        <section className="relative isolate overflow-hidden py-36 text-center lg:py-52">
          <img src={poster.url} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-[hsl(var(--spaces-obsidian))] via-[hsl(var(--spaces-obsidian)/0.55)] to-[hsl(var(--spaces-obsidian))]" />
          <Scene variant="overlap" className="section-container">
            <h2 className={`mx-auto max-w-4xl font-hero text-5xl font-semibold leading-[1.03] tracking-tight lg:text-7xl ${ivory}`}>Software should adapt to people.</h2>
            <Button size="lg" asChild className={`mt-10 ${btnPrimary}`}><Link to="/spaces/app">Get Started</Link></Button>
            <p className={`mx-auto mt-6 max-w-xl ${muted}`}>Not the other way around. What you build should remain yours.</p>
            <p className={`mt-8 text-sm ${muted}`}>Spaces. A Loumilab initiative.</p>
          </Scene>
        </section>
      </div>
    </Layout>
  );
}
