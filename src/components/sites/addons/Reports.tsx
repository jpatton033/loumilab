import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { periodChange, salesByProduct, trend } from "@/lib/sites/addonReports";
import { Card, downloadCsv, money } from "./shared";

const since = () => new Date(Date.now() - 365 * 864e5).toISOString();

export function AdvancedCommerce({ merchantId }: { merchantId: string }) {
  const q = useQuery({ queryKey: ["adv-commerce", merchantId], queryFn: async () => {
    const { data: orders, error } = await supabase.from("orders").select("id").eq("merchant_id", merchantId).not("paid_at", "is", null).gte("paid_at", since()).limit(5000);
    if (error) throw error;
    const ids = (orders ?? []).map((o) => o.id); if (!ids.length) return [];
    const { data: items, error: e2 } = await supabase.from("order_items").select("name,quantity,line_total_cents").in("order_id", ids.slice(0, 1000));
    if (e2) throw e2; return salesByProduct(items ?? []);
  } });
  const rows = q.data ?? [];
  return (
    <Card title="Sales by product · last 12 months" aside={<Button size="sm" variant="outline" disabled={!rows.length} onClick={() => downloadCsv("sales-by-product.csv", [["product", "units", "revenue"], ...rows.map((r) => [r.name, r.units, (r.revenue / 100).toFixed(2)])])}>Export CSV</Button>}>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : q.error ? <p className="text-sm text-destructive">Couldn't load sales.</p> : !rows.length ? <p className="text-sm text-muted-foreground">No paid orders yet.</p> : (
        <table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-2 font-normal">Product</th><th className="font-normal">Units</th><th className="text-right font-normal">Revenue</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.name} className="border-t border-border"><td className="py-2">{r.name}{i < 3 && <span className="ml-2 text-xs text-muted-foreground">Top seller</span>}</td><td>{r.units}</td><td className="text-right">{money(r.revenue)}</td></tr>)}</tbody></table>
      )}
    </Card>
  );
}

export function AdvancedAnalytics({ merchantId }: { merchantId: string }) {
  const [by, setBy] = useState<"week" | "month">("month");
  const q = useQuery({ queryKey: ["adv-analytics", merchantId], queryFn: async () => {
    const { data, error } = await supabase.from("orders").select("total_cents,paid_at,created_at").eq("merchant_id", merchantId).not("paid_at", "is", null).gte("paid_at", since()).limit(5000);
    if (error) throw error; return data ?? [];
  } });
  const orders = q.data ?? []; const rows = trend(orders, by);
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  const cmp = [7, 30, 90].map((d) => ({ d, ...periodChange(orders, d) }));
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">{cmp.map((c) => (
        <div key={c.d} className="rounded-3xl border border-border bg-card p-5"><p className="text-xs text-muted-foreground">Last {c.d} days</p><p className="mt-1 text-xl font-semibold">{money(c.current)}</p><p className="text-xs text-muted-foreground">{c.pct == null ? "No earlier sales to compare" : `${c.pct >= 0 ? "+" : ""}${c.pct}% vs previous ${c.d} days`}</p></div>))}</div>
      <Card title="Revenue trend" aside={<div className="flex gap-2"><Button size="sm" variant={by === "week" ? "default" : "outline"} onClick={() => setBy("week")}>Weekly</Button><Button size="sm" variant={by === "month" ? "default" : "outline"} onClick={() => setBy("month")}>Monthly</Button><Button size="sm" variant="outline" disabled={!rows.length} onClick={() => downloadCsv(`revenue-${by}.csv`, [["period", "orders", "revenue"], ...rows.map((r) => [r.period, r.orders, (r.revenue / 100).toFixed(2)])])}>Export CSV</Button></div>}>
        {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : q.error ? <p className="text-sm text-destructive">Couldn't load sales.</p> : !rows.length ? <p className="text-sm text-muted-foreground">No paid orders yet.</p> : (
          <ul className="space-y-2 text-sm">{rows.map((r) => (
            <li key={r.period} className="grid grid-cols-[6rem_1fr_6rem] items-center gap-3"><span className="text-muted-foreground">{r.period}</span><span className="h-2 rounded-full bg-foreground/80" style={{ width: `${(r.revenue / max) * 100}%` }} /><span className="text-right">{money(r.revenue)}</span></li>))}</ul>
        )}
      </Card>
    </div>
  );
}
