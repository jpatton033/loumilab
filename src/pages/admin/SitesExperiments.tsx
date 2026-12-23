import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AdminShell from "@/components/admin/AdminShell";
import SitesFunnels from "@/components/admin/SitesFunnels";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { HERO_EXPERIMENT_KEY } from "@/lib/experiments/sitesHero";
import { daysToTarget, experimentStatus, sampleSizePerVariant, twoProportionTest } from "@/lib/experiments/stats";
import { money, pct, rate, relativeDiff, variantTotals, type RawReport, type VariantTotals } from "@/lib/experiments/report";

type Experiment = {
  id: string; key: string; run: number; name: string; status: "draft" | "running" | "paused" | "completed";
  allocation_b: number; default_variant: "a" | "b"; applied_variant: "a" | "b" | null;
  baseline_rate: number | null; mde_relative: number; target_per_variant: number | null; min_days: number;
  started_at: string | null; ended_at: string | null; created_at: string;
};
type Baseline = { phone_visits_30d: number; phone_visits_14d: number; visits_30d: number; sites_created_30d: number };
type Action = { id: string; action: string; detail: Record<string, unknown>; created_at: string };

const NAME = { a: "A · Cinematic video", b: "B · Still image" } as const;
const ACTION_LABEL: Record<string, string> = {
  configure: "Plan saved", start: "Started", pause: "Paused", resume: "Resumed", end: "Ended",
  set_default: "Default changed", apply: "Version applied permanently", rollback: "Returned to cinematic hero", new_run: "New test created",
};
const STATUS_TONE: Record<string, string> = {
  "Statistically significant": "bg-foreground text-background", "Directional improvement": "bg-secondary text-secondary-foreground",
};
const FILTERS = ["from", "to", "country", "browser", "source", "campaign", "visitor"] as const;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—");

const COUNT_ROWS: { label: string; key: keyof VariantTotals; of?: "assigned" | "measured"; verified?: boolean; primary?: boolean }[] = [
  { label: "Assigned visitors", key: "assigned" },
  { label: "Measured visitors (hero seen)", key: "measured", of: "assigned" },
  { label: "Actual video plays", key: "videoPlays", of: "measured" },
  { label: "Static fallbacks", key: "fallbacks", of: "measured" },
  { label: "Video failures", key: "videoFailed", of: "measured" },
  { label: "Hero button clicks", key: "ctaClicks", of: "assigned" },
  { label: "Designs viewed", key: "designsViewed", of: "assigned" },
  { label: "Builder starts", key: "builderStarts", of: "assigned" },
  { label: "Sign-up opened", key: "signupStarted", of: "assigned" },
  { label: "Account registrations", key: "registered", of: "assigned", verified: true },
  { label: "Websites created", key: "sitesCreated", of: "assigned", verified: true, primary: true },
  { label: "Websites published", key: "sitesPublished", of: "assigned", verified: true },
  { label: "Pricing visits", key: "pricingViewed", of: "assigned" },
  { label: "Plan selected", key: "planSelected", of: "assigned" },
  { label: "Trials started (not paying)", key: "trials", of: "assigned", verified: true },
  { label: "Checkouts started", key: "checkoutsStarted", of: "assigned" },
  { label: "Checkouts completed", key: "checkoutsCompleted", of: "assigned", verified: true },
  { label: "Active paid subscriptions", key: "subscriptionsActive", of: "assigned", verified: true },
  { label: "Paying customers (payment received)", key: "paying", of: "assigned", verified: true },
  { label: "Left without any action", key: "leftWithoutAction", of: "measured" },
  { label: "Visits with a page error", key: "jsErrors", of: "measured" },
];
const PERF_ROWS: { event: string; label: string; unit: string; target?: string; digits?: number }[] = [
  { event: "perf_lcp", label: "Largest Contentful Paint", unit: "ms", target: "≤ 2,500 ms" },
  { event: "perf_inp", label: "Interaction to Next Paint", unit: "ms", target: "≤ 200 ms" },
  { event: "perf_cls", label: "Cumulative Layout Shift", unit: "", target: "≤ 0.1", digits: 3 },
  { event: "perf_cta_ready", label: "Time until the button works", unit: "ms" },
  { event: "perf_video_start", label: "Video start time", unit: "ms" },
  { event: "perf_video_bytes", label: "First clip download size", unit: "KB" },
];
const FUNNEL: { label: string; key: keyof VariantTotals }[] = [
  { label: "Assigned", key: "assigned" }, { label: "Hero seen", key: "measured" }, { label: "Button click", key: "ctaClicks" },
  { label: "Builder started", key: "builderStarts" }, { label: "Registered", key: "registered" }, { label: "Website created", key: "sitesCreated" },
  { label: "Published", key: "sitesPublished" }, { label: "Paying", key: "paying" },
];

export default function SitesExperiments() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const f = Object.fromEntries(FILTERS.map((k) => [k, params.get(k) ?? ""])) as Record<(typeof FILTERS)[number], string>;
  const setFilter = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); if (v && v !== "all") n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const [confirm, setConfirm] = useState<{ action: string; payload?: Record<string, unknown>; title: string; body: string } | null>(null);
  const [plan, setPlan] = useState<{ baseline: string; lift: string; split: string; minDays: string } | null>(null);

  const runs = useQuery({
    queryKey: ["sites-experiments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("sites_experiments").select("*").eq("key", HERO_EXPERIMENT_KEY).order("run", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Experiment[];
    },
  });
  const selectedId = params.get("run") ?? runs.data?.[0]?.id ?? null;
  const exp = runs.data?.find((r) => r.id === selectedId) ?? null;
  const isLatest = !!exp && runs.data?.[0]?.id === exp.id; // only the newest run decides what visitors see

  const report = useQuery({
    queryKey: ["sites-experiment-report", selectedId, f],
    enabled: !!selectedId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_sites_experiment_report", {
        _experiment: selectedId!, _from: f.from ? new Date(`${f.from}T00:00:00`).toISOString() : undefined,
        _to: f.to ? new Date(new Date(`${f.to}T00:00:00`).getTime() + 86400000).toISOString() : undefined,
        _country: f.country || undefined, _browser: f.browser || undefined, _source: f.source || undefined, _campaign: f.campaign || undefined,
        _is_returning: f.visitor === "returning" ? true : f.visitor === "new" ? false : undefined,
      });
      if (error) throw error;
      return data as unknown as RawReport;
    },
  });
  const baseline = useQuery({
    queryKey: ["sites-experiment-baseline"],
    queryFn: async () => { const { data, error } = await supabase.rpc("admin_sites_experiment_baseline"); if (error) throw error; return data as unknown as Baseline; },
  });
  const actions = useQuery({
    queryKey: ["sites-experiment-actions", selectedId], enabled: !!selectedId,
    queryFn: async () => {
      const { data, error } = await supabase.from("sites_experiment_actions").select("id, action, detail, created_at").eq("experiment_id", selectedId!).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as Action[];
    },
  });

  const act = useMutation({
    mutationFn: async ({ action, payload }: { action: string; payload?: Record<string, unknown> }) => {
      const { data, error } = await supabase.rpc("admin_sites_experiment_action", { _id: exp!.id, _action: action, _payload: (payload ?? {}) as never });
      if (error) throw error;
      return { action, id: data as string };
    },
    onSuccess: ({ action, id }) => {
      toast.success(ACTION_LABEL[action] ?? "Saved");
      if (action === "new_run") setFilter("run", id);
      ["sites-experiments", "sites-experiment-report", "sites-experiment-actions"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const totals = useMemo(() => (report.data ? { a: variantTotals(report.data, "a"), b: variantTotals(report.data, "b") } : null), [report.data]);
  const filtered = FILTERS.some((k) => f[k]);
  const days = exp?.started_at ? Math.floor(((exp.ended_at ? new Date(exp.ended_at).getTime() : Date.now()) - new Date(exp.started_at).getTime()) / 86400000) : 0;
  const status = exp && totals ? experimentStatus({ status: exp.status, days, minDays: exp.min_days, nA: totals.a.assigned, nB: totals.b.assigned, target: exp.target_per_variant, xA: totals.a.sitesCreated, xB: totals.b.sitesCreated }) : null;
  const primary = totals ? twoProportionTest(totals.a.sitesCreated, totals.a.assigned, totals.b.sitesCreated, totals.b.assigned) : null;

  // Plan (before launch): live baseline unless one was already saved.
  const liveBaseline = baseline.data && baseline.data.visits_30d > 0 ? baseline.data.sites_created_30d / baseline.data.visits_30d : null;
  const p = plan ?? {
    baseline: (((exp?.baseline_rate ?? liveBaseline ?? 0) as number) * 100).toFixed(2),
    lift: String(Math.round((exp?.mde_relative ?? 1) * 100)), split: String(exp?.allocation_b ?? 50), minDays: String(exp?.min_days ?? 30),
  };
  const planTarget = sampleSizePerVariant(Number(p.baseline) / 100, Number(p.lift) / 100);
  const perDay = baseline.data ? baseline.data.phone_visits_14d / 14 : 0;
  const eta = (exp?.target_per_variant ?? planTarget) != null ? daysToTarget((exp?.status === "draft" ? planTarget : exp?.target_per_variant) ?? 0, perDay) : null;
  const perf = (v: "a" | "b", event: string) => report.data?.perf.find((x) => x.variant === v && x.event === event);
  const fmtPerf = (x: ReturnType<typeof perf>, row: (typeof PERF_ROWS)[number]) => {
    if (!x) return "—";
    const k = row.unit === "KB" ? 1 / 1024 : 1;
    const d = row.digits ?? 0;
    return `${(x.avg * k).toFixed(d)} avg · ${(x.p75 * k).toFixed(d)} p75${row.unit ? ` ${row.unit}` : ""} (${x.n})`;
  };
  const ask = (action: string, title: string, body: string, payload?: Record<string, unknown>) => setConfirm({ action, title, body, payload });

  return (
    <AdminShell title="Sites · Experiments" description="Phone hero test on /sites: the cinematic video against the same hero as a still. Desktop is not part of the test. Nothing is applied without your approval. Conversion funnels for all Sites visitors are below.">
      <SEOHead title="Sites experiments — Admin" description="Admin" path="/admin/sites-experiments" noindex />
      {runs.isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {runs.error && <p className="text-sm text-destructive">{(runs.error as Error).message}</p>}
      {exp && (
        <div className="space-y-10">
          <section className="rounded-3xl border border-border p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Run {exp.run} · {day(exp.started_at)}{exp.ended_at ? ` – ${day(exp.ended_at)}` : ""}</p>
                <h2 className="mt-1 font-hero text-2xl font-semibold">{exp.name}</h2>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge data-testid="experiment-status" className={STATUS_TONE[status?.label ?? ""] ?? "bg-muted text-foreground hover:bg-muted"}>{status?.label ?? "…"}</Badge>
                  <span className="text-sm text-muted-foreground">{status?.note}</span>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Now showing on phones: <strong className="text-foreground">{exp.applied_variant ? `${NAME[exp.applied_variant]} to everyone (applied)` : exp.status === "running" ? `${100 - exp.allocation_b}% A / ${exp.allocation_b}% B` : `${NAME[exp.default_variant]} to everyone (default)`}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {exp.status === "draft" && <Button onClick={() => ask("start", "Start the test?", "Eligible phone visitors to /sites will be split between the two versions from now on. The plan below is locked once the test starts.")} disabled={!exp.target_per_variant}>Start test</Button>}
                {exp.status === "running" && <Button variant="outline" onClick={() => act.mutate({ action: "pause" })}>Pause</Button>}
                {exp.status === "paused" && <Button onClick={() => act.mutate({ action: "resume" })}>Resume</Button>}
                {(exp.status === "running" || exp.status === "paused") && <Button variant="outline" onClick={() => ask("end", "End the test?", "No more visitors will be enrolled and the results are kept. This cannot be restarted; a new test can be created afterwards.")}>End test</Button>}
                {exp.status === "completed" && !runs.data?.some((r) => r.status !== "completed") && <Button variant="outline" onClick={() => act.mutate({ action: "new_run" })}>Create a new test</Button>}
                {isLatest && <Button variant="outline" onClick={() => ask("rollback", "Return to the cinematic hero?", "Every phone visitor gets the cinematic video hero again. A running test is paused; its results are kept.")}>Return to cinematic hero</Button>}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-5 text-sm">
              <span className="text-muted-foreground">Preview (signed-in staff only, never counted; use a phone-width window):</span>
              <a className="underline" href="/sites?hero=a" target="_blank" rel="noreferrer">Version A</a>
              <a className="underline" href="/sites?hero=b" target="_blank" rel="noreferrer">Version B</a>
              {isLatest && <span className="ml-auto flex flex-wrap gap-2">
                {(["a", "b"] as const).map((v) => (
                  <Button key={v} size="sm" variant="outline" disabled={exp.default_variant === v} onClick={() => act.mutate({ action: "set_default", payload: { variant: v } })}>Default: {v.toUpperCase()}</Button>
                ))}
                {(["a", "b"] as const).map((v) => (
                  <Button key={v} size="sm" variant="outline" onClick={() => ask("apply", `Apply version ${v.toUpperCase()} permanently?`, `Every phone visitor will get "${NAME[v]}" and the test ends. ${status?.significant ? "" : "The results are not statistically significant, so this would be a judgement call, not a proven winner. "}You can return to the cinematic hero at any time.`, { variant: v })}>Apply {v.toUpperCase()}</Button>
                ))}
              </span>}
            </div>
          </section>

          <section>
            <h3 className="font-hero text-lg font-semibold">Plan and sample size.</h3>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Primary measure: websites created per assigned visitor. 95% confidence, 80% power. Significance is judged once, when both versions reach the planned sample and the minimum run time has passed.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {([["baseline", "Baseline rate (%)"], ["lift", "Smallest lift to detect (%)"], ["split", "Share sent to B (%)"], ["minDays", "Minimum days"]] as const).map(([k, label]) => (
                <div key={k}><Label htmlFor={`plan-${k}`}>{label}</Label>
                  <Input id={`plan-${k}`} type="number" value={p[k]} disabled={exp.status !== "draft"} onChange={(e) => setPlan({ ...p, [k]: e.target.value })} className="mt-1" /></div>
              ))}
            </div>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><dt className="text-muted-foreground">Needed per version</dt><dd className="font-semibold" data-testid="plan-target">{((exp.status === "draft" ? planTarget : exp.target_per_variant) ?? 0).toLocaleString() || "—"}</dd></div>
              <div><dt className="text-muted-foreground">Recent phone visits to /sites</dt><dd className="font-semibold">{perDay ? `${perDay.toFixed(0)} a day (last 14 days)` : "—"}</dd></div>
              <div><dt className="text-muted-foreground">Estimated time to reach it</dt><dd className="font-semibold">{eta ? `about ${eta} days` : "—"}</dd></div>
              <div><dt className="text-muted-foreground">Live baseline (30 days)</dt><dd className="font-semibold">{baseline.data ? `${baseline.data.sites_created_30d} sites / ${baseline.data.visits_30d} visits` : "—"}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">The estimate assumes every phone visitor is enrolled. Visitors in the UK, EU and Switzerland who have not accepted cookies are not enrolled, so the real time is longer.</p>
            {exp.status === "draft" && (
              <Button className="mt-4" variant="outline" disabled={!planTarget || act.isPending}
                onClick={() => act.mutate({ action: "configure", payload: { baseline_rate: Number(p.baseline) / 100, mde_relative: Number(p.lift) / 100, allocation_b: Number(p.split), min_days: Number(p.minDays), target_per_variant: planTarget } })}>Save plan</Button>
            )}
          </section>

          <section>
            <h3 className="font-hero text-lg font-semibold">Results.</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              <div><Label htmlFor="f-from">From</Label><Input id="f-from" type="date" value={f.from} onChange={(e) => setFilter("from", e.target.value)} className="mt-1" /></div>
              <div><Label htmlFor="f-to">To</Label><Input id="f-to" type="date" value={f.to} onChange={(e) => setFilter("to", e.target.value)} className="mt-1" /></div>
              {([["country", "Country", report.data?.options.countries], ["browser", "Browser", report.data?.options.browsers], ["source", "Traffic source", report.data?.options.sources], ["campaign", "Campaign", report.data?.options.campaigns], ["visitor", "Visitors", ["new", "returning"]]] as const).map(([k, label, opts]) => (
                <div key={k}><Label>{label}</Label>
                  <Select value={f[k] || "all"} onValueChange={(v) => setFilter(k, v)}>
                    <SelectTrigger className="mt-1" aria-label={label}><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="all">All</SelectItem>{(opts ?? []).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select></div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Device: phones only (desktop is outside this test). {filtered && "Filters are for exploring; the status above is always judged on all visitors."}</p>
            {report.error && <p className="mt-4 text-sm text-destructive">{(report.error as Error).message}</p>}
            {totals && (
              <>
                <Table className="mt-6">
                  <TableHeader><TableRow><TableHead>Measure</TableHead><TableHead>{NAME.a}</TableHead><TableHead>{NAME.b}</TableHead><TableHead>B vs A</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {COUNT_ROWS.map((r) => {
                      const ra = r.of ? rate(totals.a[r.key], totals.a[r.of]) : null, rb = r.of ? rate(totals.b[r.key], totals.b[r.of]) : null;
                      return (
                        <TableRow key={r.key} className={r.primary ? "bg-muted/50 font-semibold" : undefined}>
                          <TableCell>{r.label}{r.primary && " · primary"}{r.verified && <span className="ml-2 text-xs font-normal text-muted-foreground">from records</span>}</TableCell>
                          <TableCell>{totals.a[r.key].toLocaleString()}{r.of && <span className="ml-2 text-muted-foreground">{pct(ra, 2)}</span>}</TableCell>
                          <TableCell>{totals.b[r.key].toLocaleString()}{r.of && <span className="ml-2 text-muted-foreground">{pct(rb, 2)}</span>}</TableCell>
                          <TableCell>{r.of ? pct(relativeDiff(ra, rb)) : "—"}</TableCell>
                        </TableRow>
                      );
                    })}
                    <TableRow><TableCell>Revenue received<span className="ml-2 text-xs text-muted-foreground">from records</span></TableCell><TableCell>{money(totals.a.revenueCents)}</TableCell><TableCell>{money(totals.b.revenueCents)}</TableCell><TableCell>{pct(relativeDiff(totals.a.revenueCents, totals.b.revenueCents))}</TableCell></TableRow>
                    <TableRow><TableCell>Revenue per assigned visitor</TableCell><TableCell>{totals.a.assigned ? money(totals.a.revenueCents / totals.a.assigned) : "—"}</TableCell><TableCell>{totals.b.assigned ? money(totals.b.revenueCents / totals.b.assigned) : "—"}</TableCell><TableCell>{pct(relativeDiff(rate(totals.a.revenueCents, totals.a.assigned), rate(totals.b.revenueCents, totals.b.assigned)))}</TableCell></TableRow>
                  </TableBody>
                </Table>
                <p className="mt-2 text-xs text-muted-foreground">
                  {status?.planReached && primary?.p != null ? `Websites created: p = ${primary.p.toFixed(3)} (two-sided test on all visitors).` : "No significance figure is shown until the planned sample and minimum run time are reached."}{" "}
                  A visitor assigned to A who got the still as a fallback stays counted under A. Payments appear once the payment provider reports a paid invoice.
                </p>
                {report.data!.fallbacks.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Fallback reasons: {report.data!.fallbacks.map((x) => `${x.variant.toUpperCase()} ${x.reason.replace(/_/g, " ")} ${x.n}`).join(" · ")}</p>}

                <h4 className="mt-10 font-hero text-base font-semibold">Funnel.</h4>
                <div className="mt-4 grid gap-8 lg:grid-cols-2">
                  {(["a", "b"] as const).map((v) => (
                    <div key={v}><p className="text-sm font-semibold">{NAME[v]}</p>
                      <ul className="mt-3 space-y-2">{FUNNEL.map((s) => {
                        const share = rate(totals[v][s.key], totals[v].assigned) ?? 0;
                        return (<li key={s.key} className="text-xs"><div className="flex justify-between"><span>{s.label}</span><span className="text-muted-foreground">{totals[v][s.key].toLocaleString()} · {pct(share)}</span></div>
                          <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-foreground" style={{ width: `${Math.min(100, share * 100)}%` }} /></div></li>);
                      })}</ul></div>
                  ))}
                </div>

                <h4 className="mt-10 font-hero text-base font-semibold">Speed, from real visits.</h4>
                <Table className="mt-4">
                  <TableHeader><TableRow><TableHead>Measure</TableHead><TableHead>{NAME.a}</TableHead><TableHead>{NAME.b}</TableHead><TableHead>Target (75th percentile)</TableHead></TableRow></TableHeader>
                  <TableBody>{PERF_ROWS.map((r) => (
                    <TableRow key={r.event}><TableCell>{r.label}</TableCell><TableCell>{fmtPerf(perf("a", r.event), r)}</TableCell><TableCell>{fmtPerf(perf("b", r.event), r)}</TableCell><TableCell>{r.target ?? "—"}</TableCell></TableRow>
                  ))}</TableBody>
                </Table>
                <p className="mt-2 text-xs text-muted-foreground">A faster version is not a winner by itself: the decision rests on websites created and paying customers.</p>
              </>
            )}
          </section>

          <section className="grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className="font-hero text-lg font-semibold">Past and current tests.</h3>
              <ul className="mt-3 divide-y divide-border text-sm">{runs.data!.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <span>Run {r.run} · {r.status === "draft" ? "not started" : r.status}{r.applied_variant ? ` · applied ${r.applied_variant.toUpperCase()}` : ""} · {day(r.started_at)}{r.ended_at ? ` – ${day(r.ended_at)}` : ""}</span>
                  <Button size="sm" variant="ghost" disabled={r.id === exp.id} onClick={() => setFilter("run", r.id)}>{r.id === exp.id ? "Showing" : "View"}</Button>
                </li>))}</ul>
            </div>
            <div>
              <h3 className="font-hero text-lg font-semibold">Change history.</h3>
              <ul className="mt-3 divide-y divide-border text-sm">
                {(actions.data ?? []).map((a) => <li key={a.id} className="flex justify-between gap-3 py-2"><span>{ACTION_LABEL[a.action] ?? a.action}{a.detail?.variant ? ` (${String(a.detail.variant).toUpperCase()})` : ""}</span><span className="text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span></li>)}
                {actions.data?.length === 0 && <li className="py-2 text-muted-foreground">No changes yet.</li>}
              </ul>
            </div>
          </section>
        </div>
      )}

      <div className="mt-10"><SitesFunnels /></div>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{confirm?.title}</AlertDialogTitle><AlertDialogDescription>{confirm?.body}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (confirm) act.mutate({ action: confirm.action, payload: confirm.payload }); setConfirm(null); }}>Confirm</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
