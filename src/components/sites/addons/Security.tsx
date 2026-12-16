import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "./shared";

type Check = { id: string; label: string; status: "pass" | "warn" | "fail" | "info"; detail: string };
const BADGE: Record<Check["status"], string> = { pass: "Good", warn: "Improve", fail: "Fix", info: "Info" };

export default function Security({ merchantId }: { merchantId: string }) {
  const qc = useQueryClient();
  const [domain, setDomain] = useState(""); const [busy, setBusy] = useState(false);
  const [proof, setProof] = useState<{ domain: string; host: string; value: string } | null>(null);
  const scans = useQuery({ queryKey: ["scans", merchantId], queryFn: async () => { const { data, error } = await supabase.from("security_scans").select("id,domain,score,results,created_at").eq("merchant_id", merchantId).order("created_at", { ascending: false }).limit(10); if (error) throw error; return data ?? []; } });
  const run = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("sites-security-scan", { body: { domain: domain.trim() } });
      if (error || data?.error) throw new Error(data?.error ?? "The check didn't finish");
      if (data?.needs_verification) { setProof({ domain: data.domain, host: data.host, value: data.value }); return; }
      setProof(null);
      qc.invalidateQueries({ queryKey: ["scans", merchantId] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "The check didn't finish"); } finally { setBusy(false); }
  };
  const latest = scans.data?.[0];
  return (
    <div className="space-y-4">
      <Card title="Check a domain">
        <div className="flex flex-wrap gap-2"><Input aria-label="Domain" placeholder="yourbusiness.com" value={domain} onChange={(e) => setDomain(e.target.value)} className="max-w-xs" /><Button disabled={busy || !domain.trim()} onClick={run}>{busy ? "Checking…" : "Run check"}</Button></div>
        <p className="mt-2 text-xs text-muted-foreground">Reads public email, certificate and website settings. Nothing is changed. Larger security reviews are quoted separately.</p>
      </Card>
      {proof && (
        <Card title={`Confirm ${proof.domain} is yours`}>
          <p className="text-sm text-muted-foreground">Checks only run on domains you control. Add this TXT record where you manage the domain, then run the check again. It can take a few minutes to appear.</p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[6rem_1fr]">
            <dt className="text-muted-foreground">Type</dt><dd>TXT</dd>
            <dt className="text-muted-foreground">Name</dt><dd className="break-all font-mono">{proof.host}</dd>
            <dt className="text-muted-foreground">Value</dt><dd className="break-all font-mono">{proof.value}</dd>
          </dl>
        </Card>
      )}
      {latest && (
        <Card title={`${latest.domain} · ${latest.score}/100`} aside={<span className="text-xs text-muted-foreground">{new Date(latest.created_at).toLocaleString()}</span>}>
          <ul className="divide-y divide-border text-sm">{(latest.results as Check[]).map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-4 py-2"><span><span className="font-medium">{c.label}</span><br /><span className="break-all text-muted-foreground">{c.detail}</span></span><span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs">{BADGE[c.status]}</span></li>))}</ul>
        </Card>
      )}
      {(scans.data?.length ?? 0) > 1 && <Card title="Earlier checks"><ul className="text-sm">{scans.data!.slice(1).map((s) => <li key={s.id} className="flex justify-between py-1"><span>{s.domain}</span><span className="text-muted-foreground">{s.score}/100 · {new Date(s.created_at).toLocaleDateString()}</span></li>)}</ul></Card>}
    </div>
  );
}
