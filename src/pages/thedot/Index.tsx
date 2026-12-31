import architecture from '@/assets/thedot/architecture.webp.asset.json';
import sculpture from '@/assets/thedot/sculpture.webp.asset.json';
import evergreen from '@/assets/thedot/evergreen.webp.asset.json';
import { PageHero } from '@/components/brand/flow/Flow';
import { Link } from 'react-router-dom';
import Layout from '@/components/Layout';
import SEOHead from '@/components/SEOHead';
import TheDotSignup from '@/components/thedot/TheDotSignup';
import Reflection from '@/components/thedot/Reflection';
import { issueMonthLabel, usePublishedIssues } from '@/lib/thedot/queries';
import { ArrowRight } from 'lucide-react';

const DESCRIPTION = "The Dot. is a brief from Loumilab exploring the ideas, technology, and shifts shaping how businesses work, build, and grow. We focus on what matters, why it matters, and what's worth watching next.";
const number = (n: number) => String(n).padStart(3, '0');
export default function TheDotIndex() {
  const { data: issues = [], isLoading, isError, refetch } = usePublishedIssues();
  const [latest, ...archive] = issues;
  const selections = archive.slice(0, 2);
  return <Layout><SEOHead title="The Dot. | A Loumilab Brief" description={DESCRIPTION} path="/the-dot"
    jsonLd={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'The Dot.', description: DESCRIPTION, url: 'https://loumilab.com/the-dot', publisher: { '@type': 'Organization', name: 'Loumilab' } }}
    breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'The Dot.', path: '/the-dot' }]} />
    <div className="dot-publication">
      <header className="dot-wrap flex flex-wrap items-end justify-between gap-6 border-b border-current pb-6 pt-9">
        <div><p className="font-hero text-4xl font-bold leading-none tracking-tight sm:text-5xl">The Dot<span className="text-dot">.</span></p><p className="mt-2 text-[10px] uppercase tracking-[.32em]">Newsletter</p></div>
        <nav aria-label="Publication" className="flex gap-6 text-xs font-medium"><a href="#dot-latest">Latest issue</a><a href="#dot-archive">Archive</a><a href="#dot-signup" className="border-b border-current">Subscribe</a></nav>
      </header>
      <PageHero variant="editorial" image={architecture.url} imageAlt="Original editorial artwork: a solitary figure among monumental concrete columns" title={<>The world<br /> we’re<br /> building.</>} eyebrow="A Loumilab Brief" lede="Ideas, people and perspectives at the intersection of technology, business and a more human future." cta={{ label: 'Discover the latest issue', to: '#dot-latest' }} />
      <section id="dot-latest" className="dot-wrap dot-latest-surface scroll-mt-28 border-t border-current py-12 sm:py-16">
        <p className="dot-kicker">The latest perspective</p>
        {isLoading ? <p className="py-12" role="status">Loading the latest issue…</p> : isError ? <div className="py-12" role="alert"><p>We couldn’t load the issues.</p><button className="mt-4 underline" onClick={() => refetch()}>Try again</button></div> : latest ? <div className="mt-8 grid gap-8 md:grid-cols-[1.3fr_1fr] md:gap-14">
          <figure><Link to={`/the-dot/issue/${latest.slug}`} aria-label={`Read ${latest.title}`}><img src={latest.cover_image_url || evergreen.url} alt={latest.cover_image_url ? latest.title : 'Original publication artwork: light falling through an evergreen museum passage'} loading="lazy" className="h-auto w-full" /></Link>{!latest.cover_image_url && <figcaption className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">Original publication artwork</figcaption>}</figure>
          <div className="self-center"><p className="dot-kicker">Issue {number(latest.issue_number)} · {issueMonthLabel(latest.issue_month, latest.published_at)}</p><h2 className="dot-serif mt-5 text-3xl leading-[1.2] sm:text-5xl">{latest.title}</h2>{latest.subtitle && <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">{latest.subtitle}</p>}<Link className="mt-8 inline-flex items-center gap-3 border-b border-current pb-2 text-sm font-medium" to={`/the-dot/issue/${latest.slug}`}>Read Issue {number(latest.issue_number)}<ArrowRight size={16} /></Link></div>
        </div> : <p className="py-10 text-lg">The first issue is being written. Join The Dot. below to receive it.</p>}
        {selections.length > 0 && <div className="mt-14 grid gap-8 border-t border-border pt-8 sm:grid-cols-2">{selections.map(issue => <Link key={issue.id} to={`/the-dot/issue/${issue.slug}`} className="group grid grid-cols-[1fr_2fr] items-start gap-5">{issue.cover_image_url ? <img src={issue.cover_image_url} alt="" loading="lazy" className="h-auto w-full" /> : <span className="dot-serif text-6xl text-muted-foreground">{number(issue.issue_number)}</span>}<div><p className="dot-kicker">{issueMonthLabel(issue.issue_month, issue.published_at)}</p><h3 className="dot-serif mt-3 text-xl leading-[1.35] group-hover:underline sm:text-2xl">{issue.title}</h3></div></Link>)}</div>}
      </section>
      <section className="dot-wrap grid items-center gap-10 border-t border-border py-16 md:grid-cols-[1.4fr_1fr] md:py-24">
        <div><p className="dot-kicker">Stay curious.</p><h2 className="dot-serif dot-statement mt-6 text-4xl leading-[1.18] sm:text-6xl">Progress begins<br />with a different<br />perspective.</h2><p className="mt-8 max-w-sm text-base leading-relaxed text-muted-foreground">Technology doesn’t exist in isolation. Neither do we. The Dot. makes room for the questions, creativity and human stories behind what comes next.</p></div>
        <figure className="max-w-sm md:ml-auto"><img src={sculpture.url} alt="Original fine-art photograph of an ivory paper sculpture against oxblood fabric" loading="lazy" width={1152} height={1440} className="h-auto w-full" /><figcaption className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">Original publication artwork · Form & perspective</figcaption></figure>
      </section>
      <div className="dot-wrap pb-16"><Reflection question="What does progress look like when we put people first?" perspective="One perspective: progress is not only what technology makes possible. It is also what it gives back — time, agency, access and the space to create. A useful question is not simply ‘Can we build it?’ but ‘Who will it serve?’" /></div>
      <section id="dot-archive" className="dot-wrap scroll-mt-28 pb-20"><div className="flex items-baseline justify-between border-b border-current pb-5"><h2 className="dot-serif text-4xl">The archive.</h2><p className="dot-kicker">Ideas worth returning to</p></div>
        <ul className="dot-archive-list divide-y divide-border">{archive.slice(2).map(issue => <li key={issue.id}><Link to={`/the-dot/issue/${issue.slug}`} className="flex flex-col justify-between gap-3 py-6 sm:flex-row sm:items-baseline"><span className="dot-kicker text-muted-foreground">Issue {number(issue.issue_number)} · {issueMonthLabel(issue.issue_month, issue.published_at)}</span><span className="dot-serif dot-archive-title sm:max-w-[65%] sm:text-right">{issue.title}</span></Link></li>)}</ul>
        {!isLoading && !isError && archive.length <= 2 && <p className="py-8 text-muted-foreground">More perspectives will join the archive as we publish.</p>}
      </section>
      <section id="dot-signup" className="dot-feature-tone scroll-mt-24 py-16 sm:py-24"><div className="dot-wrap grid gap-12 md:grid-cols-2"><div><p className="dot-kicker">The Dot. in your inbox</p><h2 className="dot-serif dot-statement mt-6 text-4xl leading-[1.18] sm:text-6xl">A little space<br />for big ideas.</h2><p className="mt-6 max-w-sm text-base leading-relaxed text-muted-foreground">A considered brief on technology, business, culture and the changing digital world.</p></div><TheDotSignup source="the-dot" variant="inline" heading="Ideas worth staying curious about." description="New perspectives, delivered directly to you. Join The Dot. and keep the conversation going." className="self-center" /></div></section>
    </div>
  </Layout>;
}
