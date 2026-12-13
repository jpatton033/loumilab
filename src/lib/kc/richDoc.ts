/**
 * Knowledge Center rich article format (body_format = "rich_v1").
 * The document is Tiptap JSON; this module holds the pure, testable rules for its custom blocks:
 * chart data, CSV/TSV import, source attribution, safe embeds and safe links.
 */
export const RICH_FORMAT = "rich_v1" as const;
export const RICH_VERSION = 1;

export type SourceKind = "research" | "internal" | "illustrative" | "projection";
export const SOURCE_KIND_LABEL: Record<SourceKind, string> = {
  research: "Published research",
  internal: "Internal analysis",
  illustrative: "Illustrative example",
  projection: "Projection",
};

export interface SourceRef {
  title?: string;
  author?: string;
  date?: string;
  url?: string;
  notes?: string;
  kind?: SourceKind;
}

export const hasSource = (s?: SourceRef | null): s is SourceRef =>
  !!s && !!(s.title || s.author || s.url || s.notes || s.date);

export type ChartType = "bar" | "hbar" | "stacked" | "line" | "area" | "pie" | "doughnut" | "scatter";
export const CHART_TYPES: { value: ChartType; label: string }[] = [
  { value: "bar", label: "Bar (grouped)" },
  { value: "hbar", label: "Horizontal bar" },
  { value: "stacked", label: "Stacked bar" },
  { value: "line", label: "Line" },
  { value: "area", label: "Area" },
  { value: "pie", label: "Pie" },
  { value: "doughnut", label: "Doughnut" },
  { value: "scatter", label: "Scatter" },
];

export interface ChartSpec {
  type: ChartType;
  title?: string;
  description?: string;
  /** First column = category (or x for scatter); remaining columns = series. */
  columns: string[];
  rows: (string | number | null)[][];
  xLabel?: string;
  yLabel?: string;
  unit?: string;
  legend?: boolean;
  caption?: string;
  source?: SourceRef;
}

/** Restrained editorial palette (not Loumilab Blue, which is reserved for the Dot). */
export const CHART_COLORS = ["#E8E1D3", "#B08D57", "#6F8F86", "#8C5A5A", "#5E6B85", "#A3A3A3"];

const MAX_ROWS = 500;
const MAX_SERIES = 12;

export const toNumber = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const t = v.trim().replace(/[$€£,%\s]/g, "").replace(/^\((.*)\)$/, "-$1");
  if (!t || !/^-?\d*\.?\d+(e-?\d+)?$/i.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/** Validate and normalize a chart spec. Returns errors instead of guessing values. */
export const validateChart = (spec: ChartSpec): { ok: true; spec: ChartSpec } | { ok: false; error: string } => {
  const cols = (spec.columns ?? []).map((c) => String(c ?? "").trim());
  if (cols.length < 2) return { ok: false, error: "A chart needs a label column and at least one data column." };
  if (cols.length - 1 > MAX_SERIES) return { ok: false, error: `Use at most ${MAX_SERIES} data series.` };
  const rows = (spec.rows ?? []).filter((r) => Array.isArray(r) && r.some((c) => String(c ?? "").trim() !== ""));
  if (rows.length === 0) return { ok: false, error: "Add at least one row of data." };
  if (rows.length > MAX_ROWS) return { ok: false, error: `Use at most ${MAX_ROWS} rows.` };
  const norm = rows.map((r) => {
    const out: (string | number | null)[] = [spec.type === "scatter" ? toNumber(r[0]) : String(r[0] ?? "").trim()];
    for (let i = 1; i < cols.length; i++) out.push(toNumber(r[i]));
    return out;
  });
  if (spec.type === "scatter" && norm.some((r) => r[0] === null))
    return { ok: false, error: "Scatter plots need a number in the first column." };
  const anyNumber = norm.some((r) => r.slice(1).some((v) => v !== null));
  if (!anyNumber) return { ok: false, error: "The data columns contain no numbers." };
  if ((spec.type === "pie" || spec.type === "doughnut") && norm.some((r) => (r[1] as number | null) !== null && (r[1] as number) < 0))
    return { ok: false, error: "Pie charts cannot show negative values." };
  return { ok: true, spec: { ...spec, columns: cols, rows: norm } };
};

/** Parse CSV or tab-separated text (spreadsheet clipboard) into rows. Handles quotes. */
export const parseDelimited = (text: string): string[][] => {
  const src = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  if (!src) return [];
  const firstLine = src.split("\n")[0];
  const delim = firstLine.includes("\t") ? "\t" : (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") q = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  row.push(cell);
  rows.push(row);
  const width = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => [...r.map((c) => c.trim()), ...Array(width - r.length).fill("")]);
};

/** True when plain clipboard text looks like a pasted spreadsheet range. */
export const looksTabular = (text: string) => {
  const lines = text.replace(/\r\n?/g, "\n").trim().split("\n");
  if (lines.length < 2 || !lines[0].includes("\t")) return false;
  const n = lines[0].split("\t").length;
  return n >= 2 && lines.every((l) => l.split("\t").length === n);
};

export const rowsToChart = (rows: string[][], type: ChartType = "bar"): ChartSpec => ({
  type,
  columns: rows[0] ?? [],
  rows: rows.slice(1),
  legend: (rows[0]?.length ?? 0) > 2,
});

/** Only YouTube and Vimeo embeds; returns the privacy-friendly embed URL or null. */
export const toEmbedUrl = (raw: string): string | null => {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\./, "");
  const id = (s: string | null | undefined, re: RegExp) => (s && re.test(s) ? s : null);
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const v = u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : u.pathname.startsWith("/shorts/") ? u.pathname.split("/")[2] : u.searchParams.get("v");
    const ok = id(v, /^[\w-]{11}$/);
    return ok ? `https://www.youtube-nocookie.com/embed/${ok}` : null;
  }
  if (host === "youtu.be") {
    const ok = id(u.pathname.slice(1), /^[\w-]{11}$/);
    return ok ? `https://www.youtube-nocookie.com/embed/${ok}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const ok = id(u.pathname.split("/").filter(Boolean).pop(), /^\d{6,12}$/);
    return ok ? `https://player.vimeo.com/video/${ok}` : null;
  }
  return null;
};

/** Links: http(s), mailto, site-relative and anchors only. */
export const safeHref = (href: unknown): string | null => {
  if (typeof href !== "string") return null;
  const h = href.trim();
  if (/^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(h)) return h;
  return null;
};

/** Images must be https (our storage) — never data:, blob: or javascript:. */
export const safeImageSrc = (src: unknown): string | null =>
  typeof src === "string" && /^https:\/\//i.test(src.trim()) ? src.trim() : null;

export interface DocNode {
  type: string;
  attrs?: Record<string, any>;
  content?: DocNode[];
  marks?: { type: string; attrs?: Record<string, any> }[];
  text?: string;
}

export const docText = (n?: DocNode | null): string =>
  !n ? "" : n.type === "text" ? n.text ?? "" : (n.content ?? []).map(docText).join(n.type === "paragraph" || n.type === "heading" ? "\n" : " ");

export const docHasType = (n: DocNode | null | undefined, type: string): boolean =>
  !!n && (n.type === type || (n.content ?? []).some((c) => docHasType(c, type)));

export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
