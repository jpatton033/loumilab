import { useState } from "react";
import { useParams } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

export default function Subscribe() {
  const { slug = "" } = useParams();
  const [email, setEmail] = useState(""); const [name, setName] = useState(""); const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done" | string>("idle");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setState("busy");
    const { data, error } = await supabase.rpc("marketing_subscribe", { _slug: slug, _email: email, _name: name, _consent: consent });
    const r = data as { ok: boolean; error?: string } | null;
    setState(error ? "Something went wrong. Try again." : r?.ok ? "done" : r?.error ?? "Something went wrong.");
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5">
      <SEOHead title="Sign up for updates" description="Get updates by email." path={`/orders/subscribe/${slug}`} noindex />
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8">
        <h1 className="font-hero text-3xl font-semibold">Get updates.</h1>
        {state === "done" ? <p className="mt-4 text-muted-foreground">You're on the list. Every email includes an unsubscribe link.</p> : (
          <form onSubmit={submit} className="mt-6 space-y-3">
            <Input type="email" required placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} />
            <Input placeholder="Name (optional)" aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
            <label className="flex items-start gap-2 text-sm text-muted-foreground"><Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} aria-label="I agree to receive email updates" className="mt-0.5" />I agree to receive email updates. I can unsubscribe anytime.</label>
            {state !== "idle" && state !== "busy" && <p className="text-sm text-destructive" role="alert">{state}</p>}
            <Button type="submit" className="w-full" disabled={!consent || state === "busy"}>Sign up</Button>
          </form>
        )}
      </div>
    </main>
  );
}
