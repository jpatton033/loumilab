import { useEffect, useState } from "react";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import SentiShell, { Eyebrow } from "@/components/senti/SentiShell";
import SentiStatus from "@/components/senti/SentiStatus";

const topics = [
  ["Relational memory", "Senti keeps what it learns as connected records of people, things, events and relationships. Each new source adds to that memory, and nothing is silently overwritten."],
  ["Contextual interpretation", "Meaning depends on who wrote something, when, where and why. Senti separates what a source documents from what is only a possible interpretation, and says when evidence is missing."],
  ["Sentiment", "Instead of a single positive or negative label, the research asks how emotion and attitude relate to circumstances such as loss, social conditions or history. Today Senti only flags positive and negative wording."],
  ["Learning", "Today learning means evidence counting: links grow stronger or weaker as sources support or challenge them. Trained learning algorithms remain a research goal."],
  ["Evidence revision", "New sources can support, challenge or replace earlier links. Every earlier version is kept, so you can see how an interpretation changed and why."],
  ["Date Intelligence", "Every source can hold separate creation, publication, delivery, recording and broadcast dates, plus dates of events it describes. Each keeps the original wording, a searchable range, its precision (day, month, year, decade, range or unknown), where it came from and whether it's verified. Corrections add versions instead of overwriting. Experimental, in the private Studio."],
  ["Temporal reasoning", "Senti separates what was known when a source was made from what happened afterward. Later events may shape how a work was received, but they are never presented as causes of its creation."],
  ["Senti World Events Index", "Shared historical records with a date or range, place and scope (local to international), multiple categories, people involved, a fact/interpretation/disputed/incomplete label and supporting references with rights notes. Only researcher-approved records are used, and nothing is imported or written by AI. A small starter collection exists; importing from archives such as the Library of Congress or Wikidata is planned."],
  ["Context Lens", "For a dated source, Context Lens lists approved world events within a chosen window (±1, 5 or 10 years, or custom), filtered by category and scope, on a timeline beside the relationship graph. Each suggestion names its reason: time overlap only, shared name, shared place, or direct reference. Researchers link, qualify or reject each one, and decisions are versioned. Experimental, in the private Studio."],
  ["Evidence attribution", "Relationships point to the exact passages, transcript lines (with timestamps) or historical records behind them. Connection types are kept distinct: temporal overlap, thematic similarity, direct reference, corroboration, contradiction and documented historical connection. Causation is never assigned automatically."],
  ["Perspective and provenance", "Researchers can record whose perspective a source represents and what is known of its origin. Conflicting accounts stay visible. Senti does not infer anyone's race, politics, beliefs or motives."],
  ["Multimodal research", "In the private Studio, audio, video and images can be stored privately with their dates and attribution. Speech enters research only through a transcript a researcher provides; automatic transcription and image analysis are planned and will be labelled when they exist."],
  ["Computational efficiency", "Reusing structured knowledge, instead of recomputing everything for each question, may make contextual systems cheaper and faster. Comparing dates and filtering documented events needs no generative AI at all. This is a research goal being measured, not an established advantage."],
];
const works = ["Recording text observations in private, expiring sessions", "Finding names and things mentioned, and linking them through the verb between them", "Time hints (e.g. “every morning”, “Sunday”) and observation order", "Confidence scores from counts of supporting and contradicting observations", "Contradiction flags, user corrections and a revision history", "Evidence lookup: every link points back to the observations behind it", "Senti Core v0.1: structured events, stable entities, relationships labelled as recorded fact, inferred or hypothesis", "Versioned relationships: new evidence supports, contradicts or supersedes earlier links without erasing them", "Retrieval by entity, event or time range", "Reproducible rules-only and structured-memory evaluations on synthetic datasets"];
const experimentalNow = ["Date Intelligence: multiple dated roles per source, approximate periods and correction history", "Senti World Events Index with researcher review and version history (small starter set)", "Context Lens and timeline with stated reasons for every suggestion", "Audio, video and image sources with researcher-provided transcripts and descriptions", "SENTI-003: temporal and historical context evaluation on a small synthetic dataset (not yet evaluated publicly)"];
const experimental = ["Deeper interpretation: themes, tone, symbolism and alternative readings", "Finding patterns on its own, without rules written in advance", "Trained or learned models of any kind", "Automatic imports from archives such as the Library of Congress or Wikidata", "Automatic transcription of audio and video", "Behavioral prediction", "Automatic image and multimodal analysis", "Sentiment research beyond positive and negative wording", "Long-range reasoning across many sessions", "Benchmarks against trained-model and language-model baselines", "A dedicated Python research service"];
const layers = [
  ["1 · Input", "Public Lab: pasted text only. Private Studio: documents, plus audio, video and images with provided transcripts or descriptions."],
  ["2 · Context & relationships", "Entity extraction, relationship representation, event sequencing, temporal hints, evidence links, contradiction detection."],
  ["3 · Persistent memory", "Observations, entities, relationships, corrections and session history in a relational database."],
  ["4 · Learning & adaptation", "Today: smoothed counting scores updated by new evidence and feedback. Trained models will be described only once they exist and are evaluated."],
  ["5 · Inference", "Deterministic evidence retrieval and relationship queries. Generative AI is not called."],
  ["6 · Evaluation", "Versioned engines (senti-rules-0.1, senti-core-0.1), automated tests, reproducible evaluation runs tied to engine and dataset versions, and recorded engine errors for failure review."],
];

export default function SentiResearch() {
  const [docs, setDocs] = useState<{ id: string; title: string; body: string; published_at: string | null }[]>([]);
  useEffect(() => { supabase.from("senti_updates").select("id,title,body,published_at").eq("kind", "document").eq("published", true).order("published_at", { ascending: false }).then(({ data }) => setDocs(data ?? [])); }, []);
  return (
    <SentiShell>
      <SEOHead title="Research | Senti by Loumilab" description="How Senti approaches Date Intelligence, the World Events Index, Context Lens, relational memory, evidence and efficiency: what is operational, experimental and planned." path="/senti/research" />
      <section className="section-container max-w-4xl py-16 lg:py-24">
        <Eyebrow>Research</Eyebrow>
        <h1 className="mt-4 font-hero text-4xl font-semibold lg:text-6xl">Methodology, in plain terms.</h1>
        <p className="mt-6 text-lg leading-relaxed text-atmo-ivory/70">Senti investigates how software can identify, connect and retain relationships among language, sentiment, history and experience, and revise them as evidence arrives. Today's foundation is structured observation processing, relational memory, evidence tracking and experiment tooling. Date Intelligence, the World Events Index and Context Lens are the next direction, now experimental in the private Studio. Everything beyond that is labeled as research, and capabilities are described only after they have been built and tested.</p>

        <div className="mt-12"><SentiStatus /></div>

        <h2 className="mt-16 font-hero text-3xl font-semibold">The research areas.</h2>
        <dl className="mt-6 divide-y divide-atmo-ivory/10 border-y border-atmo-ivory/10">{topics.map(([t, d]) => <div key={t} className="grid gap-2 py-5 sm:grid-cols-3"><dt className="font-semibold">{t}</dt><dd className="text-atmo-ivory/65 sm:col-span-2">{d}</dd></div>)}</dl>

        <h2 className="mt-16 font-hero text-3xl font-semibold">Architecture.</h2>
        <dl className="mt-6 divide-y divide-atmo-ivory/10 border-y border-atmo-ivory/10">{layers.map(([t, d]) => <div key={t} className="grid gap-2 py-5 sm:grid-cols-3"><dt className="font-semibold">{t}</dt><dd className="text-atmo-ivory/65 sm:col-span-2">{d}</dd></div>)}</dl>

        <div className="mt-16 grid gap-10 sm:grid-cols-3">
          <div><h2 className="font-hero text-2xl font-semibold">Operational.</h2><ul className="mt-4 space-y-2 text-atmo-ivory/70">{works.map((w) => <li key={w}>— {w}</li>)}</ul></div>
          <div><h2 className="font-hero text-2xl font-semibold">Experimental.</h2><ul className="mt-4 space-y-2 text-atmo-ivory/70">{experimentalNow.map((w) => <li key={w}>— {w}</li>)}</ul></div>
          <div><h2 className="font-hero text-2xl font-semibold">Planned.</h2><ul className="mt-4 space-y-2 text-atmo-ivory/70">{experimental.map((w) => <li key={w}>— {w}</li>)}</ul></div>
        </div>

        <h2 className="mt-16 font-hero text-3xl font-semibold">How claims will be evaluated.</h2>
        <p className="mt-4 text-atmo-ivory/70">Each engine version is fixed and named. Changes are compared on the same recorded scenarios: how often relationships are extracted correctly, how corrections change later results, and how answers compare with a language-model baseline in accuracy, cost and speed. Results will be published here with their method, including failures.</p>

        <h2 className="mt-16 font-hero text-3xl font-semibold">Data and privacy.</h2>
        <p className="mt-4 text-atmo-ivory/70">Lab sessions are anonymous, expire after 30 days and can be deleted by the visitor at any time. Text is used for evaluation only when the visitor opts in. The Lab is not connected to Loumilab Orders or any customer data.</p>

        {docs.length > 0 && <><h2 className="mt-16 font-hero text-3xl font-semibold">Technical documents.</h2>
          <div className="mt-6 space-y-8">{docs.map((d) => <article key={d.id} className="border-t border-atmo-ivory/10 pt-6"><h3 className="text-xl font-semibold">{d.title}</h3><p className="mt-1 text-xs text-atmo-ivory/45">{d.published_at && new Date(d.published_at).toLocaleDateString()}</p><p className="mt-3 whitespace-pre-line text-atmo-ivory/70">{d.body}</p></article>)}</div></>}
      </section>
    </SentiShell>
  );
}
