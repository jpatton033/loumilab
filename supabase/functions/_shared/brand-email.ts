/**
 * The one Loumilab look for automatic emails: white card, hairline border,
 * the LOUMILAB. wordmark with its blue dot, charcoal buttons.
 * Matches the Loumilab Mail frame and the sign-in emails. Import-free.
 */
export const brand = {
  blue: "#0b72f3",
  charcoal: "#18181b",
  text: "#3f4247",
  muted: "#6b6f76",
  border: "#e6e7ea",
  soft: "#f6f7f9",
  bg: "#ffffff",
  font: "'Space Grotesk',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface BrandShellOptions {
  /** Plain text shown beside the subject in the inbox list. */
  preview?: string;
  /** Plain text; escaped here. */
  heading?: string;
  /** Trusted, already-escaped HTML. */
  body: string;
  /** Small product label beside the wordmark, e.g. "Sites". Plain text. */
  label?: string;
  /** Extra footer line. Plain text. */
  footer?: string;
  width?: number;
}

/** Wordmark row shared by every Loumilab email. */
export const brandWordmark = (label?: string) =>
  `<p style="margin:0 0 24px;font-size:15px;font-weight:bold;letter-spacing:0.18em;color:${brand.charcoal};font-family:${brand.font}">LOUMILAB<span style="color:${brand.blue}">.</span>${
    label ? `<span style="font-weight:normal;letter-spacing:0.14em;font-size:12px;color:${brand.muted}"> &nbsp;${esc(label).toUpperCase()}</span>` : ""
  }</p>`;

export const brandButton = (href: string, label: string) =>
  `<p style="margin:22px 0"><a href="${href}" style="display:inline-block;background-color:${brand.charcoal};color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:999px">${esc(label)}</a></p>`;

export function brandShell({ preview, heading, body, label, footer, width = 560 }: BrandShellOptions): string {
  const cell = `font-family:${brand.font};text-align:left`;
  const pre = (preview ?? heading ?? "").trim();
  return `<!DOCTYPE html>
<html lang="en" dir="ltr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light" /><title>Loumilab</title></head>
<body style="margin:0;padding:0;background-color:${brand.bg}">
${pre ? `<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#ffffff">${esc(pre)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${brand.bg}">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="${width}" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${width}px;border:1px solid ${brand.border};border-radius:20px;border-collapse:separate;background-color:${brand.bg}">
<tr><td style="${cell};padding:32px 28px;font-size:15px;line-height:1.6;color:${brand.charcoal}">
${brandWordmark(label)}
${heading ? `<h1 style="margin:0 0 16px;font-size:22px;line-height:1.25;font-weight:bold;letter-spacing:-0.01em;color:${brand.charcoal}">${esc(heading)}</h1>` : ""}
${body}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="${cell};padding:28px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="${cell};border-top:1px solid ${brand.border};padding:18px 0 0;font-size:13px;line-height:1.6;color:${brand.muted}">
${footer ? `${esc(footer)}<br />` : ""}Loumilab · Design. Build. Innovate. Secure. · <a href="https://loumilab.com" style="color:${brand.muted};text-decoration:none">loumilab.com</a> · <a href="mailto:hello@loumilab.com" style="color:${brand.blue};text-decoration:none">hello@loumilab.com</a>
</td></tr></table></td></tr></table>
</td></tr></table>
</td></tr></table>
</body></html>`;
}

/** Readable plain-text fallback so filters never see an HTML-only message. */
export function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<div style="display:none[\s\S]*?<\/div>/gi, "")
    .replace(/>\s*\n\s*</g, "><")
    .replace(/\s*\n\s*/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(tr|li)>/gi, "\n")
    .replace(/<\/td>\s*<td[^>]*>/gi, ": ")
    .replace(/<\/(p|div|h1|h2|h3|table)>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, inner: string) => {
      const label = inner.replace(/<[^>]+>/g, "").trim();
      const bare = (v: string) => v.replace(/^(https?:\/\/|mailto:)/i, "").replace(/\/$/, "").toLowerCase();
      return !label || bare(label) === bare(href) ? (label && /^mailto:/i.test(href) ? label : href) : `${label} (${href})`;
    })
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&middot;/g, "·")
    .replace(/&copy;/g, "©")
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

