import DOMPurify from "dompurify";

/** Tags/attributes the article editor understands; everything else is stripped. */
const ALLOWED_TAGS = ["p","br","h1","h2","h3","h4","h5","h6","strong","b","em","i","u","s","strike","del","sup","sub","code","pre","a","ul","ol","li","blockquote","hr","table","thead","tbody","tfoot","tr","th","td","caption","figure","figcaption","img","span","div"];
const ALLOWED_ATTR = ["href","src","alt","colspan","rowspan","style"];
const DROPPED = "script,style,iframe,object,embed,svg,canvas,video,audio,form,input,button,select,textarea,math";

export interface SanitizeResult { html: string; dropped: number }

/** Clean pasted HTML from Word, Google Docs, AI chats and websites into editor-safe markup. */
export const sanitizePastedHtml = (html: string): SanitizeResult => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const dropped = doc.querySelectorAll("iframe,object,embed,svg,canvas,video,audio").length;
  doc.querySelectorAll(`${DROPPED},meta,link,title,xml,o\\:p`).forEach((n) => n.remove());
  // Google Docs wrapper
  doc.querySelectorAll('b[id^="docs-internal-guid"]').forEach((b) => b.replaceWith(...Array.from(b.childNodes)));
  const rename = (sel: string, tag: string) => doc.querySelectorAll(sel).forEach((h) => {
    const el = doc.createElement(tag); el.innerHTML = h.innerHTML; h.replaceWith(el);
  });
  rename("h1", "h2"); rename("h5,h6", "h4");
  // Inline styles → semantic marks, then drop the style.
  doc.querySelectorAll("span,font").forEach((s) => {
    const st = (s.getAttribute("style") || "").toLowerCase();
    let inner: Node[] = Array.from(s.childNodes);
    const wrap = (tag: string) => { const el = doc.createElement(tag); inner.forEach((n) => el.appendChild(n)); inner = [el]; };
    if (/font-weight:\s*(bold|[6-9]00)/.test(st)) wrap("strong");
    if (/font-style:\s*italic/.test(st)) wrap("em");
    if (/text-decoration[^;]*underline/.test(st)) wrap("u");
    s.replaceWith(...inner);
  });
  doc.body.querySelectorAll("*").forEach((el) => {
    const st = (el.getAttribute("style") || "").toLowerCase();
    const align = st.match(/text-align:\s*(center|right|justify)/)?.[1];
    if (st) el.removeAttribute("style");
    if (align && /^(P|H[2-4]|TD|TH)$/.test(el.tagName)) el.setAttribute("style", `text-align: ${align}`);
  });
  const clean = DOMPurify.sanitize(doc.body.innerHTML, {
    ALLOWED_TAGS, ALLOWED_ATTR: [...ALLOWED_ATTR, "colSpan", "rowSpan"], ADD_URI_SAFE_ATTR: ["colspan", "rowspan", "style"],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|data:image\/(?:png|jpe?g|webp|gif);|blob:|\/|#)/i,
  });
  return { html: clean, dropped };
};
