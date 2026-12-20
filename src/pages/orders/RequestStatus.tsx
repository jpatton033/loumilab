import { useState } from "react";
import { useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CUSTOMER_STATUS_LABELS, useCustomerReply, usePublicInquiry } from "@/lib/orders/inquiries";
import { REQUEST_TYPE_LABELS } from "@/lib/orders/paymentsMode";
import { toast } from "sonner";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The private page a visitor reaches from their confirmation email. */
const RequestStatus = () => {
  const { token } = useParams<{ token: string }>();
  const valid = !!token && UUID.test(token);
  const { data, isLoading, isError } = usePublicInquiry(valid ? token : undefined);
  const reply = useCustomerReply(token);
  const [body, setBody] = useState("");

  return (
    <Layout>
      <SEOHead title="Your request — Loumilab Sites" description="The status of a request you sent to a business on Loumilab Sites." path={`/orders/request/${token ?? ""}`} noindex />
      <section className="section-padding pt-16">
        <div className="section-container max-w-2xl">
          {isLoading ? <p role="status" className="text-muted-foreground">Loading your request…</p>
            : isError ? <p role="alert" className="text-destructive">We couldn't load this request. Please try again in a moment.</p>
            : !valid || !data ? (
              <>
                <h1 className="font-hero text-3xl font-semibold tracking-tight">This request isn't available.</h1>
                <p className="mt-3 text-muted-foreground">The link may be incomplete, or the business may have removed the request.</p>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{data.business_name}</p>
                <h1 className="mt-2 font-hero text-3xl font-semibold tracking-tight">{data.title}</h1>
                <dl className="mt-6 grid gap-4 rounded-3xl border border-border bg-card p-6 text-sm sm:grid-cols-3">
                  <div><dt className="text-xs text-muted-foreground">Type</dt><dd className="mt-1 font-semibold">{REQUEST_TYPE_LABELS[data.request_type ?? "service"]}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Status</dt><dd className="mt-1 font-semibold">{CUSTOMER_STATUS_LABELS[data.request_status]}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Sent</dt><dd className="mt-1 font-semibold">{new Date(data.created_at).toLocaleDateString("en-US", { dateStyle: "medium" })}</dd></div>
                </dl>
                <p className="mt-4 text-sm text-muted-foreground">This page confirms your request was received. Nothing is booked, priced or ordered until {data.business_name} confirms it with you.</p>

                {data.messaging_enabled && (
                  <div className="mt-8 rounded-3xl border border-border bg-card p-6">
                    <h2 className="font-display font-semibold">Messages</h2>
                    {data.messages.length ? (
                      <ul className="mt-4 space-y-3">
                        {data.messages.map((m) => (
                          <li key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${m.sender === "customer" ? "ml-auto bg-foreground text-background" : "bg-secondary"}`}>
                            <p className="whitespace-pre-wrap break-words">{m.body}</p>
                            <p className="mt-1 text-[11px] opacity-70">{m.sender === "customer" ? "You" : data.business_name} · {new Date(m.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="mt-2 text-sm text-muted-foreground">No messages yet. You can add to your request below.</p>}
                    {data.request_status !== "archived" && (
                      <form className="mt-4 space-y-2" onSubmit={(e) => {
                        e.preventDefault();
                        if (!body.trim()) return;
                        reply.mutate(body.trim(), { onSuccess: () => setBody(""), onError: (err) => toast.error("Couldn't send", { description: err instanceof Error ? err.message : "Please try again." }) });
                      }}>
                        <Textarea aria-label="Your message" rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={`Message ${data.business_name}…`} />
                        <Button type="submit" className="rounded-full" disabled={reply.isPending || !body.trim()}>{reply.isPending ? "Sending…" : "Send message"}</Button>
                      </form>
                    )}
                  </div>
                )}
              </>
            )}
        </div>
      </section>
    </Layout>
  );
};

export default RequestStatus;
