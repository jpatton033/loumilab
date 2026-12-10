import { Link } from "react-router-dom";
import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { CrmField, duplicateRowsInFile, guessMapping, mapRows, parseCsv, toCsv } from "@/lib/sites/crm";

type Customer = {
  id: string; name: string; email: string | null; phone: string | null; address: string | null;
  notes: string | null; tags: string[]; source: string; last_activity_at: string | null; total_spent_cents: number; created_at: string;
};
const money = (c: number) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const date = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—");

export default function CustomersPanel({ merchantId, label = "Customer", crm = false }: { merchantId: string; label?: string; crm?: boolean }) {
  const qc = useQueryClient();
  const [q, setQ] = useState(""); const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<"recent" | "spent">("recent");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false); const [importing, setImporting] = useState(false); const [dupes, setDupes] = useState(false);

  const list = useQuery({
    queryKey: ["crm-customers", merchantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("merchant_customers")
        .select("id,name,email,phone,address,notes,tags,source,last_activity_at,total_spent_cents,created_at")
        .eq("merchant_id", merchantId).is("archived_at", null).is("merged_into", null).limit(5000);
      if (error) throw error;
      return (data ?? []) as Customer[];
    },
  });
  const all = list.data ?? [];
  const tags = useMemo(() => [...new Set(all.flatMap((c) => c.tags))].sort(), [all]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all
      .filter((c) => !tag || c.tags.includes(tag))
      .filter((c) => !s || [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(s)))
      .sort((a, b) => sort === "spent" ? b.total_spent_cents - a.total_spent_cents
        : (b.last_activity_at ?? b.created_at).localeCompare(a.last_activity_at ?? a.created_at));
  }, [all, q, tag, sort]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["crm-customers", merchantId] });

  const exportCsv = () => {
    const csv = toCsv(["Name", "Email", "Phone", "Address", "Tags", "Total spent", "Last activity", "Added"],
      shown.map((c) => [c.name, c.email, c.phone, c.address, c.tags.join("; "), (c.total_spent_cents / 100).toFixed(2), c.last_activity_at ?? "", c.created_at]));
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "customers.csv"; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display font-semibold">{label}s</p>
          <Link to={crm ? "/sites/dashboard/addons/crm" : "/sites/dashboard/modules"} className="text-xs text-muted-foreground underline-offset-4 hover:underline">{crm ? "Open CRM pipeline →" : "Add CRM for a pipeline and follow-ups →"}</Link>
          <p className="text-sm text-muted-foreground">{all.length} total. Orders and job requests add people here automatically.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setAdding(true)}>Add {label.toLowerCase()}</Button>
          <Button size="sm" variant="outline" onClick={() => setImporting(true)}>Import CSV</Button>
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={!shown.length}>Export CSV</Button>
          <Button size="sm" variant="outline" onClick={() => setDupes(true)}>Find duplicates</Button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Input aria-label="Search customers" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <select aria-label="Sort" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={sort} onChange={(e) => setSort(e.target.value as "recent" | "spent")}>
          <option value="recent">Last activity</option><option value="spent">Total spent</option>
        </select>
        {tags.map((t) => (
          <button key={t} type="button" onClick={() => setTag(tag === t ? null : t)}>
            <Badge variant={tag === t ? "default" : "outline"}>{t}</Badge>
          </button>
        ))}
      </div>

      <div className="mt-5 divide-y divide-border rounded-2xl border border-border">
        {list.isLoading && <p className="p-4 text-sm text-muted-foreground">Loading…</p>}
        {!list.isLoading && !shown.length && <p className="p-4 text-sm text-muted-foreground">No {label.toLowerCase()}s yet.</p>}
        {shown.slice(0, 300).map((c) => (
          <button key={c.id} type="button" onClick={() => setOpenId(c.id)} className="flex w-full flex-wrap items-center justify-between gap-2 p-4 text-left hover:bg-muted/50">
            <div className="min-w-0">
              <p className="truncate font-medium">{c.name}</p>
              <p className="truncate text-xs text-muted-foreground">{[c.email, c.phone].filter(Boolean).join(" · ") || "No contact details"}</p>
            </div>
            <div className="flex items-center gap-3 text-sm">
              {c.tags.slice(0, 3).map((t) => <Badge key={t} variant="secondary">{t}</Badge>)}
              <span className="tabular-nums">{money(c.total_spent_cents)}</span>
              <span className="text-muted-foreground">{date(c.last_activity_at)}</span>
            </div>
          </button>
        ))}
      </div>
      {shown.length > 300 && <p className="mt-2 text-xs text-muted-foreground">Showing 300 of {shown.length}. Search to narrow down.</p>}

      <CustomerSheet merchantId={merchantId} customer={all.find((c) => c.id === openId) ?? null} onClose={() => setOpenId(null)} onChanged={refresh} />
      <AddDialog open={adding} onClose={() => setAdding(false)} merchantId={merchantId} onDone={refresh} />
      <ImportDialog open={importing} onClose={() => setImporting(false)} merchantId={merchantId} onDone={refresh} />
      <DuplicatesDialog open={dupes} onClose={() => setDupes(false)} merchantId={merchantId} customers={all} onDone={refresh} />
    </div>
  );
}

function AddDialog({ open, onClose, merchantId, onDone }: { open: boolean; onClose: () => void; merchantId: string; onDone: () => void }) {
  const [f, setF] = useState({ name: "", email: "", phone: "" });
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("merchant_customers").insert({ merchant_id: merchantId, name: f.name.trim(), email: f.email.trim() || null, phone: f.phone.trim() || null, source: "manual" });
      if (error) throw new Error(error.code === "23505" ? "A customer with that email already exists." : error.message);
    },
    onSuccess: () => { toast.success("Customer added"); setF({ name: "", email: "", phone: "" }); onDone(); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add customer</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Name" value={f.name} maxLength={200} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input placeholder="Email" type="email" value={f.email} maxLength={320} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <Input placeholder="Phone" value={f.phone} maxLength={40} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <Button className="w-full" disabled={!f.name.trim() || save.isPending} onClick={() => save.mutate()}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CustomerSheet({ merchantId, customer, onClose, onChanged }: { merchantId: string; customer: Customer | null; onClose: () => void; onChanged: () => void }) {
  const qc = useQueryClient();
  const id = customer?.id;
  const [note, setNote] = useState(""); const [newTag, setNewTag] = useState("");
  const timeline = useQuery({
    queryKey: ["crm-timeline", id], enabled: !!id,
    queryFn: async () => { const { data, error } = await supabase.rpc("crm_customer_timeline", { _customer: id! }); if (error) throw error; return data ?? []; },
  });
  const notes = useQuery({
    queryKey: ["crm-notes", id], enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("merchant_customer_notes").select("id,body,created_at").eq("customer_id", id!).order("created_at", { ascending: false });
      if (error) throw error; return data ?? [];
    },
  });
  const update = async (patch: Partial<Customer> & { archived_at?: string }) => {
    const { error } = await supabase.from("merchant_customers").update(patch).eq("id", id!);
    if (error) toast.error(error.code === "23505" ? "Another customer already uses that email." : error.message); else onChanged();
  };
  const addNote = async () => {
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("merchant_customer_notes").insert({ merchant_id: merchantId, customer_id: id!, body: note.trim(), author_id: u.user?.id });
    if (error) return toast.error(error.message);
    setNote(""); qc.invalidateQueries({ queryKey: ["crm-notes", id] });
  };
  const delNote = async (nid: string) => {
    await supabase.from("merchant_customer_notes").delete().eq("id", nid);
    qc.invalidateQueries({ queryKey: ["crm-notes", id] });
  };

  return (
    <Sheet open={!!customer} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {customer && (
          <>
            <SheetHeader><SheetTitle>{customer.name}</SheetTitle></SheetHeader>
            <div className="mt-4 space-y-6 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-border p-3"><p className="text-xs text-muted-foreground">Total spent</p><p className="font-semibold">{money(customer.total_spent_cents)}</p></div>
                <div className="rounded-2xl border border-border p-3"><p className="text-xs text-muted-foreground">Last activity</p><p className="font-semibold">{date(customer.last_activity_at)}</p></div>
              </div>
              <div className="space-y-2" key={customer.id}>
                <Input defaultValue={customer.email ?? ""} placeholder="Email" onBlur={(e) => e.target.value !== (customer.email ?? "") && update({ email: e.target.value.trim() || null })} />
                <Input defaultValue={customer.phone ?? ""} placeholder="Phone" onBlur={(e) => e.target.value !== (customer.phone ?? "") && update({ phone: e.target.value.trim() || null })} />
                <Input defaultValue={customer.address ?? ""} placeholder="Address" onBlur={(e) => e.target.value !== (customer.address ?? "") && update({ address: e.target.value.trim() || null })} />
              </div>
              <div>
                <p className="mb-2 font-medium">Tags</p>
                <div className="flex flex-wrap gap-2">
                  {customer.tags.map((t) => (
                    <button key={t} type="button" aria-label={`Remove tag ${t}`} onClick={() => update({ tags: customer.tags.filter((x) => x !== t) })}>
                      <Badge variant="secondary">{t} ×</Badge>
                    </button>
                  ))}
                </div>
                <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newTag.trim()) { update({ tags: [...customer.tags, newTag.trim()] }); setNewTag(""); } }}>
                  <Input placeholder="Add a tag, e.g. regular" value={newTag} maxLength={40} onChange={(e) => setNewTag(e.target.value)} />
                  <Button type="submit" size="sm" variant="outline">Add</Button>
                </form>
              </div>
              <div>
                <p className="mb-2 font-medium">Private notes</p>
                <Textarea value={note} maxLength={4000} placeholder="Only you can see notes." onChange={(e) => setNote(e.target.value)} />
                <Button size="sm" className="mt-2" disabled={!note.trim()} onClick={addNote}>Save note</Button>
                <ul className="mt-3 space-y-2">
                  {customer.notes && <li className="rounded-2xl bg-muted/50 p-3 whitespace-pre-wrap">{customer.notes}</li>}
                  {(notes.data ?? []).map((n) => (
                    <li key={n.id} className="rounded-2xl bg-muted/50 p-3">
                      <p className="whitespace-pre-wrap">{n.body}</p>
                      <p className="mt-1 flex justify-between text-xs text-muted-foreground">{date(n.created_at)}<button type="button" onClick={() => delNote(n.id)}>Delete</button></p>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 font-medium">History</p>
                {!timeline.data?.length && <p className="text-muted-foreground">No orders, jobs or invoices yet.</p>}
                <ul className="divide-y divide-border rounded-2xl border border-border">
                  {(timeline.data ?? []).map((t) => (
                    <li key={`${t.kind}-${t.ref_id}`} className="flex justify-between gap-2 p-3">
                      <span><span className="capitalize">{t.kind}</span> · {t.label} <span className="text-muted-foreground">({t.kind === "message" ? `${t.status} messages` : t.status?.replace(/_/g, " ")})</span></span>
                      <span className="text-right text-muted-foreground">{t.amount_cents != null && <span className="block text-foreground">{money(t.amount_cents)}</span>}{date(t.occurred_at)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button variant="outline" className="w-full" onClick={async () => {
                if (!confirm("Remove this customer from your list? Their past orders and invoices stay in your records.")) return;
                await update({ archived_at: new Date().toISOString() }); onClose();
              }}>Remove from list</Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ImportDialog({ open, onClose, merchantId, onDone }: { open: boolean; onClose: () => void; merchantId: string; onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [grid, setGrid] = useState<string[][]>([]); const [mapping, setMapping] = useState<CrmField[]>([]);
  const headers = grid[0] ?? []; const body = grid.slice(1);
  const mapped = useMemo(() => mapRows(body, mapping), [body, mapping]);
  const dups = useMemo(() => duplicateRowsInFile(mapped.rows), [mapped]);
  const run = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("crm_import_customers", { _merchant: merchantId, _rows: mapped.rows as never });
      if (error) throw new Error(error.message);
      return data as { added: number; updated: number; skipped: number };
    },
    onSuccess: (r) => { toast.success(`${r.added} added, ${r.updated} matched to existing customers`); setGrid([]); onDone(); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 2_000_000) return toast.error("Choose a file under 2 MB.");
    const g = parseCsv(await f.text());
    if (g.length < 2) return toast.error("That file has no rows.");
    if (g.length > 2001) return toast.error("Import up to 2,000 rows at a time.");
    setGrid(g); setMapping(guessMapping(g[0]));
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setGrid([]); onClose(); } }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Import customers</DialogTitle></DialogHeader>
        {!grid.length ? (
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">Upload a CSV with a header row. People with an email or phone you already have are updated, not duplicated.</p>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            <Button onClick={() => fileRef.current?.click()}>Choose CSV file</Button>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="grid gap-2 sm:grid-cols-2">
              {headers.map((h, i) => (
                <label key={i} className="flex items-center justify-between gap-2 rounded-xl border border-border p-2">
                  <span className="truncate">{h || `Column ${i + 1}`}</span>
                  <select className="rounded-md border border-input bg-background px-2 py-1" value={mapping[i]} onChange={(e) => setMapping(mapping.map((m, j) => (j === i ? (e.target.value as CrmField) : m)))}>
                    {["name", "email", "phone", "address", "tags", "skip"].map((o) => <option key={o} value={o}>{o === "skip" ? "Don't import" : o[0].toUpperCase() + o.slice(1)}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead><tr className="bg-muted/50"><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Phone</th><th className="p-2">Tags</th></tr></thead>
                <tbody>{mapped.rows.slice(0, 5).map((r, i) => (
                  <tr key={i} className="border-t border-border"><td className="p-2">{r.name}</td><td className="p-2">{r.email}</td><td className="p-2">{r.phone}</td><td className="p-2">{r.tags?.join(", ")}</td></tr>
                ))}</tbody>
              </table>
            </div>
            <p className="text-muted-foreground">
              {mapped.rows.length} ready to import{mapped.skipped ? ` · ${mapped.skipped} skipped (no name)` : ""}{dups.length ? ` · ${dups.length} look like duplicates in this file and will be combined` : ""}.
            </p>
            <Button className="w-full" disabled={!mapped.rows.length || run.isPending || !mapping.includes("name")} onClick={() => run.mutate()}>
              {mapping.includes("name") ? `Import ${mapped.rows.length}` : "Choose a Name column"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DuplicatesDialog({ open, onClose, merchantId, customers, onDone }: { open: boolean; onClose: () => void; merchantId: string; customers: Customer[]; onDone: () => void }) {
  const qc = useQueryClient();
  const pairs = useQuery({
    queryKey: ["crm-dupes", merchantId], enabled: open,
    queryFn: async () => { const { data, error } = await supabase.rpc("crm_duplicate_candidates", { _merchant: merchantId }); if (error) throw error; return data ?? []; },
  });
  const byId = (id: string) => customers.find((c) => c.id === id);
  const merge = async (keep: string, drop: string) => {
    const { error } = await supabase.rpc("crm_merge_customers", { _keep: keep, _merge: drop });
    if (error) return toast.error(error.message);
    toast.success("Merged. All history now sits on one customer.");
    qc.invalidateQueries({ queryKey: ["crm-dupes", merchantId] }); onDone();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Possible duplicates</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm">
          {pairs.isLoading && <p className="text-muted-foreground">Checking…</p>}
          {!pairs.isLoading && !pairs.data?.length && <p className="text-muted-foreground">No likely duplicates found.</p>}
          {(pairs.data ?? []).map((p) => {
            const a = byId(p.a_id); const b = byId(p.b_id); if (!a || !b) return null;
            return (
              <div key={p.a_id + p.b_id} className="rounded-2xl border border-border p-3">
                <p className="text-xs text-muted-foreground">{p.reason}</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {[a, b].map((c, i) => (
                    <div key={c.id} className="rounded-xl bg-muted/50 p-2">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{[c.email, c.phone].filter(Boolean).join(" · ")}</p>
                      <Button size="sm" variant="outline" className="mt-2" onClick={() => merge(c.id, (i ? a : b).id)}>Keep this one</Button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
