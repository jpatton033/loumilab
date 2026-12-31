/**
 * Loumilab branded email frame and body preparation.
 *
 * Single source for the composer preview and the sending function: the app's
 * `src/lib/admin/mailFrame.ts` re-exports this file, so what is previewed is
 * what leaves. Keep it free of imports and runtime-specific APIs.
 */
export interface FrameOptions {
  bodyHtml: string;
  signatureHtml?: string;
  attachments?: { name: string; url: string; size: number }[];
}

const BLUE = "#0b72f3";
const CHARCOAL = "#18181b";
const MUTED = "#6b6f76";
const TEXT = "#3f4247";
const FONT = "'Space Grotesk',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/* ------------------------------------------------------------------ */
/* Body preparation                                                    */
/* ------------------------------------------------------------------ */

/** Zero-width and joiner characters that word processors leave behind. */
const INVISIBLE = /[\u200B\u200C\u200D\u2060\uFEFF]/g;

/** Fonts named by their internal (PostScript) name only exist on the author's device. */
const isDeviceOnlyFont = (family: string) => /(PS|MT)(-[A-Za-z]+)?$|-(Bold|Italic|Regular|Medium|Light)[A-Za-z]*$/.test(family.replace(/['"]/g, "").trim());

const withFallback = (family: string) => {
  if (family.includes(",")) return family;
  const bare = family.replace(/['"]/g, "").trim();
  const generic = /times|georgia|garamond|serif|palatino|baskerville/i.test(bare) && !/sans/i.test(bare) ? "serif" : /courier|mono|consolas|menlo/i.test(bare) ? "monospace" : "sans-serif";
  return `'${bare}',${generic}`;
};

const parseStyle = (style: string): [string, string][] =>
  style
    .split(";")
    .map((d) => {
      const i = d.indexOf(":");
      return i < 0 ? null : ([d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()] as [string, string]);
    })
    .filter((d): d is [string, string] => !!d && !!d[0] && !!d[1]);

const BROWSER_LINK_BLUE = /^(rgb\(\s*0\s*,\s*0\s*,\s*238\s*\)|#0000ee|#00e)$/i;

/** Drops declarations that only make sense on the author's device. */
const tidyDeclarations = (decls: [string, string][]): [string, string][] =>
  decls
    .filter(([k, v]) => !(k === "line-height" && v.toLowerCase() === "normal"))
    .filter(([k, v]) => !(k === "color" && BROWSER_LINK_BLUE.test(v)))
    .filter(([k, v]) => !(k === "font-family" && isDeviceOnlyFont(v)))
    .filter(([k]) => !k.startsWith("mso-") && !k.startsWith("-webkit-"))
    .map(([k, v]) => (k === "font-family" ? ([k, withFallback(v)] as [string, string]) : [k, v]));

const serialiseStyle = (decls: [string, string][]) => decls.map(([k, v]) => `${k}:${v}`).join(";");

/** Spacing and brand styling written onto each element, since mail apps ignore stylesheets. */
const DEFAULTS: Record<string, string> = {
  p: "margin:0 0 14px",
  h1: `margin:8px 0 12px;font-size:24px;line-height:1.25;font-weight:bold;color:${CHARCOAL}`,
  h2: `margin:16px 0 8px;font-size:20px;line-height:1.3;font-weight:bold;color:${CHARCOAL}`,
  h3: `margin:12px 0 8px;font-size:17px;line-height:1.35;font-weight:bold;color:${CHARCOAL}`,
  ul: "margin:0 0 14px;padding:0 0 0 22px",
  ol: "margin:0 0 14px;padding:0 0 0 22px",
  li: "margin:0 0 6px",
  blockquote: `margin:0 0 14px;padding:0 0 0 12px;border-left:2px solid #e6e7ea;font-style:italic;color:${MUTED}`,
  hr: "border:0;border-top:1px solid #e6e7ea;margin:20px 0",
  img: "max-width:100%;height:auto;border:0;border-radius:12px;margin:12px 0",
  table: "width:100%;border-collapse:collapse;margin:12px 0;font-size:14px",
  th: "border:1px solid #e6e7ea;padding:4px 8px;text-align:left;vertical-align:top;background-color:#f4f4f5;font-weight:bold",
  td: "border:1px solid #e6e7ea;padding:4px 8px;vertical-align:top",
  a: `color:${BLUE};text-decoration:underline`,
};

const STYLE_ATTR = /\sstyle\s*=\s*("([^"]*)"|'([^']*)')/i;

const LOUMILAB_HTTP_HREF = /(href\s*=\s*["'])http:\/\/((?:www\.)?loumilab\.com)(?=[/"'?#])/gi;

/** Loumilab links always use the secure address; applied on paste, in the editor and again at send. */
export const secureLoumilabLinks = (html: string): string => html.replace(LOUMILAB_HTTP_HREF, "$1https://$2");

/** The same rule for one address typed into the link box. */
export const secureLoumilabUrl = (url: string): string =>
  url.trim().replace(/^http:\/\/((?:www\.)?loumilab\.com)(?=$|[/?#])/i, "https://$1");

/** Links that would still leave as plain http: every http link that is not Loumilab's own. */
export const insecureLinks = (html: string): string[] => {
  const found = [...secureLoumilabLinks(html).matchAll(/href\s*=\s*["'](http:\/\/[^"']+)["']/gi)].map((m) => m[1]);
  return [...new Set(found)];
};

/** Switches every plain-http link to https, for the composer's "Fix links" action. */
export const secureAllLinks = (html: string): string => html.replace(/(href\s*=\s*["'])http:\/\//gi, "$1https://");

/**
 * Makes editor HTML safe to hand to mail apps: removes invisible characters
 * and device-only formatting, writes spacing and brand styling onto every
 * element, and upgrades plain-http links to this site.
 */
export const prepareEmailBody = (html: string): string => {
  if (!html) return "";
  let out = html.replace(INVISIBLE, "");

  out = secureLoumilabLinks(out);

  // Every element: tidy its own styling, then put the defaults in front so chosen formatting still wins.
  out = out.replace(/<([a-z][a-z0-9]*)(?=[\s>/])([^>]*)>/gi, (whole, rawTag: string, attrs: string) => {
    const tag = rawTag.toLowerCase();
    const match = attrs.match(STYLE_ATTR);
    const own = match ? tidyDeclarations(parseStyle(match[2] ?? match[3] ?? "")) : [];
    const base = DEFAULTS[tag];
    if (!match && !base) return whole;
    const ownKeys = new Set(own.map(([k]) => k));
    const merged = [...(base ? parseStyle(base).filter(([k]) => !ownKeys.has(k)) : []), ...own];
    const rest = match ? attrs.replace(STYLE_ATTR, "") : attrs;
    const selfClose = /\/\s*$/.test(rest);
    const cleanRest = rest.replace(/\/\s*$/, "").replace(/\s+$/, "");
    const style = merged.length ? ` style="${serialiseStyle(merged)}"` : "";
    return `<${tag}${cleanRest}${style}${selfClose ? " /" : ""}>`;
  });

  // Leftovers of removed formatting.
  for (let i = 0; i < 3; i += 1) {
    out = out
      .replace(/<span(?:\s[^>]*)?>\s*<\/span>/gi, "")
      .replace(/<span(?:\s[^>]*)?>\s*(<br\s*\/?>)\s*<\/span>/gi, "$1")
      .replace(/<span>([\s\S]*?)<\/span>/gi, (m, inner: string) => (/<span/i.test(inner) ? m : inner));
  }

  // Paragraphs that only wrap a list item or table cell need no spacing of their own.
  out = out.replace(/(<(?:li|td|th)\b[^>]*>\s*<p\b[^>]*style=")margin:0 0 14px/gi, "$1margin:0");

  return out;
};

/**
 * Cleans HTML pasted from another program before it enters the editor:
 * foreign fonts, sizes, spacing and colours go; bold, italic, underline,
 * alignment, links, lists and headings stay.
 */
export const cleanPastedHtml = (html: string): string => {
  // Content copied from this editor keeps the formatting chosen in it.
  if (/data-pm-slice/i.test(html)) return html;
  const KEEP = new Set(["font-weight", "font-style", "text-decoration", "text-decoration-line", "text-align"]);
  return secureLoumilabLinks(html)
    .replace(INVISIBLE, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?(font|o:p|meta|style|xml)[^>]*>/gi, "")
    .replace(/\s(class|face|size|color|bgcolor|lang)\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi, (_m, _q, a?: string, b?: string) => {
      const kept = parseStyle(a ?? b ?? "").filter(([k, v]) => KEEP.has(k) && !/^(normal|none|start|left|400)$/i.test(v));
      return kept.length ? ` style="${serialiseStyle(kept)}"` : "";
    });
};

/* ------------------------------------------------------------------ */
/* Plain text                                                          */
/* ------------------------------------------------------------------ */

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

/** Readable text for one block of editor HTML: blank line between paragraphs, links written out. */
export const emailBodyToText = (html: string): string =>
  decode(
    (html ?? "")
      .replace(INVISIBLE, "")
      .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
      .replace(/\s*\n\s*/g, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<li[^>]*>/gi, "- ")
      .replace(/<\/(li|tr)>/gi, "\n")
      .replace(/<hr[^>]*>/gi, "\n\n---\n\n")
      .replace(/<\/(p|div|h[1-6]|blockquote|ul|ol|table)>/gi, "\n\n")
      .replace(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, inner: string) => {
        const label = inner.replace(/<[^>]+>/g, "").trim();
        const bare = (s: string) => s.replace(/^(https?:\/\/|mailto:)/i, "").replace(/\/$/, "").toLowerCase();
        if (!label) return href;
        return bare(label) === bare(href) ? (/^mailto:/i.test(href) ? label : href) : `${label} (${href})`;
      })
      .replace(/<[^>]+>/g, ""),
  )
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** The plain-text alternative that travels with the branded email. */
export const buildBrandedEmailText = ({ bodyHtml, signatureHtml, attachments }: FrameOptions): string => {
  const files = (attachments ?? []).filter((a) => a.url);
  const parts = [emailBodyToText(prepareEmailBody(bodyHtml))];
  if (signatureHtml?.trim()) parts.push(emailBodyToText(signatureHtml));
  if (files.length) {
    parts.push(["Files", ...files.map((f) => `- ${f.name} (${formatBytes(f.size)}): ${f.url}`), "Secure download links, valid for 7 days."].join("\n"));
  }
  parts.push("--\nLoumilab · Design. Build. Innovate. Secure.\nReply to this email or write to hello@loumilab.com.");
  parts.push("The Dot. Newsletter — A Loumilab Brief\nIdeas, technology, and what's next.\nSubscribe: https://loumilab.com/the-dot");
  return parts.filter(Boolean).join("\n\n");
};

/* ------------------------------------------------------------------ */
/* Frame                                                               */
/* ------------------------------------------------------------------ */

const escapeText = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/** First sentence or so of the message, shown next to the subject in the inbox list. */
export const emailPreheader = (bodyHtml: string): string => {
  const text = emailBodyToText(bodyHtml).replace(/\s+/g, " ").trim();
  if (text.length <= 120) return text;
  const cut = text.slice(0, 120);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 60)).trim()}…`;
};

export const buildBrandedEmail = ({ bodyHtml, signatureHtml, attachments }: FrameOptions): string => {
  const body = prepareEmailBody(bodyHtml);
  const signature = prepareEmailBody(signatureHtml?.trim() ?? "");
  const files = (attachments ?? []).filter((a) => a.url);
  const cell = `font-family:${FONT};text-align:left`;

  const attachmentBlock = files.length
    ? `<tr><td style="${cell};padding:28px 0 0">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="${cell};border-top:1px solid #e6e7ea;padding:18px 0 0">
            <p style="margin:0 0 10px;font-size:13px;font-weight:bold;color:${CHARCOAL}">Files</p>
            ${files
              .map(
                (f) =>
                  `<p style="margin:0 0 6px;font-size:13px;color:${MUTED}"><a href="${f.url}" style="color:${BLUE};text-decoration:none">${f.name}</a> · ${formatBytes(
                    f.size,
                  )}</p>`,
              )
              .join("")}
            <p style="margin:8px 0 0;font-size:12px;color:${MUTED}">Secure download links, valid for 7 days.</p>
          </td></tr></table>
        </td></tr>`
    : "";

  const signatureBlock = signature
    ? `<tr><td style="${cell};padding:12px 0 0;font-size:14px;line-height:1.6;color:${TEXT}">${signature}</td></tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en" dir="ltr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light" /><title>Loumilab</title></head>
<body style="margin:0;padding:0;background-color:#ffffff">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#ffffff">${escapeText(emailPreheader(body))}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff">
    <tr><td align="center" style="padding:32px 16px">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;border:1px solid #e6e7ea;border-radius:20px;border-collapse:separate;background-color:#ffffff">
        <tr><td style="padding:32px 28px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td style="${cell};padding:0 0 24px;font-size:15px;font-weight:bold;letter-spacing:0.18em;color:${CHARCOAL}">LOUMILAB<span style="color:${BLUE}">.</span></td></tr>
            <tr><td style="${cell};font-size:15px;line-height:1.65;color:${TEXT}">${body}</td></tr>
            ${signatureBlock}
            ${attachmentBlock}
            <tr><td style="${cell};padding:14px 0 0">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="${cell};border-top:1px solid #e6e7ea;padding:18px 0 0;font-size:13px;line-height:1.6;color:${MUTED}">
                Loumilab · Design. Build. Innovate. Secure.<br />
                Reply to this email or write to <a href="mailto:hello@loumilab.com" style="color:${BLUE};text-decoration:none">hello@loumilab.com</a>.
              </td></tr>
              <tr><td style="${cell};padding:18px 0 0;font-size:13px;line-height:1.6;color:${MUTED}">
                <strong style="color:${CHARCOAL}">The Dot<span style="color:${BLUE}">.</span> Newsletter — A Loumilab Brief</strong><br />
                Ideas, technology, and what's next.<br />
                <a href="https://loumilab.com/the-dot" style="color:${BLUE};text-decoration:none">Subscribe to The Dot. Newsletter</a>
              </td></tr></table>
            </td></tr>
          </table>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
};

/** Very small allowlist sanitiser for editor HTML arriving from the admin UI. */
export const sanitizeEmailHtml = (html: string): string =>
  html
    .replace(/<\s*(script|style|iframe|object|embed|form|meta|link)[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|form|meta|link)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
