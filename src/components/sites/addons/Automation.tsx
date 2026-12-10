import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card } from "./shared";

const TRIGGERS = { order_paid: "An order is paid", booking_created: "A booking is made", invoice_paid: "An invoice is paid", customer_created: "A new customer is added" } as const;
const ACTIONS = { tag_customer: "Tag the customer", create_task: "Create a task" } as const;
type T = keyof typeof TRIGGERS; type A = keyof typeof ACTIONS;
const sel = "h-10 rounded-md border border-input bg-background px-3 text-sm";

export default function Automation({ merchantId }: { merchantId: string }) {
  const qc = useQueryClient();
  const [trigger, setTrigger] = useState<T>("order_paid"); const [action, setAction] = useState<A>("create_task");
  const [value, setValue] = useState(""); const [days, setDays] = useState("2");
  const rules = useQuery({ queryKey: ["auto-rules", merchantId], queryFn: async () => { const { data, error } = await supabase.from("automation_rules").select("*").eq("merchant_id", merchantId).order("created_at"); if (error) throw error; return data ?? []; } });
  const runs = useQuery({ queryKey: ["auto-runs", merchantId], queryFn: async () => { const { data, error } = await supabase.from("automation_runs").select("id,rule_id,result,created_at").eq("merchant_id", merchantId).order("created_at", { ascending: false }).limit(20); if (error) throw error; return data ?? []; } });
  const tasks = useQuery({ queryKey: ["tasks", merchantId], queryFn: async () => { const { data, error } = await supabase.from("merchant_tasks").select("id,title,due_on,done_at,source").eq("merchant_id", merchantId).is("done_at", null).order("due_on", { nullsFirst: false }); if (error) throw error; return data ?? []; } });
  const refresh = () => ["auto-rules", "auto-runs", "tasks"].forEach((k) => qc.invalidateQueries({ queryKey: [k, merchantId] }));

  const add = async () => {
    const v = value.trim(); if (!v) { toast.error(action === "tag_customer" ? "Enter a tag" : "Enter a task title"); return; }
    const config = action === "tag_customer" ? { tag: v.slice(0, 40) } : { title: v.slice(0, 200), due_days: days };
    const { error } = await supabase.from("automation_rules").insert({ merchant_id: merchantId, name: `${TRIGGERS[trigger]} → ${ACTIONS[action]}`, trigger_event: trigger, action, config });
    if (error) toast.error(error.message); else { setValue(""); toast.success("Rule added"); refresh(); }
  };
  const toggle = async (id: string, active: boolean) => { const { error } = await supabase.from("automation_rules").update({ active }).eq("id", id); if (error) toast.error("Couldn't update"); refresh(); };
  const del = async (id: string) => { const { error } = await supabase.from("automation_rules").delete().eq("id", id); if (error) toast.error("Couldn't delete"); refresh(); };
  const done = async (id: string) => { await supabase.from("merchant_tasks").update({ done_at: new Date().toISOString() }).eq("id", id); refresh(); };
  const nameOf = (id: string) => rules.data?.find((r) => r.id === id)?.name ?? "Rule";

  return (
    <div className="space-y-4">
      <Card title="New rule">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>When</span><select aria-label="When" className={sel} value={trigger} onChange={(e) => setTrigger(e.target.value as T)}>{Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v.toLowerCase()}</option>)}</select>
          <span>then</span><select aria-label="Then" className={sel} value={action} onChange={(e) => setAction(e.target.value as A)}>{Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v.toLowerCase()}</option>)}</select>
          <Input aria-label={action === "tag_customer" ? "Tag" : "Task title"} placeholder={action === "tag_customer" ? "Tag, e.g. VIP" : "Task, e.g. Send a thank-you note"} value={value} onChange={(e) => setValue(e.target.value)} className="max-w-xs" />
          {action === "create_task" && <><span>due in</span><Input aria-label="Due in days" type="number" min={0} max={365} value={days} onChange={(e) => setDays(e.target.value)} className="w-20" /><span>days</span></>}
          <Button onClick={add}>Add rule</Button>
        </div>
      </Card>
      <Card title="Rules">
        {!rules.data?.length ? <p className="text-sm text-muted-foreground">No rules yet.</p> : <ul className="divide-y divide-border text-sm">{rules.data.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2"><span>{r.name}: <span className="text-muted-foreground">{(r.config as Record<string, string>).tag ?? (r.config as Record<string, string>).title}</span></span>
            <span className="flex items-center gap-2"><Switch aria-label={`${r.name} active`} checked={r.active} onCheckedChange={(v) => toggle(r.id, v)} /><Button size="sm" variant="ghost" onClick={() => del(r.id)}>Delete</Button></span></li>))}</ul>}
      </Card>
      <Card title="Open tasks">
        {!tasks.data?.length ? <p className="text-sm text-muted-foreground">Nothing to do.</p> : <ul className="divide-y divide-border text-sm">{tasks.data.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2"><span>{t.title}{t.due_on ? <span className="text-muted-foreground"> · due {new Date(t.due_on + "T00:00").toLocaleDateString()}</span> : null}</span><Button size="sm" variant="outline" onClick={() => done(t.id)}>Done</Button></li>))}</ul>}
      </Card>
      <Card title="Recent runs">
        {!runs.data?.length ? <p className="text-sm text-muted-foreground">Rules haven't run yet.</p> : <ul className="divide-y divide-border text-sm">{runs.data.map((r) => <li key={r.id} className="flex justify-between gap-3 py-2"><span>{nameOf(r.rule_id)} — {r.result}</span><span className="text-muted-foreground">{new Date(r.created_at).toLocaleString()}</span></li>)}</ul>}
      </Card>
    </div>
  );
}
