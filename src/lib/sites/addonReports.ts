/** Pure report helpers for Advanced Commerce and Advanced Analytics. */
export type OrderRow = { total_cents: number; paid_at: string | null; created_at: string };
export type ItemRow = { name: string; quantity: number; line_total_cents: number };

export function salesByProduct(items: ItemRow[]) {
  const m = new Map<string, { name: string; units: number; revenue: number }>();
  for (const i of items) { const r = m.get(i.name) ?? { name: i.name, units: 0, revenue: 0 }; r.units += i.quantity; r.revenue += i.line_total_cents; m.set(i.name, r); }
  return [...m.values()].sort((a, b) => b.revenue - a.revenue);
}

/** Paid orders bucketed by ISO week start (Monday, UTC) or month. */
export function trend(orders: OrderRow[], by: "week" | "month") {
  const m = new Map<string, { period: string; orders: number; revenue: number }>();
  for (const o of orders) {
    if (!o.paid_at) continue;
    const d = new Date(o.paid_at);
    let key: string;
    if (by === "month") key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    else { const day = (d.getUTCDay() + 6) % 7; const s = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)); key = s.toISOString().slice(0, 10); }
    const r = m.get(key) ?? { period: key, orders: 0, revenue: 0 }; r.orders++; r.revenue += o.total_cents; m.set(key, r);
  }
  return [...m.values()].sort((a, b) => a.period.localeCompare(b.period));
}

/** Change from the previous equal-length window ending at `now`. null when there's no prior revenue. */
export function periodChange(orders: OrderRow[], days: number, now = new Date()) {
  const end = now.getTime(), span = days * 864e5;
  const sum = (from: number, to: number) => orders.filter((o) => o.paid_at && +new Date(o.paid_at) >= from && +new Date(o.paid_at) < to).reduce((s, o) => s + o.total_cents, 0);
  const cur = sum(end - span, end), prev = sum(end - 2 * span, end - span);
  return { current: cur, previous: prev, pct: prev === 0 ? null : Math.round(((cur - prev) / prev) * 100) };
}
