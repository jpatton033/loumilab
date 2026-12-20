import {
  BUDGETS, CONTACT_METHODS, GOALS, ORG_SIZES, STATUSES, TIMELINES, describeAssessment, fromStored, labelOf,
} from "../../../supabase/functions/_shared/studioAssessment";
import type { Tables } from "@/integrations/supabase/types";

export type AssessmentRow = Tables<"studio_assessments">;

export const dollars = (cents: number | null | undefined) =>
  cents == null ? "" : (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const shortDate = (iso: string | null | undefined) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "";

/** Quotes every cell and defuses values a spreadsheet would run as a formula. */
export const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

const CSV_HEADERS = [
  "Reference", "Submitted", "Status", "Name", "Business", "Email", "Phone", "Website", "Industry", "Organization size",
  "Services", "More detail", "Current environment", "Challenges", "Successful solution", "Requirements or limitations",
  "Ideal start", "Budget range (prospect)", "Preferred contact", "Anything else", "Marketing consent",
  "Referrer", "UTM source", "UTM medium", "UTM campaign", "Service link",
  "Follow-up date", "Estimated value (USD)", "Final value (USD)", "Internal notes", "Archived",
];

export function assessmentsToCsv(rows: AssessmentRow[]): string {
  const lines = rows.map((r) => {
    const a = fromStored(r);
    const sections = describeAssessment(a);
    const section = (title: string) => sections.find((s) => s.title === title)?.lines ?? [];
    const value = (title: string, label: string) => section(title).find((l) => l.label === label)?.value ?? "";
    const at = (r.attribution && typeof r.attribution === "object" ? r.attribution : {}) as Record<string, string>;
    return [
      r.reference, r.created_at, labelOf(STATUSES, r.status), r.name, r.business ?? "", r.email, r.phone ?? "", r.website ?? "",
      value("Business", "Industry"), labelOf(ORG_SIZES, r.org_size),
      r.services.map((g) => labelOf(GOALS, g)).join("; "), a.goals_detail,
      section("Current environment").map((l) => `${l.label} ${l.value}`).join(" | "),
      value("Challenges and objectives", "Challenges"), a.success, a.constraints,
      labelOf(TIMELINES, r.timeline), labelOf(BUDGETS, r.budget_range), labelOf(CONTACT_METHODS, r.contact_method), a.notes,
      r.marketing_consent ? "Yes" : "No",
      at.referrer ?? "", at.utm_source ?? "", at.utm_medium ?? "", at.utm_campaign ?? "", at.service_param ?? "",
      r.follow_up_at ?? "", r.estimated_value_cents == null ? "" : r.estimated_value_cents / 100,
      r.final_value_cents == null ? "" : r.final_value_cents / 100, r.internal_notes ?? "", r.archived_at ? "Yes" : "No",
    ].map(csvCell).join(",");
  });
  return [CSV_HEADERS.map(csvCell).join(","), ...lines].join("\r\n");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** One assessment as a formatted, paginated PDF. Built in the browser; nothing is uploaded. */
export async function downloadAssessmentPdf(row: AssessmentRow, assignedLabel?: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 54, LABEL_W = 150, VALUE_X = M + LABEL_W + 12, VALUE_W = W - VALUE_X - M;
  let y = M;
  const ensure = (need: number) => { if (y + need > H - M) { doc.addPage(); y = M; } };
  // The built-in PDF fonts cover Latin-1 only, so typographic characters are mapped to plain ones.
  const plain = (s: string) => s.replace(/[\u2013\u2014]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2026/g, "...").replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, "?");

  doc.setFillColor(24, 24, 27); doc.rect(0, 0, W, 86, "F");
  doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.text("LOUMILAB", M, 40, { charSpace: 3 });
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text("STUDIO PROJECT ASSESSMENT", M, 58, { charSpace: 1.5 });
  doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(row.reference, W - M, 44, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text(`Submitted ${shortDate(row.created_at)}`, W - M, 60, { align: "right" });
  y = 118;

  const heading = (title: string) => {
    ensure(40); y += 6;
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(110); doc.text(plain(title).toUpperCase(), M, y, { charSpace: 1.2 });
    y += 8; doc.setDrawColor(225); doc.line(M, y, W - M, y); y += 16;
  };
  const line = (label: string, value: string) => {
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    const labelLines = doc.splitTextToSize(plain(label), LABEL_W) as string[];
    const valueLines = doc.splitTextToSize(plain(value), VALUE_W) as string[];
    const rows = Math.max(labelLines.length, valueLines.length);
    for (let i = 0; i < rows; i++) {
      ensure(14);
      if (labelLines[i]) { doc.setTextColor(110); doc.text(labelLines[i], M, y); }
      if (valueLines[i]) { doc.setTextColor(24); doc.text(valueLines[i], VALUE_X, y); }
      y += 14;
    }
    y += 5;
  };

  for (const s of describeAssessment(fromStored(row))) { heading(s.title); s.lines.forEach((l) => line(l.label, l.value)); }

  heading("Internal (not shared with the prospect)");
  line("Status", labelOf(STATUSES, row.status));
  if (assignedLabel) line("Assigned to", assignedLabel);
  if (row.follow_up_at) line("Follow-up date", shortDate(row.follow_up_at));
  if (row.estimated_value_cents != null) line("Estimated project value", dollars(row.estimated_value_cents));
  if (row.final_value_cents != null) line("Final project value", dollars(row.final_value_cents));
  if (row.internal_notes) line("Notes", row.internal_notes);

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(140);
    doc.text(`${row.reference} · Confidential · loumilab.com`.replace(/·/g, "-"), M, H - 28);
    doc.text(`Page ${p} of ${pages}`, W - M, H - 28, { align: "right" });
  }
  downloadBlob(doc.output("blob"), `${row.reference}.pdf`);
}
