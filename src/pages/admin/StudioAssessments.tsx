import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArchiveRestore, Copy, Download, FileDown, Loader2, RefreshCw, Search, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import AdminShell from "@/components/admin/AdminShell";
import SEOHead from "@/components/SEOHead";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { trackStudio } from "@/lib/tracking";
import {
  BUDGETS, GOALS, SERVICE_LINKS, STATUSES, TIMELINES, assessmentLink, describeAssessment, fromStored, labelOf,
} from "@/lib/studio/assessment";
import { assessmentsToCsv, dollars, downloadAssessmentPdf, downloadBlob, shortDate, type AssessmentRow } from "@/lib/studio/export";

const SITE = "https://loumilab.com";
const PAGE = 50;
const ALL = "all";
type Status = AssessmentRow["status"];

interface Filters { q: string; status: string; service: string; budget: string; timeline: string; view: string; sort: string }

/** One query shape for the list, the count and the export, so all three always agree. */
const filtered = (f: Filters) => {
  let q = supabase.from("studio_assessments").select("*", { count: "exact" });
  q = f.view === "archived" ? q.not("archived_at", "is", null) : q.is("archived_at", null);
  if (f.status !== ALL) q = q.eq("status", f.status as Status);
  if (f.service !== ALL) q = q.contains("services", [f.service]);
  if (f.budget !== ALL) q = f.budget === "none" ? q.is("budget_range", null) : q.eq("budget_range", f.budget);
  if (f.timeline !== ALL) q = q.eq("timeline", f.timeline);
  const term = f.q.replace(/[,()%*\\"]/g, " ").trim();
  if (term) q = q.or(`name.ilike.%${term}%,business.ilike.%${term}%,email.ilike.%${term}%,reference.ilike.%${term}%`);
  return q.order("created_at", { ascending: f.sort === "oldest" }).order("id", { ascending: true });
};

const EVENT_LABEL: Record<string, string> = {
  status_changed: "Status changed", assigned: "Assignment changed", follow_up_set: "Follow-up date changed",
  estimated_value_set: "Estimated value changed", final_value_set: "Final value changed", notes_updated: "Notes updated",
  archived: "Archived", restored: "Restored from archive",
};
const EMAIL_LABEL: Record<string, string> = { pending: "Not sent yet", sent: "Sent", failed: "Failed", suppressed: "Blocked by recipient" };
const statusTone = (s: Status) => (s === "new" ? "default" : s === "converted" ? "secondary" : "outline") as "default" | "secondary" | "outline";

const AdminStudioAssessments = () => {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const f: Filters = {
    q: params.get("q") ?? "", status: params.get("status") ?? ALL, service: params.get("service") ?? ALL,
    budget: params.get("budget") ?? ALL, timeline: params.get("timeline") ?? ALL, view: params.get("view") ?? "active", sort: params.get("sort") ?? "newest",
  };
  const selectedId = params.get("id");
  const setParam = (key: string, value: string | null, fallback?: string) =>
    setParams((prev) => { const n = new URLSearchParams(prev); if (!value || value === fallback) n.delete(key); else n.set(key, value); return n; }, { replace: true });

  const [search, setSearch] = useState(f.q);
  useEffect(() => { const t = setTimeout(() => { if (search !== f.q) setParam("q", search.trim() || null); }, 300); return () => clearTimeout(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [search]);
  const [limit, setLimit] = useState(PAGE);
  const [exporting, setExporting] = useState(false);
  const [linkService, setLinkService] = useState("general");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const metrics = useQuery({
    queryKey: ["admin", "studio", "metrics"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("studio_assessment_metrics");
      if (error) throw error;
      return data as Record<"total" | "new" | "pending_followups" | "consultations" | "proposals_sent" | "converted", number>;
    },
  });

  const list = useQuery({
    queryKey: ["admin", "studio", "list", f, limit],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error, count } = await filtered(f).range(0, limit - 1);
      if (error) throw error;
      return { rows: (data ?? []) as AssessmentRow[], count: count ?? 0 };
    },
  });

  const detail = useQuery({
    queryKey: ["admin", "studio", "detail", selectedId],
    enabled: !!selectedId,
    queryFn: async () => {
      const [{ data, error }, events] = await Promise.all([
        supabase.from("studio_assessments").select("*").eq("id", selectedId!).maybeSingle(),
        supabase.from("studio_assessment_events").select("*").eq("assessment_id", selectedId!).order("created_at", { ascending: false }).limit(100),
      ]);
      if (error) throw error;
      return { row: data as AssessmentRow | null, events: events.data ?? [] };
    },
  });

  const staff = useQuery({
    queryKey: ["admin", "studio", "staff"],
    queryFn: async () => { const { data, error } = await supabase.rpc("studio_staff_list"); if (error) throw error; return data ?? []; },
  });
  const settings = useQuery({
    queryKey: ["admin", "studio", "settings"],
    queryFn: async () => { const { data, error } = await supabase.from("studio_settings").select("response_time_text").maybeSingle(); if (error) throw error; return data; },
  });
  const [responseTime, setResponseTime] = useState("");
  useEffect(() => { setResponseTime(settings.data?.response_time_text ?? ""); }, [settings.data]);

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "studio"] });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<AssessmentRow> }) => {
      const { error } = await supabase.from("studio_assessments").update(patch).eq("id", id);
      if (error) throw error;
      return patch;
    },
    onSuccess: (patch) => {
      if (patch.status === "converted") trackStudio("studio_assessment_converted", { status: "converted" });
      toast.success("Saved"); refresh();
    },
    onError: () => toast.error("That change wasn't saved. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error, count } = await supabase.from("studio_assessments").delete({ count: "exact" }).eq("id", id);
      if (error) throw error;
      if (!count) throw new Error("not-allowed");
    },
    onSuccess: () => { toast.success("Assessment deleted"); setConfirmDelete(false); setParam("id", null); refresh(); },
    onError: (e) => toast.error(e instanceof Error && e.message === "not-allowed" ? "Only super admins can delete assessments." : "Couldn't delete the assessment."),
  });

  const resend = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.functions.invoke("studio-assessment", { body: { action: "resend", assessment_id: id } });
      if (error) throw error;
      return data as { notify: string; confirm: string };
    },
    onSuccess: (r) => { (r.notify === "failed" || r.confirm === "failed" ? toast.error : toast.success)(r.notify === "failed" || r.confirm === "failed" ? "An email still couldn't be sent. It will be retried automatically." : "Emails are up to date"); refresh(); },
    onError: () => toast.error("Couldn't resend the emails."),
  });

  const saveSettings = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("studio_settings").update({ response_time_text: responseTime.trim() || null, updated_at: new Date().toISOString() }).eq("id", true);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved"); qc.invalidateQueries({ queryKey: ["admin", "studio", "settings"] }); },
    onError: () => toast.error("Couldn't save that."),
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all: AssessmentRow[] = [];
      for (let from = 0; ; from += 500) {
        const { data, error } = await filtered(f).range(from, from + 499);
        if (error) throw error;
        all.push(...((data ?? []) as AssessmentRow[]));
        if (!data || data.length < 500) break;
      }
      if (all.length === 0) { toast.info("No assessments match these filters."); return; }
      downloadBlob(new Blob(["\uFEFF", assessmentsToCsv(all)], { type: "text/csv;charset=utf-8" }), `studio-assessments-${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success(`Exported ${all.length} assessment${all.length === 1 ? "" : "s"}`);
    } catch { toast.error("The export failed. Nothing was downloaded."); } finally { setExporting(false); }
  };

  const copyLink = async () => {
    const url = assessmentLink(SITE, linkService === "general" ? undefined : linkService);
    try { await navigator.clipboard.writeText(url); toast.success("Link copied", { description: url }); }
    catch { toast.message("Copy this link", { description: url }); }
  };

  const m = metrics.data;
  const rate = m && m.total > 0 ? `${Math.round((m.converted / m.total) * 100)}%` : "—";
  const tiles: [string, string | number][] = [
    ["Total assessments", m?.total ?? "—"], ["New inquiries", m?.new ?? "—"], ["Pending follow-ups", m?.pending_followups ?? "—"],
    ["Scheduled consultations", m?.consultations ?? "—"], ["Proposals sent", m?.proposals_sent ?? "—"], ["Converted projects", m?.converted ?? "—"], ["Conversion rate", rate],
  ];
  const row = detail.data?.row ?? null;
  const staffLabel = (id: string | null) => staff.data?.find((s) => s.user_id === id)?.label ?? (id ? "Team member" : "");
  const rows = list.data?.rows ?? [];
  const total = list.data?.count ?? 0;

  return (
    <AdminShell
      title="Project Assessments"
      description="Studio discovery assessments submitted from loumilab.com."
      actions={<Button variant="outline" size="sm" onClick={exportCsv} disabled={exporting}>{exporting ? <Loader2 className="animate-spin" /> : <Download />} Export CSV</Button>}
    >
      <SEOHead title="Project Assessments | Loumilab Admin" description="Studio project assessments." noindex />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-hero text-2xl font-semibold tabular-nums" data-testid={`metric-${label}`}>{metrics.isError ? "!" : value}</dd>
          </div>
        ))}
      </dl>
      {metrics.isError && <p role="alert" className="mt-2 text-sm text-destructive">The summary numbers couldn't be loaded.</p>}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Copy Assessment Link</h2>
          <p className="mt-1 text-sm text-muted-foreground">Share a link that opens the assessment with a service already selected. The link never contains anyone's details.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Select value={linkService} onValueChange={setLinkService}>
              <SelectTrigger aria-label="Service for the link" className="sm:w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General (no service selected)</SelectItem>
                {Object.entries(SERVICE_LINKS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={copyLink}><Copy /> Copy link</Button>
          </div>
          <p className="mt-3 break-all text-xs text-muted-foreground" data-testid="assessment-link">{assessmentLink(SITE, linkService === "general" ? undefined : linkService)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Response time message</h2>
          <p className="mt-1 text-sm text-muted-foreground">Optional sentence shown on the confirmation screen and in the confirmation email. Leave blank to promise no specific time.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Input aria-label="Response time message" maxLength={200} value={responseTime} onChange={(e) => setResponseTime(e.target.value)} placeholder="For example: We typically reply within two business days." />
            <Button variant="outline" onClick={() => saveSettings.mutate()} disabled={saveSettings.isPending || responseTime === (settings.data?.response_time_text ?? "")}>Save</Button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label="Search assessments" className="pl-9" placeholder="Search by name, business, email or reference" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(PAGE); }} />
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
          <FilterSelect label="Status" value={f.status} onChange={(v) => setParam("status", v, ALL)} options={STATUSES} />
          <FilterSelect label="Service" value={f.service} onChange={(v) => setParam("service", v, ALL)} options={GOALS} />
          <FilterSelect label="Budget" value={f.budget} onChange={(v) => setParam("budget", v, ALL)} options={[...BUDGETS, { key: "none", label: "Not provided" }]} />
          <FilterSelect label="Timeline" value={f.timeline} onChange={(v) => setParam("timeline", v, ALL)} options={TIMELINES} />
          <FilterSelect label="Show" value={f.view} onChange={(v) => setParam("view", v, "active")} options={[{ key: "active", label: "Active" }, { key: "archived", label: "Archived" }]} noAll />
          <FilterSelect label="Sort" value={f.sort} onChange={(v) => setParam("sort", v, "newest")} options={[{ key: "newest", label: "Newest first" }, { key: "oldest", label: "Oldest first" }]} noAll />
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Reference</TableHead><TableHead>Contact</TableHead><TableHead className="hidden md:table-cell">Services</TableHead>
            <TableHead className="hidden xl:table-cell">Timeline</TableHead><TableHead className="hidden 2xl:table-cell">Budget</TableHead>
            <TableHead>Status</TableHead><TableHead className="hidden sm:table-cell">Submitted</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {list.isLoading && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Loading assessments…</TableCell></TableRow>}
            {list.isError && <TableRow><TableCell colSpan={7} className="py-10 text-center text-destructive">Assessments couldn't be loaded. <button className="underline" onClick={() => list.refetch()}>Try again</button></TableCell></TableRow>}
            {!list.isLoading && !list.isError && rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">{total === 0 && !f.q && f.status === ALL && f.service === ALL && f.budget === ALL && f.timeline === ALL && f.view === "active" ? "No assessments have been submitted yet." : "No assessments match these filters."}</TableCell></TableRow>}
            {rows.map((r) => (
              <TableRow key={r.id} className="cursor-pointer" onClick={() => setParam("id", r.id)} data-state={selectedId === r.id ? "selected" : undefined}>
                <TableCell className="whitespace-nowrap font-medium">
                  <button className="rounded underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={(e) => { e.stopPropagation(); setParam("id", r.id); }}>{r.reference}</button>
                </TableCell>
                <TableCell><div className="font-medium">{r.business || r.name}</div><div className="text-xs text-muted-foreground">{r.business ? `${r.name} · ` : ""}{r.email}</div></TableCell>
                <TableCell className="hidden max-w-[16rem] truncate md:table-cell text-sm text-muted-foreground">{r.services.map((g) => labelOf(GOALS, g)).join(", ")}</TableCell>
                <TableCell className="hidden whitespace-nowrap text-sm xl:table-cell">{labelOf(TIMELINES, r.timeline)}</TableCell>
                <TableCell className="hidden whitespace-nowrap text-sm 2xl:table-cell">{labelOf(BUDGETS, r.budget_range) || "—"}</TableCell>
                <TableCell><Badge variant={statusTone(r.status)}>{labelOf(STATUSES, r.status)}</Badge></TableCell>
                <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">{shortDate(r.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
        <span>{rows.length} of {total}</span>
        {rows.length < total && <Button variant="outline" size="sm" onClick={() => setLimit((l) => l + PAGE)} disabled={list.isFetching}>Load more</Button>}
      </div>

      <Sheet open={!!selectedId} onOpenChange={(open) => { if (!open) setParam("id", null); }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>{row ? `${row.reference} · ${row.business || row.name}` : "Assessment"}</SheetTitle>
            <SheetDescription>{row ? `Submitted ${new Date(row.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}${row.archived_at ? " · Archived" : ""}` : detail.isLoading ? "Loading…" : "This assessment is no longer available."}</SheetDescription>
          </SheetHeader>
          {row && (
            <div className="mt-6 space-y-8" key={row.id}>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => downloadAssessmentPdf(row, staffLabel(row.assigned_to)).catch(() => toast.error("The PDF couldn't be created."))}><FileDown /> Download PDF</Button>
                <Button variant="outline" size="sm" asChild><a href={`mailto:${row.email}?subject=${encodeURIComponent(`Your Loumilab Studio assessment (${row.reference})`)}`}><Send /> Email {row.name.split(" ")[0]}</a></Button>
                <Button variant="outline" size="sm" onClick={() => update.mutate({ id: row.id, patch: { archived_at: row.archived_at ? null : new Date().toISOString() } })}>{row.archived_at ? <><ArchiveRestore /> Restore</> : <><Archive /> Archive</>}</Button>
                <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}><Trash2 /> Delete</Button>
              </div>

              <section className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-2" aria-label="Lead management">
                <div>
                  <Label htmlFor="sa-status">Lead status</Label>
                  <Select value={row.status} onValueChange={(v) => update.mutate({ id: row.id, patch: { status: v as Status } })}>
                    <SelectTrigger id="sa-status" className="mt-1.5"><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sa-assigned">Assigned to</Label>
                  <Select value={row.assigned_to ?? "none"} onValueChange={(v) => update.mutate({ id: row.id, patch: { assigned_to: v === "none" ? null : v } })}>
                    <SelectTrigger id="sa-assigned" className="mt-1.5"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="none">Unassigned</SelectItem>{(staff.data ?? []).map((s) => <SelectItem key={s.user_id} value={s.user_id}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sa-follow">Follow-up date</Label>
                  <Input id="sa-follow" type="date" className="mt-1.5" defaultValue={row.follow_up_at ?? ""} onBlur={(e) => { const v = e.target.value || null; if (v !== row.follow_up_at) update.mutate({ id: row.id, patch: { follow_up_at: v } }); }} />
                </div>
                <div className="hidden sm:block" />
                <MoneyField id="sa-est" label="Estimated project value" cents={row.estimated_value_cents} onSave={(c) => update.mutate({ id: row.id, patch: { estimated_value_cents: c } })} />
                <MoneyField id="sa-final" label="Final project value" cents={row.final_value_cents} onSave={(c) => update.mutate({ id: row.id, patch: { final_value_cents: c } })} />
                <p className="text-xs text-muted-foreground sm:col-span-2">Entered by Loumilab. Kept separate from the budget range the prospect selected{row.budget_range ? ` (${labelOf(BUDGETS, row.budget_range)})` : ""}.</p>
                <NotesField key={row.internal_notes ?? ""} value={row.internal_notes ?? ""} saving={update.isPending} onSave={(v) => update.mutate({ id: row.id, patch: { internal_notes: v || null } })} />
              </section>

              <section aria-label="Questionnaire responses" className="space-y-6">
                {describeAssessment(fromStored(row)).map((s) => (
                  <div key={s.title}>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{s.title}</h3>
                    <dl className="mt-2 divide-y divide-border rounded-xl border border-border">
                      {s.lines.map((l) => (
                        <div key={l.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
                          <dt className="text-sm text-muted-foreground">{l.label}</dt><dd className="whitespace-pre-wrap break-words text-sm">{l.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Source and consent</h3>
                  <dl className="mt-2 divide-y divide-border rounded-xl border border-border text-sm">
                    {Object.entries((row.attribution ?? {}) as Record<string, string>).map(([k, v]) => (
                      <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4"><dt className="text-muted-foreground">{k.replace(/_/g, " ")}</dt><dd className="break-words">{String(v)}</dd></div>
                    ))}
                    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4"><dt className="text-muted-foreground">Marketing updates</dt><dd>{row.marketing_consent ? "Opted in" : "Not opted in"}</dd></div>
                  </dl>
                </div>
              </section>

              <section aria-label="Emails" className="rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Emails</h3>
                  {(row.notify_status !== "sent" || row.confirm_status !== "sent") && <Button variant="outline" size="sm" onClick={() => resend.mutate(row.id)} disabled={resend.isPending}>{resend.isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />} Resend</Button>}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">Team notification: <span className="text-foreground">{EMAIL_LABEL[row.notify_status]}</span> · Confirmation to prospect: <span className="text-foreground">{EMAIL_LABEL[row.confirm_status]}</span></p>
                {row.email_last_error && <p className="mt-1 text-xs text-muted-foreground">Last problem: {row.email_last_error}. Failed emails are retried automatically every hour.</p>}
              </section>

              <section aria-label="Activity history">
                <h3 className="text-sm font-semibold">Activity history</h3>
                <ol className="mt-3 space-y-3 text-sm">
                  {(detail.data?.events ?? []).map((e) => {
                    const d = (e.detail ?? {}) as { from?: string | number | null; to?: string | number | null };
                    const show = (v: string | number | null | undefined) => {
                      if (v == null || v === "") return "none";
                      if (e.action === "status_changed") return labelOf(STATUSES, String(v));
                      if (e.action === "assigned") return staffLabel(String(v));
                      if (e.action.endsWith("value_set")) return dollars(Number(v));
                      if (e.action === "follow_up_set") return shortDate(String(v));
                      return String(v);
                    };
                    return (
                      <li key={e.id} className="flex flex-col gap-0.5 border-l border-border pl-4">
                        <span>{EVENT_LABEL[e.action] ?? e.action}{"to" in d ? `: ${show(d.from)} → ${show(d.to)}` : ""}</span>
                        <span className="text-xs text-muted-foreground">{e.actor_email ?? "System"} · {new Date(e.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span>
                      </li>
                    );
                  })}
                  <li className="flex flex-col gap-0.5 border-l border-border pl-4"><span>Assessment submitted</span><span className="text-xs text-muted-foreground">{row.name} · {new Date(row.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span></li>
                </ol>
              </section>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {row?.reference}?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the assessment, its notes and its history. It can't be undone. To keep the record but hide it from the list, archive it instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={remove.isPending} onClick={(e) => { e.preventDefault(); if (row) remove.mutate(row.id); }}>Delete permanently</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
};

const FilterSelect = ({ label, value, onChange, options, noAll }: { label: string; value: string; onChange: (v: string) => void; options: { key: string; label: string }[]; noAll?: boolean }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger aria-label={label} className="h-9 text-sm"><span className="truncate"><span className="text-muted-foreground">{label}: </span><SelectValue /></span></SelectTrigger>
    <SelectContent>{!noAll && <SelectItem value={ALL}>All</SelectItem>}{options.map((o) => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}</SelectContent>
  </Select>
);

const MoneyField = ({ id, label, cents, onSave }: { id: string; label: string; cents: number | null; onSave: (cents: number | null) => void }) => (
  <div>
    <Label htmlFor={id}>{label}</Label>
    <div className="relative mt-1.5">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground" aria-hidden>$</span>
      <Input id={id} type="number" min={0} step={1} inputMode="numeric" className="pl-7" defaultValue={cents == null ? "" : cents / 100}
        onBlur={(e) => {
          const raw = e.target.value.trim();
          const next = raw === "" ? null : Math.round(Number(raw) * 100);
          if (next !== null && (!Number.isFinite(next) || next < 0)) { toast.error("Enter a positive amount."); return; }
          if (next !== cents) onSave(next);
        }} />
    </div>
  </div>
);

const NotesField = ({ value, onSave, saving }: { value: string; onSave: (v: string) => void; saving: boolean }) => {
  const [text, setText] = useState(value);
  return (
    <div className="sm:col-span-2">
      <Label htmlFor="sa-notes">Private notes</Label>
      <Textarea id="sa-notes" className="mt-1.5 min-h-[6rem]" maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Visible to Loumilab staff only." />
      <div className="mt-2 flex justify-end"><Button size="sm" onClick={() => onSave(text.trim())} disabled={saving || text.trim() === value}>Save notes</Button></div>
    </div>
  );
};

export default AdminStudioAssessments;
