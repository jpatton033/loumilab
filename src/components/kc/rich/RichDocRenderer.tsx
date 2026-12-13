import type { ReactNode } from "react";
import { slugify } from "@/lib/kc/types";
import { docText, safeHref, type DocNode } from "@/lib/kc/richDoc";
import { CalloutBlock, ChartBlock, EmbedBlock, FigureBlock, ReferenceBlock, SourceLine, StatBlock } from "./Blocks";

/**
 * Renders rich_v1 article JSON as React elements. No HTML string is ever injected:
 * unknown node types are dropped, links/images/embeds go through allowlists.
 */
const align = (n: DocNode) => {
  const a = n.attrs?.textAlign;
  return a === "center" || a === "right" || a === "justify" ? { textAlign: a } : undefined;
};

const renderText = (n: DocNode, key: number): ReactNode => {
  let el: ReactNode = n.text ?? "";
  for (const m of n.marks ?? []) {
    switch (m.type) {
      case "bold": el = <strong>{el}</strong>; break;
      case "italic": el = <em>{el}</em>; break;
      case "underline": el = <u>{el}</u>; break;
      case "strike": el = <s>{el}</s>; break;
      case "code": el = <code className="rounded bg-muted px-1 py-0.5 text-[0.9em]">{el}</code>; break;
      case "superscript": el = <sup>{el}</sup>; break;
      case "subscript": el = <sub>{el}</sub>; break;
      case "link": {
        const href = safeHref(m.attrs?.href);
        if (href) {
          const ext = /^https?:/i.test(href);
          el = <a href={href} className="text-foreground underline decoration-foreground/40 underline-offset-[3px] hover:decoration-foreground" {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{el}</a>;
        }
        break;
      }
    }
  }
  return <span key={key}>{el}</span>;
};

const kids = (n: DocNode) => (n.content ?? []).map((c, i) => renderNode(c, i));

export const renderNode = (n: DocNode, key: number): ReactNode => {
  switch (n.type) {
    case "text": return renderText(n, key);
    case "hardBreak": return <br key={key} />;
    case "paragraph": return <p key={key} style={align(n)} className="my-5">{kids(n)}</p>;
    case "heading": {
      const lvl = Math.min(4, Math.max(2, Number(n.attrs?.level) || 2));
      const id = slugify(docText(n));
      if (lvl === 2) return <h2 key={key} id={id} style={align(n)} className="mt-14 scroll-mt-28 font-hero text-[1.75rem] font-semibold leading-tight tracking-tight text-foreground">{kids(n)}</h2>;
      if (lvl === 3) return <h3 key={key} id={id} style={align(n)} className="mt-10 font-display text-xl font-semibold text-foreground">{kids(n)}</h3>;
      return <h4 key={key} id={id} style={align(n)} className="mt-8 font-display text-lg font-semibold text-foreground">{kids(n)}</h4>;
    }
    case "bulletList": return <ul key={key} className="my-5 list-disc space-y-2 pl-6">{kids(n)}</ul>;
    case "orderedList": return <ol key={key} start={n.attrs?.start ?? 1} className="my-5 list-decimal space-y-2 pl-6">{kids(n)}</ol>;
    case "listItem": return <li key={key} className="[&>p]:my-1">{kids(n)}</li>;
    case "blockquote": return <blockquote key={key} className="my-8 border-l-2 border-foreground/70 pl-5 text-[1.2rem] text-foreground/85">{kids(n)}</blockquote>;
    case "codeBlock": return <pre key={key} className="my-6 overflow-x-auto rounded-2xl bg-[#141414] p-4 text-sm text-[#eee]"><code>{docText(n)}</code></pre>;
    case "horizontalRule": return <hr key={key} className="my-12 border-border" />;
    case "table": {
      const caption = n.attrs?.caption as string | undefined;
      return (
        <figure key={key} className="my-8">
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[480px] border-collapse text-[0.95rem]">
              <tbody>{kids(n)}</tbody>
            </table>
          </div>
          {(caption || n.attrs?.source) && <figcaption className="mt-2 text-sm text-foreground/70">{caption}<SourceLine source={n.attrs?.source} /></figcaption>}
        </figure>
      );
    }
    case "tableRow": return <tr key={key}>{kids(n)}</tr>;
    case "tableHeader":
    case "tableCell": {
      const Tag = n.type === "tableHeader" ? "th" : "td";
      const w = Array.isArray(n.attrs?.colwidth) ? n.attrs!.colwidth[0] : undefined;
      return (
        <Tag key={key} colSpan={n.attrs?.colspan ?? 1} rowSpan={n.attrs?.rowspan ?? 1} style={w ? { width: w } : undefined}
          className={Tag === "th" ? "border-b border-border bg-muted/50 px-3 py-2 text-left align-top font-semibold [&>p]:my-0" : "border-b border-border/60 px-3 py-2 align-top [&>p]:my-0"}>
          {kids(n)}
        </Tag>
      );
    }
    case "figure": return <FigureBlock key={key} {...(n.attrs ?? {})} />;
    case "chart": return n.attrs?.spec ? <ChartBlock key={key} spec={n.attrs.spec} /> : null;
    case "stat": return <StatBlock key={key} {...(n.attrs ?? {})} />;
    case "callout": return <CalloutBlock key={key} tone={n.attrs?.tone} title={n.attrs?.title}>{kids(n)}</CalloutBlock>;
    case "reference": return <ReferenceBlock key={key} source={n.attrs?.source} />;
    case "embed": return <EmbedBlock key={key} {...(n.attrs ?? {})} />;
    default: return null;
  }
};

const RichDocRenderer = ({ doc }: { doc: DocNode }) => (
  <div className="max-w-none text-[1.125rem] leading-[1.75] text-foreground/88">{kids(doc)}</div>
);

export const docHeadings = (doc?: DocNode | null) =>
  (doc?.content ?? [])
    .filter((n) => n.type === "heading" && Number(n.attrs?.level) === 2)
    .map((n) => { const text = docText(n).trim(); return { id: slugify(text), text }; })
    .filter((h) => h.text);

export default RichDocRenderer;
