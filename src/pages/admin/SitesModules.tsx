import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import AdminShell from "@/components/admin/AdminShell";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { SITES_MODULES, type SitesModuleKey } from "@/lib/sites/modules";

type Usage = { module_key: string; status: string; enabled_count: number };

export default function SitesModules() {
  const [rows, setRows] = useState<Usage[]>([]);
  const [merchant, setMerchant] = useState("");
  const [module, setModule] = useState<SitesModuleKey>("commerce");
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("sites_admin_module_usage");
    if (error) toast.error(error.message); else setRows((data ?? []) as Usage[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (key: string, status: string) => {
    const { error } = await supabase.rpc("sites_admin_set_catalog", { _module: key, _status: status });
    if (error) toast.error(error.message); else { toast.success("Availability updated"); load(); }
  };
  const setForMerchant = async (enabled: boolean) => {
    const { error } = await supabase.rpc("sites_admin_set_module", { _merchant: merchant.trim(), _module: module, _enabled: enabled, _reason: reason });
    if (error) toast.error(error.message); else { toast.success(enabled ? "Module restored" : "Module paused"); setReason(""); load(); }
  };

  return (
    <AdminShell title="Sites · Modules" description="Module availability across Loumilab Sites and per-business controls. Every change is recorded in the audit log.">
      <SEOHead title="Sites modules — Admin" description="Admin" path="/admin/sites-modules" noindex />
      <Table>
        <TableHeader><TableRow><TableHead>Module</TableHead><TableHead>Status</TableHead><TableHead>Businesses using</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>
          {SITES_MODULES.map((m) => {
            const r = rows.find((x) => x.module_key === m.key);
            return (
              <TableRow key={m.key}>
                <TableCell className="font-medium">{m.name}</TableCell>
                <TableCell>{r?.status === "available" ? "Available" : "Coming soon"}</TableCell>
                <TableCell>{r?.enabled_count ?? 0}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => setStatus(m.key, r?.status === "available" ? "coming_soon" : "available")}>
                    {r?.status === "available" ? "Mark coming soon" : "Make available"}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p className="mt-2 text-xs text-muted-foreground">Only make a module available once its tools are actually built.</p>

      <section className="mt-10 max-w-xl space-y-3 rounded-3xl border border-border p-6">
        <h2 className="font-hero text-lg font-semibold">One business.</h2>
        <Input aria-label="Business ID" placeholder="Business (merchant) ID" value={merchant} onChange={(e) => setMerchant(e.target.value)} />
        <select aria-label="Module" value={module} onChange={(e) => setModule(e.target.value as SitesModuleKey)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          {SITES_MODULES.map((m) => <option key={m.key} value={m.key}>{m.name}</option>)}
        </select>
        <Input aria-label="Reason" placeholder="Reason (required, shown to the business)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex gap-2">
          <Button variant="destructive" disabled={!merchant || !reason} onClick={() => setForMerchant(false)}>Pause module</Button>
          <Button variant="outline" disabled={!merchant || !reason} onClick={() => setForMerchant(true)}>Restore</Button>
        </div>
      </section>
    </AdminShell>
  );
}
