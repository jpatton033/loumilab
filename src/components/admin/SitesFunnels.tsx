import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { creationFunnel, paidFunnel, type RawFunnels, type Stage } from "@/lib/experiments/funnel";
import { money, pct } from "@/lib/experiments/report";

/** The day the reordered Sites page, new buttons and plan cards went live. Figures before and after are kept apart. */
export const LANDING_UPDATE = "2026-12-23";
const iso = (d: Date) => d.toISOString().slice(0, 10);
const ALL = "all";

const FunnelTable = ({ title, note, rows }: { title: string; note: string; rows: Stage[] }) => (
  <div>
    <h3 className="font-hero text-lg font-semibold">{title}</h3>
    <p className="mt-1 text-sm text-muted-foreground">{note}</p>
    <Table className="mt-3">
      <TableHeader><TableRow><TableHead>Stage</TableHead><TableHead className="text-right">Count</TableHead><TableHead className="text-right">From previous</TableHead><TableHead className="text-right">Did not continue</TableHead></TableRow></TableHeader>
      <TableBody>
        {rows.map((s) => (
          <TableRow key={s.label}>
            <TableCell>{s.label}{s.verified && <span className="ml-2 text-xs text-muted-foreground">verified record</span>}{s.optional && <span className="ml-2 text-xs text-muted-foreground">optional step</span>}</TableCell>
            <TableCell className="text-right tabular-nums">{s.n.toLocaleString()}</TableCell>
            <TableCell className="text-right tabular-nums">{pct(s.fromPrevious)}</TableCell>
            <TableCell className="text-right tabular-nums">{pct(s.dropped)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);

/** Website-creation and paid-customer funnels for Loumilab Sites, from anonymous page visits and real records. */
export default function SitesFunnels() {
  const [params, setParams] = useSearchParams();
  const today = iso(new Date());
  const from = params.get("ffrom") ?? iso(new Date(Date.now() - 29 * 86400000));
  const to = params.get("fto") ?? today;
  const source = params.get("fsource") ?? ALL;
  const device = params.get("fdevice") ?? ALL;
  const set = (patch: Record<string, string | null>) => setParams((prev) => {
    const n = new URLSearchParams(prev);
    Object.entries(patch).forEach(([k, v]) => (v == null || v === ALL ? n.delete(k) : n.set(k, v)));
    return n;
  }, { replace: true });

  const q = useQuery({
    queryKey: ["sites-funnels", from, to, source, device],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_sites_funnels", {
        _from: new Date(`${from}T00:00:00`).toISOString(), _to: new Date(new Date(`${to}T00:00:00`).getTime() + 86400000).toISOString(),
        _source: source === ALL ? undefined : source, _device: device === ALL ? undefined : device,
      });
      if (error) throw error;
      return data as unknown as RawFunnels;
    },
  });
  const creation = useMemo(() => (q.data ? creationFunnel(q.data) : []), [q.data]);
  const paid = useMemo(() => (q.data ? paidFunnel(q.data) : []), [q.data]);
  const dayBefore = iso(new Date(new Date(`${LANDING_UPDATE}T00:00:00Z`).getTime() - 86400000));
  const filtered = source !== ALL || device !== ALL;

  return (
    <section aria-labelledby="funnels-title" className="rounded-3xl border border-border p-6" data-testid="sites-funnels">
      <h2 id="funnels-title" className="font-hero text-2xl font-semibold">Conversion funnels.</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        All Sites visitors, on any device, whether or not a test is running. Page visits are anonymous counts; accounts, websites, trials and payments are real records.
        The Sites page was updated on {new Date(`${LANDING_UPDATE}T12:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}, so compare the periods before and after rather than mixing them.
      </p>
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <div><Label htmlFor="ffrom">From</Label><Input id="ffrom" type="date" value={from} max={to} onChange={(e) => set({ ffrom: e.target.value || null })} className="w-40" /></div>
        <div><Label htmlFor="fto">To</Label><Input id="fto" type="date" value={to} min={from} max={today} onChange={(e) => set({ fto: e.target.value || null })} className="w-40" /></div>
        <div><Label>Source</Label>
          <Select value={source} onValueChange={(v) => set({ fsource: v })}><SelectTrigger className="w-40" aria-label="Source"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={ALL}>All sources</SelectItem>{(q.data?.sources ?? []).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
        <div><Label>Device</Label>
          <Select value={device} onValueChange={(v) => set({ fdevice: v })}><SelectTrigger className="w-36" aria-label="Device"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={ALL}>All devices</SelectItem><SelectItem value="mobile">Phones</SelectItem><SelectItem value="desktop">Desktop</SelectItem></SelectContent></Select></div>
        <Button variant="outline" size="sm" onClick={() => set({ ffrom: iso(new Date(new Date(`${dayBefore}T00:00:00Z`).getTime() - 29 * 86400000)), fto: dayBefore })}>30 days before update</Button>
        <Button variant="outline" size="sm" onClick={() => set({ ffrom: LANDING_UPDATE, fto: today })}>Since update</Button>
      </div>
      {q.isLoading && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}
      {q.error && <p className="mt-6 text-sm text-destructive">{(q.error as Error).message}</p>}
      {q.data && (
        <>
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <FunnelTable title="Website creation." rows={creation}
              note={filtered ? "Visit stages follow your source and device filters. Verified records can't be tied to a source, so they show everyone in these dates." : "Visits that included the Sites page, then real accounts and websites made in these dates."} />
            <FunnelTable title="Paid customers." rows={paid}
              note="Trials and checkout can be started from the dashboard without visiting pricing, so those steps show counts without a rate." />
          </div>
          <dl className="mt-8 grid gap-x-8 gap-y-4 border-t border-border pt-6 text-sm sm:grid-cols-3 lg:grid-cols-6">
            {([["Free accounts today", q.data.now.free_accounts], ["Websites today", q.data.now.websites], ["Published today", q.data.now.published],
              ["Active trials today", q.data.now.active_trials], ["Paying customers today", q.data.now.paying], ["Subscription revenue in dates", money(q.data.records.revenue_cents)]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="mt-1 font-hero text-2xl font-semibold tabular-nums">{typeof v === "number" ? v.toLocaleString() : v}</dd></div>
            ))}
          </dl>
          <p className="mt-6 text-xs text-muted-foreground">
            A visitor who does not continue is only counted, never explained: these figures can't tell a technical problem from someone simply leaving. Button clicks by position are sent to Google Tag Manager for visitors who allow measurement.
            Paying customers have at least one real payment; a trial is never counted as paying.
          </p>
        </>
      )}
    </section>
  );
}
