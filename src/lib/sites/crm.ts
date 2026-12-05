/** Pure Customer Management helpers. Mirrors crm_norm_email / crm_norm_phone in the database. */
export const normEmail = (e?: string | null) => {
  const v = (e ?? "").trim().toLowerCase();
  return v || null;
};
export const normPhone = (p?: string | null) => {
  const d = (p ?? "").replace(/\D/g, "");
  return d.length >= 7 ? d.slice(-10) : null;
};

/** Minimal RFC4180 CSV parser (quotes, escaped quotes, CRLF). */
export const parseCsv = (text: string): string[][] => {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
};

export type CrmField = "name" | "email" | "phone" | "address" | "tags" | "skip";
const GUESS: [CrmField, RegExp][] = [
  ["email", /e-?mail/i], ["phone", /phone|mobile|cell|tel/i], ["address", /address|street/i],
  ["tags", /tag|label|group/i], ["name", /name|customer|client/i],
];
export const guessMapping = (headers: string[]): CrmField[] =>
  headers.map((h) => GUESS.find(([, re]) => re.test(h))?.[0] ?? "skip");

export interface ImportRow { name: string; email?: string; phone?: string; address?: string; tags?: string[] }

export const mapRows = (rows: string[][], mapping: CrmField[]): { rows: ImportRow[]; skipped: number } => {
  const out: ImportRow[] = []; let skipped = 0;
  for (const r of rows) {
    const o: ImportRow = { name: "" };
    mapping.forEach((f, i) => {
      const v = (r[i] ?? "").trim(); if (!v || f === "skip") return;
      if (f === "tags") o.tags = v.split(/[;|,]/).map((t) => t.trim()).filter(Boolean);
      else if (f === "name") o.name = o.name ? `${o.name} ${v}` : v;
      else o[f] = v;
    });
    if (!o.name) { skipped++; continue; }
    out.push(o);
  }
  return { rows: out, skipped };
};

/** Rows within the file that share an email or phone with an earlier row. */
export const duplicateRowsInFile = (rows: ImportRow[]): number[] => {
  const seen = new Set<string>(); const dups: number[] = [];
  rows.forEach((r, i) => {
    const keys = [normEmail(r.email) && `e:${normEmail(r.email)}`, normPhone(r.phone) && `p:${normPhone(r.phone)}`].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) dups.push(i);
    keys.forEach((k) => seen.add(k));
  });
  return dups;
};

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // block spreadsheet formula injection
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export const toCsv = (headers: string[], rows: unknown[][]) =>
  [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
