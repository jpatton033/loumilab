import { useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Mail, Phone, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { MerchantJob } from "@/lib/orders/commerce";
import {
  REQUEST_STATUSES, REQUEST_STATUS_LABELS, filterInquiries, isUnread, useDeleteInquiries, useInquiryMessages, useReplyToInquiry,
  useUpdateInquiry, type InquirySort, type RequestStatus,
} from "@/lib/orders/inquiries";
import { REQUEST_TYPE_LABELS, type RequestType } from "@/lib/orders/paymentsMode";
import { toast } from "sonner";

interface Props {
  merchantId: string;
  businessName: string;
  jobs: MerchantJob[];
  loading?: boolean;
  /** Plus and Pro: reply inside the platform. */
  messagingEnabled: boolean;
  /** Invoicing & Estimates: scheduling and job progress for a request. */
  renderWorkTools?: (job: MerchantJob) => ReactNode;
}

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const typeLabel = (t: RequestType | null) => REQUEST_TYPE_LABELS[t ?? "service"];
const fail = (err: unknown) => toast.error("Couldn't save", { description: err instanceof Error ? err.message : "Please try again." });

/** One inbox for everything visitors send from the website. Never mixed with orders or revenue. */
const InquiriesPanel = ({ merchantId, businessName, jobs, loading, messagingEnabled, renderWorkTools }: Props) => {
  const [params, setParams] = useSearchParams();
  const setParam = (key: string, value: string) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });
  const q = params.get("iq") ?? "";
  const status = params.get("istatus") ?? "";
  const type = params.get("itype") ?? "";
  const sort = (params.get("isort") as InquirySort) || "newest";
  const openId = params.get("request");
  const list = filterInquiries(jobs, { q, status, type, sort });
  const open = jobs.find((j) => j.id === openId) ?? null;
  const update = useUpdateInquiry(merchantId);
  const remove = useDeleteInquiries(merchantId);
  const [confirm, setConfirm] = useState<{ id: string } | { email: string } | null>(null);

  // Opening a request marks it read.
  useEffect(() => {
    if (open && isUnread(open)) update.mutate({ id: open.id, read_at: new Date().toISOString(), merchant_unread_count: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id]);

  return (
    <section className="space-y-5" aria-label="Inquiries and requests">
      <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
        <h2 className="font-display text-lg font-semibold">Inquiries &amp; Requests</h2>
        <p className="mt-1 text-sm text-muted-foreground">Quote requests, questions and service requests from your website. These are not orders and are not counted as sales.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
            <Input aria-label="Search requests" placeholder="Search name, email or item" className="pl-9" value={q} onChange={(e) => setParam("iq", e.target.value)} />
          </div>
          <Select value={status || "open"} onValueChange={(v) => setParam("istatus", v === "open" ? "" : v)}>
            <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="open">All except archived</SelectItem>{REQUEST_STATUSES.map((s) => <SelectItem key={s} value={s}>{REQUEST_STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={type || "all"} onValueChange={(v) => setParam("itype", v === "all" ? "" : v)}>
            <SelectTrigger aria-label="Filter by type"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All types</SelectItem>{(Object.keys(REQUEST_TYPE_LABELS) as RequestType[]).map((t) => <SelectItem key={t} value={t}>{REQUEST_TYPE_LABELS[t]}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setParam("isort", v === "newest" ? "" : v)}>
            <SelectTrigger aria-label="Sort requests"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="unread">Unread first</SelectItem></SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-soft)]">
        {loading ? <p role="status" className="p-6 text-sm text-muted-foreground">Loading requests…</p>
          : !list.length ? (
            <p role="status" className="p-6 text-sm text-muted-foreground">
              {jobs.length ? "No requests match these filters." : "No requests yet. When a visitor uses a Request a quote, Inquire, Request service or Contact us button on your website, it appears here."}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {list.map((j) => (
                <li key={j.id}>
                  <button type="button" onClick={() => setParam("request", j.id)} className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-secondary sm:px-6">
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        {isUnread(j) && <span className="h-2 w-2 shrink-0 rounded-full bg-dot" aria-label="Unread" />}
                        <span className={`truncate font-display text-sm ${isUnread(j) ? "font-semibold" : "font-medium"}`}>{j.title}</span>
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">{j.customer_name} · {typeLabel(j.request_type)} · {when(j.created_at)}</span>
                    </span>
                    <span className="shrink-0 rounded-full border border-border px-3 py-1 text-xs font-semibold">{REQUEST_STATUS_LABELS[j.request_status]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
      </div>

      <Dialog open={!!open} onOpenChange={(o) => { if (!o) setParam("request", ""); }}>
        <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto bg-background sm:max-w-2xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>{open.title}</DialogTitle>
                <DialogDescription>{typeLabel(open.request_type)} · received {when(open.created_at)}</DialogDescription>
              </DialogHeader>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1 text-sm">
                  <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Customer</p>
                  <p className="font-semibold">{open.customer_name}</p>
                  {open.customer_email && <p className="flex items-center gap-2 break-all"><Mail size={14} aria-hidden="true" /><a className="underline underline-offset-4" href={`mailto:${open.customer_email}`}>{open.customer_email}</a></p>}
                  {open.customer_phone && <p className="flex items-center gap-2"><Phone size={14} aria-hidden="true" /><a className="underline underline-offset-4" href={`tel:${open.customer_phone}`}>{open.customer_phone}</a></p>}
                  {open.service_address && <p className="text-muted-foreground">{open.service_address}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="request-status">Status</Label>
                  <Select value={open.request_status} onValueChange={(v) => update.mutate({ id: open.id, request_status: v as RequestStatus }, { onSuccess: () => toast.success("Status updated"), onError: fail })}>
                    <SelectTrigger id="request-status"><SelectValue /></SelectTrigger>
                    <SelectContent>{REQUEST_STATUSES.map((s) => <SelectItem key={s} value={s}>{REQUEST_STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              <dl className="grid gap-x-6 gap-y-3 rounded-2xl border border-border p-4 text-sm sm:grid-cols-2">
                {open.quantity != null && <div><dt className="text-xs text-muted-foreground">Quantity</dt><dd>{open.quantity}</dd></div>}
                {open.preferred_date && <div><dt className="text-xs text-muted-foreground">Preferred date</dt><dd>{new Date(`${open.preferred_date}T12:00:00`).toLocaleDateString("en-US", { dateStyle: "long" })}</dd></div>}
                {(open.form_responses ?? []).map((r) => <div key={r.key}><dt className="text-xs text-muted-foreground">{r.label}</dt><dd className="whitespace-pre-wrap break-words">{typeof r.value === "boolean" ? (r.value ? "Yes" : "No") : r.value}</dd></div>)}
                <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Message</dt><dd className="whitespace-pre-wrap break-words">{open.problem_description || "No message."}</dd></div>
              </dl>

              <div className="space-y-2">
                <Label htmlFor="request-notes">Internal notes</Label>
                <Textarea id="request-notes" key={open.id} rows={3} maxLength={4000} defaultValue={open.internal_notes ?? ""} placeholder="Only you can see these."
                  onBlur={(e) => { const v = e.target.value.trim(); if (v !== (open.internal_notes ?? "")) update.mutate({ id: open.id, internal_notes: v || null }, { onSuccess: () => toast.success("Notes saved"), onError: fail }); }} />
              </div>

              {messagingEnabled
                ? <Thread jobId={open.id} merchantId={merchantId} canReply={!!open.customer_email} />
                : <p className="rounded-2xl border border-border p-4 text-sm text-muted-foreground">Reply by email below. Replying inside Loumilab Sites, with the conversation kept here, is part of Messaging on Plus and Pro. <Link to="/sites/pricing" className="underline underline-offset-4">See plans</Link></p>}

              {renderWorkTools && <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">{renderWorkTools(open)}</div>}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                {open.customer_email
                  ? <Button asChild className="rounded-full"><a href={`mailto:${open.customer_email}?subject=${encodeURIComponent(`Re: ${open.title} — ${businessName}`)}`}><Mail size={15} /> Reply by email</a></Button>
                  : <span className="text-sm text-muted-foreground">No email address was given.</span>}
                <div className="flex flex-wrap gap-2">
                  {open.customer_email && <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={() => setConfirm({ email: open.customer_email! })}>Delete all from this customer</Button>}
                  <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground hover:text-destructive" onClick={() => setConfirm({ id: open.id })}><Trash2 size={14} /> Delete</Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirm} onOpenChange={(o) => { if (!o && !remove.isPending) setConfirm(null); }}>
        <AlertDialogContent className="w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm && "email" in confirm ? "Delete every request from this customer?" : "Delete this request?"}</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the request, its notes and messages, and any quotes or invoices made from it. To keep the record, set its status to Archived instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={remove.isPending} onClick={(e) => {
              e.preventDefault();
              if (!confirm) return;
              remove.mutate(confirm, { onSuccess: () => { setConfirm(null); setParam("request", ""); toast.success("Deleted"); }, onError: (err) => toast.error("Couldn't delete", { description: err instanceof Error ? err.message : "Please try again." }) });
            }}>{remove.isPending ? "Deleting…" : "Delete"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};

const Thread = ({ jobId, merchantId, canReply }: { jobId: string; merchantId: string; canReply: boolean }) => {
  const { data: messages = [] } = useInquiryMessages(jobId);
  const reply = useReplyToInquiry(jobId, merchantId);
  const [body, setBody] = useState("");
  return (
    <div className="rounded-2xl border border-border p-4">
      <p className="font-display text-sm font-semibold">Messages</p>
      {messages.length ? (
        <ul className="mt-3 space-y-3">
          {messages.map((m) => (
            <li key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${m.sender === "merchant" ? "ml-auto bg-foreground text-background" : "bg-secondary"}`}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className="mt-1 text-[11px] opacity-70">{m.sender === "merchant" ? "You" : "Customer"} · {when(m.created_at)}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-muted-foreground">No messages yet. Your reply is emailed to the customer with a private link to answer.</p>}
      {canReply && (
        <form className="mt-4 space-y-2" onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) return;
          reply.mutate(body.trim(), {
            onSuccess: (r) => { setBody(""); toast.success(r.emailed ? "Reply sent" : "Reply saved", { description: r.emailed ? undefined : "The email could not be sent. The customer can still read it from their link." }); },
            onError: (err) => toast.error("Couldn't send", { description: err instanceof Error ? err.message : "Please try again." }),
          });
        }}>
          <Textarea aria-label="Reply to customer" rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a reply…" />
          <Button type="submit" size="sm" className="rounded-full" disabled={reply.isPending || !body.trim()}>{reply.isPending ? "Sending…" : "Send reply"}</Button>
        </form>
      )}
    </div>
  );
};

export default InquiriesPanel;
