import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { CUSTOM_CONTEXTS, customHref } from "@/data/customSolutions";
import { trackCustom } from "@/lib/tracking";

const EMPTY = { problem: "", needed: "", current_process: "", existing_software: "", desired_outcome: "" };

/** Module Center entry: free feature suggestions vs. separately scoped custom development. */
const FeatureRequest = () => {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const c = CUSTOM_CONTEXTS.module_center;
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.problem.trim().length < 3) { toast.error("Tell us the problem you're running into."); return; }
    setBusy(true);
    const { data: auth } = await supabase.auth.getUser();
    const { error } = await supabase.from("feature_requests").insert({
      user_id: auth.user?.id,
      source_module: "module_center",
      problem: f.problem.trim(),
      needed: f.needed.trim() || null,
      current_process: f.current_process.trim() || null,
      existing_software: f.existing_software.trim() || null,
      desired_outcome: f.desired_outcome.trim() || null,
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("Rate limit") ? error.message : "Couldn't send your suggestion. Please try again."); return; }
    trackCustom("feature_request_submitted", { source: "module_center", product: "sites" });
    toast.success("Thanks — your suggestion reached the Loumilab team.");
    setF(EMPTY); setOpen(false);
  };

  return (
    <section className="mt-14 rounded-3xl border border-border bg-card p-6" aria-labelledby="missing-title">
      <h2 id="missing-title" className="font-hero text-xl font-semibold">{c.title}</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{c.body}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <Button variant="outline" className="rounded-full" onClick={() => setOpen((v) => !v)} aria-expanded={open}>Request a feature</Button>
          <p className="mt-2 text-xs text-muted-foreground">A free suggestion that could help many businesses. Never billed.</p>
        </div>
        <div>
          <Button asChild className="rounded-full"><Link to={customHref("module_center")} onClick={() => trackCustom("custom_solutions_cta_clicked", { source: "module_center", product: "sites" })}>Request custom development</Link></Button>
          <p className="mt-2 text-xs text-muted-foreground">Something specific to your business, scoped and quoted separately.</p>
        </div>
      </div>
      {open && (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><Label>The problem you're experiencing *<Textarea className="mt-2" required maxLength={4000} value={f.problem} onChange={set("problem")} /></Label></div>
          <div><Label>What you need it to do<Textarea className="mt-2" maxLength={4000} value={f.needed} onChange={set("needed")} /></Label></div>
          <div><Label>How you handle it today<Textarea className="mt-2" maxLength={4000} value={f.current_process} onChange={set("current_process")} /></Label></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Software you use for it<Input className="mt-2" maxLength={2000} value={f.existing_software} onChange={set("existing_software")} /></Label></div>
            <div><Label>Desired outcome<Input className="mt-2" maxLength={4000} value={f.desired_outcome} onChange={set("desired_outcome")} /></Label></div>
          </div>
          <p className="text-xs text-muted-foreground">Please don't include customer details or passwords.</p>
          <Button type="submit" disabled={busy} className="rounded-full">Send suggestion</Button>
        </form>
      )}
    </section>
  );
};

export default FeatureRequest;
