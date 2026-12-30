import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import Reveal from "@/components/Reveal";
import { supabase } from "@/integrations/supabase/client";
import SentiShell, { Eyebrow } from "@/components/senti/SentiShell";
import { SentiHeroFilm } from "@/components/senti/SentiHeroFilm";
import SentiStatus from "@/components/senti/SentiStatus";

const btn = "inline-flex h-12 items-center justify-center rounded-full px-7 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const foundations = [
  ["Meaning beyond the words", "What a poem, letter or speech says, and the themes, perspectives and ideas that may sit underneath it."],
  ["Sentiment in context", "How emotions, attitudes and motivations show up in language, and how their meaning shifts with circumstance. More than positive, negative or neutral."],
  ["History and circumstance", "Who created something, when and where, what surrounded it, and why certain ideas may have been expressed."],
  ["Contextual relationships", "How people, events, works and experiences connect, including the evidence that supports or conflicts."],
  ["Relational memory", "Keeping what has been learned, so each new source builds on the last instead of starting over."],
  ["Adaptive computational learning", "Revising interpretations as evidence arrives, and reusing structured knowledge instead of repeating costly computation."],
];
const uses: [string, string, string][] = [
  ["Adaptive software", "Applications that improve interactions based on recorded behavior and changing context.", "Conceptual"],
  ["Intelligent workflow systems", "Systems that recognize recurring operational patterns and suggest improvements.", "Conceptual"],
  ["Contextual assistants", "Assistants that preserve relevant relationships across interactions and make fewer unsupported assumptions.", "Experimental"],
  ["Human-computer interaction", "Software that interprets sequences of user actions instead of treating each interaction independently.", "Conceptual"],
  ["Observational systems", "Applications that identify patterns in recorded events or operational activities.", "Experimental"],
  ["Efficient AI infrastructure", "Reducing repeated inference by reusing structured knowledge.", "Demonstrated in the Lab"],
];
const method = [["Introduce", "Add a document, passage or observation with what you know about it, including when it was created. \"Unknown\" is allowed."], ["Explore", "See what the current research engine can identify: key passages, people, places, things and wording."], ["Connect", "Investigate relationships among ideas, people, dates, places, historical events and other sources, each with its evidence."], ["Evolve", "Add more evidence and see how relationships change. Earlier versions are kept; nothing trains a neural network behind the scenes."]];
type St = "Operational" | "Experimental" | "In Development" | "Planned" | "Not Yet Evaluated";
const context: [string, string, St][] = [
  ["Date Intelligence", "A source can carry several dates: when it was written, published, delivered, recorded or broadcast, plus the dates of events it describes. Exact dates, approximate periods such as \"circa 1920\" or \"late 1960s\", ranges and unknowns are kept as written, and events after a source's creation are marked so they are never read as its cause.", "Experimental"],
  ["Senti World Events Index", "A structured, researcher-reviewed record of documented events across politics, government, race and civil rights, culture, social movements, economics, labor, science, technology and international affairs. Each record keeps its sources, rights and edit history. It is a small starter collection today, not a comprehensive historical database.", "Experimental"],
  ["Context Lens", "Shows what was happening around a source's date, filtered by topic, place and time window, on a timeline next to the relationship graph. Every suggestion says why it appeared — time overlap, a shared name or place, or a direct reference — so overlap is never mistaken for influence.", "Experimental"],
];
const media: [string, St][] = [["Written documents and pasted text", "Operational"], ["Audio, video and images with researcher-provided transcripts and descriptions", "Experimental"], ["Automatic transcription", "Planned"], ["Automatic image and multimodal analysis", "Planned"]];
const Badge = ({ s }: { s: St }) => <span className="shrink-0 rounded-full border border-atmo-ivory/20 px-2.5 py-0.5 text-[11px] text-atmo-ivory/65">{s}</span>;
const layers = [
  ["Input", "Working today: text and written observations; audio, video and images in private research with provided transcripts. Automatic media analysis is a research goal."],
  ["Context & relationships", "Working today: people and things, links, source dates, evidence and conflicts; reviewed world events in private research. Deeper interpretation is a research goal."],
  ["Persistent memory", "Working today: observations, relationships, corrections and full history are kept."],
  ["Learning & adaptation", "Working today: evidence-counting scores. Trained learning algorithms are a research goal."],
  ["Inference", "Working today: evidence lookup and relationship questions. Independent pattern discovery is a research goal."],
  ["Evaluation", "Working today: versioned engines, recorded tests and review of failures."],
];

const Inquiry = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(255), company: z.string().trim().max(120).optional(), message: z.string().trim().min(10).max(2000) });

function InquiryForm() {
  const [f, setF] = useState({ name: "", email: "", company: "", interest: "Investment", message: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = Inquiry.safeParse(f);
    if (!r.success) return toast.error(r.error.issues[0].message);
    setBusy(true);
    const submissionId = crypto.randomUUID();
    const { error } = await supabase.from("contact_submissions").insert({ id: submissionId, name: r.data.name, email: r.data.email, company: r.data.company || null, service: `Senti — ${f.interest}`, message: r.data.message });
    setBusy(false);
    if (error) return toast.error("Something went wrong. Please email hello@loumilab.com.");
    setSent(true);
    supabase.functions.invoke("send-contact-email", { body: { id: submissionId, email: r.data.email } }).catch(() => {});
  };
  if (sent) return <p className="text-lg text-atmo-ivory">Thank you. We'll be in touch.</p>;
  const inp = "w-full rounded-2xl border border-atmo-ivory/15 bg-atmo-charcoal/60 px-4 py-3 text-atmo-ivory placeholder:text-atmo-ivory/40 outline-none focus:border-atmo-ivory/50";
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm text-atmo-ivory/70">Name<input className={`${inp} mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={100} required /></label>
      <label className="text-sm text-atmo-ivory/70">Email<input type="email" className={`${inp} mt-1`} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={255} required /></label>
      <label className="text-sm text-atmo-ivory/70">Organization (optional)<input className={`${inp} mt-1`} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} maxLength={120} /></label>
      <label className="text-sm text-atmo-ivory/70">Interest<select className={`${inp} mt-1`} value={f.interest} onChange={(e) => setF({ ...f, interest: e.target.value })}>{["Investment", "Technical collaboration", "Research partnership", "Other"].map((o) => <option key={o}>{o}</option>)}</select></label>
      <label className="text-sm text-atmo-ivory/70 sm:col-span-2">Message<textarea rows={4} className={`${inp} mt-1`} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={2000} required /></label>
      <button disabled={busy} className={`${btn} bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/85 sm:w-fit`}>{busy ? "Sending…" : "Send inquiry"}</button>
    </form>
  );
}

export default function SentiHome() {
  return (
    <SentiShell nav={false}>
      <SEOHead title="Senti by Loumilab | Experimental Research Initiative" description="Senti is a Loumilab research initiative exploring how language, history, culture and world events connect across time, with Date Intelligence, a World Events Index and Context Lens." path="/senti" />
      <section data-page-hero className="relative isolate -mt-16 overflow-hidden lg:-mt-20" aria-label="Introduction">
        <SentiHeroFilm />
        <div className="section-container flex min-h-[100svh] flex-col justify-end pb-16 pt-32 text-center items-center sm:pb-20 [@media(min-aspect-ratio:4/5)]:items-start [@media(min-aspect-ratio:4/5)]:justify-center [@media(min-aspect-ratio:4/5)]:text-left">
          <Eyebrow>Experimental Research Initiative — Loumilab</Eyebrow>
          <h1 className="mt-6 max-w-2xl animate-fade-in font-hero text-5xl font-semibold leading-[1.0] tracking-tight text-atmo-ivory sm:text-6xl lg:text-7xl">Understanding begins with connection.</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-atmo-ivory/75 sm:text-xl">Exploring how language, history, culture, human expression, and world events connect across time—and how computational systems can learn from those relationships.</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link to="/senti/lab" className={`${btn} bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/85`}>Explore Senti Lab</Link>
            <Link to="/senti/research" className={`${btn} border border-atmo-ivory/30 text-atmo-ivory hover:bg-atmo-ivory/10`}>Discover the Research</Link>
          </div>
        </div>
      </section>

      <section className="section-container py-24 lg:py-32">
        <Reveal className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5"><Eyebrow>Introducing Senti</Eyebrow><h2 className="mt-4 font-hero text-4xl font-semibold leading-tight lg:text-5xl">Not another chatbot.</h2></div>
          <div className="space-y-5 text-lg leading-relaxed text-atmo-ivory/70 lg:col-span-6 lg:col-start-7">
            <p>Senti is an experimental computational learning system from Loumilab. It doesn't summarize documents or generate text. It investigates how pieces of information connect: the language, ideas, people, places, emotions and circumstances around a poem, essay, speech, historical document, conversation or observation.</p>
            <p>Meaning depends on context: when something was created, where it came from, who was involved and what was happening in the world. You can start with one source and add more, and Senti looks at how they relate instead of treating each as an isolated observation.</p>
            <p>The research also asks whether structured knowledge, relational memory and plain, rule-based processing, with carefully chosen machine learning, can reduce reliance on repeated generative AI. It makes no claim of autonomous learning or human-like understanding.</p>
          </div>
        </Reveal>
      </section>

      <section className="border-y border-atmo-ivory/10 py-24 lg:py-32">
        <Reveal className="section-container max-w-4xl text-center">
          <Eyebrow>The research question</Eyebrow>
          <p className="mt-6 font-hero text-3xl font-semibold leading-snug text-atmo-ivory sm:text-4xl lg:text-5xl">Can software build a connected, lasting understanding of meaning and context, and revise it honestly as new evidence arrives, instead of starting from nothing each time?</p>
        </Reveal>
      </section>

      <section className="section-container py-24 lg:py-32" aria-labelledby="foundations">
        <Eyebrow>Six areas of research</Eyebrow>
        <h2 id="foundations" className="mt-4 font-hero text-4xl font-semibold lg:text-5xl">What Senti studies.</h2>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-atmo-ivory/10 bg-atmo-ivory/10 sm:grid-cols-2 lg:grid-cols-3">
          {foundations.map(([t, d], i) => (
            <li key={t} className="bg-atmo-obsidian p-8 transition-colors hover:bg-atmo-charcoal/60">
              <span className="font-mono text-xs text-atmo-ivory/45">0{i + 1}</span>
              <p className="mt-3 font-hero text-2xl font-semibold">{t}.</p>
              <p className="mt-2 text-atmo-ivory/65">{d}</p>
            </li>))}
        </ol>
      </section>

      <section className="section-container pb-24 lg:pb-32" aria-labelledby="method">
        <Eyebrow>How exploring works</Eyebrow>
        <h2 id="method" className="mt-4 font-hero text-4xl font-semibold lg:text-5xl">Introduce. Explore. Connect. Evolve.</h2>
        <p className="mt-4 max-w-2xl text-atmo-ivory/65">Start with a poem, then add a letter by the same writer and a broadcast from the same month. Senti keeps what the sources document apart from what is only interpretation, and says plainly when the evidence isn't there. No knowledge of the research systems is needed.</p>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-atmo-ivory/10 bg-atmo-ivory/10 sm:grid-cols-2 lg:grid-cols-4">
          {method.map(([t, d], i) => <li key={t} className="bg-atmo-obsidian p-6"><span className="font-mono text-xs text-atmo-ivory/45">0{i + 1}</span><p className="mt-2 font-semibold">{t}</p><p className="mt-1 text-sm text-atmo-ivory/60">{d}</p></li>)}
        </ol>
      </section>

      <section className="border-y border-atmo-ivory/10 py-24 lg:py-32" aria-labelledby="time">
        <div className="section-container">
          <Eyebrow>Time and the world around a source</Eyebrow>
          <h2 id="time" className="mt-4 max-w-3xl font-hero text-4xl font-semibold lg:text-5xl">When something was made changes what it can mean.</h2>
          <p className="mt-4 max-w-2xl text-atmo-ivory/65">A poem written in 1968 sits among the political, cultural, racial, social and economic events of that year. Senti is building ways to place a source in its time and ask which connections the evidence supports — and which are only coincidence. Being written in the same year as an event does not mean the event shaped the work.</p>
          <ul className="mt-12 grid gap-4 lg:grid-cols-3">{context.map(([t, d, st]) => <li key={t} className="rounded-3xl border border-atmo-ivory/10 p-6"><div className="flex items-start justify-between gap-3"><p className="font-hero text-xl font-semibold">{t}.</p><Badge s={st} /></div><p className="mt-3 text-sm leading-relaxed text-atmo-ivory/65">{d}</p></li>)}</ul>
          <p className="mt-6 max-w-3xl text-sm text-atmo-ivory/50">Experimental means built and tested in Loumilab's private Research Studio on small sets of examples. These features are not yet in the public Lab, and they haven't been evaluated on real historical archives.</p>
        </div>
      </section>

      <section className="section-container py-24 lg:py-32" aria-labelledby="media">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5"><Eyebrow>Beyond the written word</Eyebrow><h2 id="media" className="mt-4 font-hero text-4xl font-semibold lg:text-5xl">Many forms of expression.</h2>
            <p className="mt-4 text-atmo-ivory/65">A single investigation might connect a poem with a radio broadcast, a political speech, newspaper coverage and archival photographs from the same period. The long-term research looks at how these forms of expression relate to each other and to their time.</p></div>
          <ul className="space-y-2 lg:col-span-6 lg:col-start-7">{media.map(([t, st]) => <li key={t} className="flex items-center justify-between gap-4 rounded-2xl border border-atmo-ivory/10 px-5 py-4 text-sm"><span className="text-atmo-ivory/80">{t}</span><Badge s={st} /></li>)}</ul>
        </div>
        <Reveal className="mt-20 grid gap-12 border-t border-atmo-ivory/10 pt-16 lg:grid-cols-12">
          <div className="lg:col-span-5"><Eyebrow>Efficiency by design</Eyebrow><h2 className="mt-4 font-hero text-3xl font-semibold lg:text-4xl">Ordinary computation first.</h2></div>
          <div className="space-y-4 text-atmo-ivory/70 lg:col-span-6 lg:col-start-7">
            <p>Comparing dates, retrieving stored relationships and filtering documented events don't need a generative AI response. Senti uses structured data, transparent rules, relational memory and indexed lookup wherever they do the job reliably.</p>
            <p>More advanced models may be added for tasks that genuinely need them, such as symbolism, ambiguity, sentiment and complex cross-source relationships. Efficiency is a research and engineering goal, not a proven advantage over existing AI systems.</p>
          </div>
        </Reveal>
      </section>

      <section className="section-container pb-24 lg:pb-32" aria-labelledby="how">
        <Eyebrow>How Senti is built</Eyebrow>
        <h2 id="how" className="mt-4 font-hero text-4xl font-semibold lg:text-5xl">Six layers, built in order.</h2>
        <p className="mt-4 max-w-2xl text-atmo-ivory/65">Each layer says what works today and what remains a research goal.</p>
        <div className="mt-12 space-y-2">
          {layers.map(([t, d], i) => (
            <div key={t} className="grid items-center gap-2 rounded-2xl border border-atmo-ivory/10 px-6 py-5 sm:grid-cols-12" style={{ marginLeft: `${i * 2}%` }}>
              <span className="font-mono text-xs text-atmo-ivory/45 sm:col-span-1">L{i + 1}</span>
              <span className="font-semibold sm:col-span-4">{t}</span>
              <span className="text-sm text-atmo-ivory/60 sm:col-span-7">{d}</span>
            </div>))}
        </div>
      </section>

      <section className="section-container pb-24 lg:pb-32" aria-labelledby="uses">
        <Eyebrow>Potential uses</Eyebrow>
        <h2 id="uses" className="mt-4 font-hero text-4xl font-semibold lg:text-5xl">What could understanding make possible?</h2>
        <p className="mt-4 max-w-2xl text-atmo-ivory/65">Poetry and documents are practical starting points. The broader vision covers patterns across observations, behavior, events and experience: software that builds useful context over time. These are possible directions, not products available today, and each is labeled with how far it has been taken.</p>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {uses.map(([t, d, st]) => <li key={t} className="rounded-3xl border border-atmo-ivory/10 p-6"><span className="rounded-full border border-atmo-ivory/20 px-2.5 py-0.5 text-[11px] text-atmo-ivory/60">{st}</span><p className="mt-4 font-semibold">{t}</p><p className="mt-2 text-sm text-atmo-ivory/60">{d}</p></li>)}
        </ul>
      </section>

      <div className="section-container pb-24 lg:pb-32"><SentiStatus /></div>

      <section className="border-t border-atmo-ivory/10 py-24 lg:py-32">
        <div className="section-container grid items-center gap-10 lg:grid-cols-2">
          <div><Eyebrow>Interactive research lab</Eyebrow><h2 className="mt-4 font-hero text-4xl font-semibold lg:text-5xl">Watch relationships form.</h2>
            <p className="mt-5 text-lg text-atmo-ivory/70">Today the Lab reads short pasted text with transparent rules. You can see the people and things it finds, how it links them, and how a correction changes the result. Every step points back to the sentences behind it.</p></div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link to="/senti/lab" className={`${btn} bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/85`}>Open the Lab</Link>
            <Link to="/senti/research" className={`${btn} border border-atmo-ivory/30 hover:bg-atmo-ivory/10`}>Methodology</Link>
            <Link to="/senti/updates" className={`${btn} border border-atmo-ivory/30 hover:bg-atmo-ivory/10`}>Updates</Link>
          </div>
        </div>
      </section>

      <section id="inquiries" className="section-container scroll-mt-24 border-t border-atmo-ivory/10 py-24 lg:py-32" aria-labelledby="inq">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4"><Eyebrow>Research & investment</Eyebrow><h2 id="inq" className="mt-4 font-hero text-4xl font-semibold">Talk with us.</h2><p className="mt-4 text-atmo-ivory/65">For investors, technical collaborators and research partners.</p><p className="mt-4 text-sm text-atmo-ivory/45">Senti investigates relationships; it doesn't establish causes, determine an author's intent, assign identities or motives, or decide historical truth. Senti studies how emotion is expressed. It does not feel emotions and is not conscious, and it makes no claim of human-level understanding or general intelligence.</p></div>
          <div className="lg:col-span-7 lg:col-start-6"><InquiryForm /></div>
        </div>
      </section>
    </SentiShell>
  );
}
