import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, downloadCsv } from "./shared";

export default function Marketing({ merchantId, slug }: { merchantId: string; slug?: string | null }) {
  const qc = useQueryClient();
  const subs = useQuery({ queryKey: ["mkt-subs", merchantId], queryFn: async () => {
    const { data, error } = await supabase.from("marketing_subscribers").select("id,email,name,consent_at,unsubscribed_at,source").eq("merchant_id", merchantId).order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  } });
  const camps = useQuery({ queryKey: ["mkt-camps", merchantId], queryFn: async () => {
    const { data, error } = await supabase.from("marketing_campaigns").select("id,subject,body,status,recipient_count,sent_at,created_at").eq("merchant_id", merchantId).order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  } });
  const [subject, setSubject] = useState(""); const [body, setBody] = useState("");
  const save = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("marketing_campaigns").insert({ merchant_id: merchantId, subject: subject.trim(), body }); if (error) throw error; },
    onSuccess: () => { setSubject(""); setBody(""); toast.success("Draft saved"); qc.invalidateQueries({ queryKey: ["mkt-camps", merchantId] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save"),
  });
  const send = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.functions.invoke("sites-marketing-send", { body: { campaign_id: id, origin: window.location.origin } });
      if (error || data?.error) throw new Error(data?.error ?? "Couldn't send");
      return data.sent as number;
    },
    onSuccess: (n) => { toast.success(`Sent to ${n} subscriber${n === 1 ? "" : "s"}`); qc.invalidateQueries({ queryKey: ["mkt-camps", merchantId] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't send"),
  });
  const active = (subs.data ?? []).filter((s) => !s.unsubscribed_at);
  const link = slug ? `${window.location.origin}/orders/subscribe/${slug}` : null;

  return (
    <div className="space-y-4">
      <Card title="Signup form">
        {link ? (<>
          <p className="text-sm text-muted-foreground">Share this link or add it to your website. People confirm consent before joining.</p>
          <div className="mt-3 flex flex-wrap gap-2"><Input readOnly value={link} className="max-w-md" aria-label="Signup link" /><Button variant="outline" onClick={() => { navigator.clipboard.writeText(link); toast.success("Link copied"); }}>Copy link</Button></div>
        </>) : <p className="text-sm text-muted-foreground">Publish your website to get a signup link.</p>}
      </Card>
      <Card title={`Subscribers (${active.length})`} aside={<Button size="sm" variant="outline" disabled={!subs.data?.length} onClick={() => downloadCsv("subscribers.csv", [["email", "name", "consented", "unsubscribed"], ...(subs.data ?? []).map((s) => [s.email, s.name, s.consent_at, s.unsubscribed_at])])}>Export CSV</Button>}>
        {subs.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : subs.error ? <p className="text-sm text-destructive">Couldn't load subscribers.</p> : !subs.data?.length ? <p className="text-sm text-muted-foreground">No subscribers yet.</p> : (
          <ul className="divide-y divide-border text-sm">{subs.data.slice(0, 50).map((s) => <li key={s.id} className="flex justify-between gap-3 py-2"><span>{s.email}{s.name ? ` · ${s.name}` : ""}</span><span className="text-muted-foreground">{s.unsubscribed_at ? "Unsubscribed" : new Date(s.consent_at).toLocaleDateString()}</span></li>)}</ul>
        )}
      </Card>
      <Card title="New campaign">
        <div className="space-y-3">
          <Input placeholder="Subject" value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} aria-label="Subject" />
          <Textarea placeholder="Write your message. Leave a blank line between paragraphs." rows={7} value={body} maxLength={20000} onChange={(e) => setBody(e.target.value)} aria-label="Message" />
          <p className="text-xs text-muted-foreground">An unsubscribe link is added to every email automatically.</p>
          <Button disabled={!subject.trim() || !body.trim() || save.isPending} onClick={() => save.mutate()}>Save draft</Button>
        </div>
      </Card>
      <Card title="Campaigns">
        {!camps.data?.length ? <p className="text-sm text-muted-foreground">No campaigns yet.</p> : (
          <ul className="divide-y divide-border text-sm">{camps.data.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="font-medium">{c.subject}</span>
              {c.status === "draft"
                ? <Button size="sm" disabled={send.isPending || active.length === 0} onClick={() => { if (confirm(`Send "${c.subject}" to ${active.length} subscribers? This can't be undone.`)) send.mutate(c.id); }}>Send to {active.length}</Button>
                : <span className="text-muted-foreground">{c.status === "sent" ? `Sent to ${c.recipient_count} · ${new Date(c.sent_at!).toLocaleDateString()}` : "Sending…"}</span>}
            </li>))}</ul>
        )}
      </Card>
    </div>
  );
}
