import { lazy, Suspense, useState, type ReactNode } from "react";
import { AlertTriangle, Info, Lightbulb } from "lucide-react";
import { SOURCE_KIND_LABEL, hasSource, safeHref, safeImageSrc, toEmbedUrl, validateChart, type ChartSpec, type SourceRef } from "@/lib/kc/richDoc";
import { cn } from "@/lib/utils";

const ChartView = lazy(() => import("./ChartView"));

/** Shared visual blocks: rendered identically in the editor and on the public article. */
export const SourceLine = ({ source }: { source?: SourceRef | null }) => {
  if (!hasSource(source)) return null;
  const href = safeHref(source.url);
  const parts = [source.author, source.date].filter(Boolean).join(", ");
  return (
    <p className="mt-2 text-[0.8rem] leading-snug text-foreground/60">
      {source.kind && <span className="mr-1.5 rounded-full border border-border px-1.5 py-px text-[0.7rem] uppercase tracking-wide">{SOURCE_KIND_LABEL[source.kind]}</span>}
      <span>Source: </span>
      {href ? <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{source.title || href}</a> : <span>{source.title}</span>}
      {parts && <span>{source.title || href ? " — " : ""}{parts}</span>}
      {source.notes && <span className="block">{source.notes}</span>}
    </p>
  );
};

export const FigureBlock = ({ src, alt, caption, width, align, source }: { src?: string; alt?: string; caption?: string; width?: string; align?: string; source?: SourceRef }) => {
  const safe = safeImageSrc(src);
  return (
    <figure className={cn("my-8", width === "full" ? "w-full" : width === "small" ? "max-w-sm" : "max-w-2xl", align === "center" ? "mx-auto" : align === "right" ? "ml-auto" : "")}>
      {safe ? (
        <img src={safe} alt={alt || ""} loading="lazy" decoding="async" className="w-full rounded-2xl border border-border bg-white" />
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-foreground/60">Image unavailable</div>
      )}
      {(caption || hasSource(source)) && (
        <figcaption className="mt-2 text-sm text-foreground/70">{caption}<SourceLine source={source} /></figcaption>
      )}
    </figure>
  );
};

export const ChartBlock = ({ spec }: { spec: ChartSpec }) => {
  const [showData, setShowData] = useState(false);
  const v = validateChart(spec);
  if (!v.ok) return <div className="my-8 rounded-2xl border border-dashed border-border p-6 text-sm text-foreground/60">Chart unavailable: {(v as { error: string }).error}</div>;
  const s = v.spec;
  const summary = s.description || `${s.title || "Chart"}: ${s.columns.slice(1).join(", ")} by ${s.columns[0]}.`;
  return (
    <figure className="my-10 rounded-3xl border border-border bg-white/60 p-5 sm:p-6" role="group" aria-label={s.title || "Chart"}>
      {s.title && <p className="font-display text-base font-semibold text-foreground">{s.title}</p>}
      {s.description && <p className="mt-1 text-sm text-foreground/70">{s.description}</p>}
      <div className="mt-4" role="img" aria-label={summary}>
        <Suspense fallback={<div className="h-[320px] animate-pulse rounded-2xl bg-muted/40" />}>
          <ChartView spec={s} />
        </Suspense>
      </div>
      <button type="button" onClick={() => setShowData((x) => !x)} className="mt-3 text-xs font-medium text-foreground/70 underline underline-offset-2">
        {showData ? "Hide data" : "View data"}
      </button>
      {showData && <DataTable columns={s.columns} rows={s.rows} />}
      {(s.caption || hasSource(s.source)) && <figcaption className="mt-3 text-sm text-foreground/70">{s.caption}<SourceLine source={s.source} /></figcaption>}
      <noscript><DataTable columns={s.columns} rows={s.rows} /></noscript>
    </figure>
  );
};

const DataTable = ({ columns, rows }: { columns: string[]; rows: (string | number | null)[][] }) => (
  <div className="mt-3 overflow-x-auto">
    <table className="w-full text-sm">
      <thead><tr>{columns.map((c) => <th key={c} className="border-b border-border px-2 py-1 text-left font-semibold">{c}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-border/60 px-2 py-1">{c ?? "—"}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

export const StatBlock = ({ value, label, context, source }: { value?: string; label?: string; context?: string; source?: SourceRef }) => (
  <aside className="my-8 border-l-2 border-foreground/80 pl-5">
    <p className="font-hero text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">{value}</p>
    {label && <p className="mt-1 text-base font-medium text-foreground">{label}</p>}
    {context && <p className="mt-1 text-sm text-foreground/70">{context}</p>}
    <SourceLine source={source} />
  </aside>
);

const CALLOUT_ICON = { note: Info, tip: Lightbulb, warning: AlertTriangle };
export const CalloutBlock = ({ tone = "note", title, children }: { tone?: "note" | "tip" | "warning"; title?: string; children: ReactNode }) => {
  const Icon = CALLOUT_ICON[tone] ?? Info;
  return (
    <aside className="my-8 flex gap-3 rounded-2xl border border-border bg-muted/40 p-5">
      <Icon className="mt-1 h-4 w-4 shrink-0 text-foreground/70" aria-hidden />
      <div className="min-w-0 flex-1 [&>p]:my-1">
        {title && <p className="font-semibold text-foreground">{title}</p>}
        {children}
      </div>
    </aside>
  );
};

export const ReferenceBlock = ({ source }: { source?: SourceRef }) =>
  hasSource(source) ? (
    <div className="my-6 rounded-2xl border border-border p-4 text-sm">
      <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-foreground/55">Reference{source.kind ? ` · ${SOURCE_KIND_LABEL[source.kind]}` : ""}</p>
      <p className="mt-1 font-medium text-foreground">
        {safeHref(source.url) ? <a href={safeHref(source.url)!} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{source.title || source.url}</a> : source.title}
      </p>
      {(source.author || source.date) && <p className="text-foreground/70">{[source.author, source.date].filter(Boolean).join(", ")}</p>}
      {source.notes && <p className="mt-1 text-foreground/70">{source.notes}</p>}
    </div>
  ) : null;

export const EmbedBlock = ({ url, title, caption }: { url?: string; title?: string; caption?: string }) => {
  const src = url ? toEmbedUrl(url) : null;
  if (!src) return <div className="my-8 rounded-2xl border border-dashed border-border p-6 text-sm text-foreground/60">Video unavailable (only YouTube and Vimeo are allowed).</div>;
  return (
    <figure className="my-8">
      <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-black">
        <iframe src={src} title={title || "Video"} loading="lazy" className="h-full w-full" allow="encrypted-media; picture-in-picture; fullscreen" sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin" />
      </div>
      {caption && <figcaption className="mt-2 text-sm text-foreground/70">{caption}</figcaption>}
    </figure>
  );
};
