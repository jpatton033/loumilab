import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Card, money } from "./shared";

const STAGES = [["lead", "Lead"], ["contacted", "Contacted"], ["proposal", "Proposal"], ["won", "Won"], ["lost", "Lost"]] as const;
const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";

export default function Crm({ merchantId }: { merchantId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["crm-pipeline", merchantId], queryFn: async () => {
    const { data, error } = await supabase.from("merchant_customers").select("id,name,email,pipeline_stage,follow_up_on,deal_value_cents").eq("merchant_id", merchantId).is("merged_into", null).is("archived_at", null).order("last_activity_at", { ascending: false, nullsFirst: false }).limit(500);
    if (error) throw error; return data ?? [];
  } });
  const save = async (id: string, patch: { pipeline_stage?: string | null; follow_up_on?: string | null; deal_value_cents?: number | null }) => {
    const { error } = await supabase.from("merchant_customers").update(patch).eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["crm-pipeline", merchantId] });
  };
  const rows = q.data ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const due = rows.filter((r) => r.follow_up_on && r.follow_up_on <= today);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-5">{STAGES.map(([k, l]) => { const s = rows.filter((r) => r.pipeline_stage === k); return (
        <div key={k} className="rounded-3xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-xl font-semibold">{s.length}</p><p className="text-xs text-muted-foreground">{money(s.reduce((a, r) => a + (r.deal_value_cents ?? 0), 0))}</p></div>); })}</div>
      {due.length > 0 && <Card title={`Follow up today (${due.length})`}><ul className="text-sm">{due.map((r) => <li key={r.id} className="py-1">{r.name ?? r.email}</li>)}</ul></Card>}
      <Card title="Pipeline">
        {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : q.error ? <p className="text-sm text-destructive">Couldn't load customers.</p> : !rows.length ? <p className="text-sm text-muted-foreground">Customers appear here from orders, bookings and imports.</p> : (
          <ul className="divide-y divide-border text-sm">{rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="min-w-[10rem]">{r.name ?? r.email ?? "Customer"}</span>
              <span className="flex flex-wrap items-center gap-2">
                <select aria-label={`Stage for ${r.name ?? r.email}`} className={sel} value={r.pipeline_stage ?? ""} onChange={(e) => save(r.id, { pipeline_stage: e.target.value || null })}><option value="">No stage</option>{STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <Input aria-label="Follow-up date" type="date" className="h-9 w-40" defaultValue={r.follow_up_on ?? ""} onBlur={(e) => e.target.value !== (r.follow_up_on ?? "") && save(r.id, { follow_up_on: e.target.value || null })} />
                <Input aria-label="Deal value" type="number" min={0} placeholder="$ value" className="h-9 w-28" defaultValue={r.deal_value_cents != null ? r.deal_value_cents / 100 : ""} onBlur={(e) => { const v = e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value) * 100)); if (v !== r.deal_value_cents) save(r.id, { deal_value_cents: v }); }} />
              </span>
            </li>))}</ul>
        )}
      </Card>
    </div>
  );
}
