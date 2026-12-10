import type { ReactNode } from "react";
export const Card = ({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) => (
  <section className="rounded-3xl border border-border bg-card p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-hero text-lg font-semibold">{title}</h2>{aside}</div>
    <div className="mt-4">{children}</div>
  </section>
);
export const money = (c: number) => `$${(c / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const csvCell = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const downloadCsv = (name: string, rows: unknown[][]) => {
  const blob = new Blob([rows.map((r) => r.map(csvCell).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
