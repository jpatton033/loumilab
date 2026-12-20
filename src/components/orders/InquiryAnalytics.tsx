import { REQUEST_STATUS_LABELS, completionRate, useInquiryAnalytics, type RequestStatus } from "@/lib/orders/inquiries";

const Stat = ({ label, value, note }: { label: string; value: string; note?: string }) => (
  <div className="rounded-2xl border border-border bg-secondary p-4">
    <p className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
    <p className="mt-2 font-display text-xl font-semibold tracking-tight">{value}</p>
    {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
  </div>
);

/** Inquiry activity, kept apart from sales: a request is not revenue. */
const InquiryAnalytics = ({ merchantId }: { merchantId: string }) => {
  const { data, isLoading, isError } = useInquiryAnalytics(merchantId, 30);
  if (isLoading) return <p role="status" className="text-sm text-muted-foreground">Loading inquiry activity…</p>;
  if (isError || !data) return <p role="alert" className="text-sm text-destructive">Couldn't load inquiry activity. Please refresh.</p>;
  const rate = completionRate(data);
  const statuses = Object.entries(data.by_status).sort((a, b) => b[1] - a[1]);
  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
      <p className="font-display font-semibold">Inquiries &amp; requests, last 30 days</p>
      <p className="mt-1 text-sm text-muted-foreground">Requests from your website. They are not sales and are not included in revenue.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Requests received" value={String(data.total)} note={data.unread ? `${data.unread} unread` : undefined} />
        <Stat label="Form completion" value={rate === null ? "—" : `${rate}%`} note={rate === null ? "Shown once visitors start the form" : `${data.total} sent of ${data.opens} started`} />
        <Stat label="Became customers" value={String(data.converted)} note="Accepted, completed or followed by a paid order" />
        <Stat label="Still open" value={String((data.by_status.new ?? 0) + (data.by_status.in_progress ?? 0) + (data.by_status.awaiting_customer ?? 0) + (data.by_status.quote_sent ?? 0))} />
      </div>
      {data.total > 0 && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="font-display text-sm font-semibold">By status</p>
            <ul className="mt-2 space-y-1 text-sm">{statuses.map(([s, n]) => <li key={s} className="flex justify-between gap-4"><span className="text-muted-foreground">{REQUEST_STATUS_LABELS[s as RequestStatus] ?? s}</span><span>{n}</span></li>)}</ul>
          </div>
          <div>
            <p className="font-display text-sm font-semibold">Most requested</p>
            <ul className="mt-2 space-y-1 text-sm">{data.by_item.map((i) => <li key={i.title} className="flex justify-between gap-4"><span className="truncate text-muted-foreground">{i.title}</span><span>{i.count}</span></li>)}</ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default InquiryAnalytics;
