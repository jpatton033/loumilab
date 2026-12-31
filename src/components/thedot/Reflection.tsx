export default function Reflection({ question, perspective }: { question: string; perspective: string }) {
  if (!question.trim() || !perspective.trim()) return null;
  return <section className="dot-reflection" aria-label="A question to sit with">
    <p className="dot-kicker">A question to sit with</p>
    <h2 className="dot-serif mt-5 text-2xl leading-[1.35] sm:text-4xl">{question}</h2>
    <details className="mt-8">
      <summary className="w-fit cursor-pointer border-b border-current pb-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">Explore a perspective</summary>
      <p className="mt-6 max-w-2xl whitespace-pre-line text-lg leading-relaxed">{perspective}</p>
    </details>
  </section>;
}
