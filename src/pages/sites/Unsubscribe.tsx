import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";

const UUID = /^[0-9a-f-]{36}$/i;
export default function Unsubscribe() {
  const { token = "" } = useParams();
  const q = useQuery({ queryKey: ["unsub", token], enabled: UUID.test(token), retry: false, queryFn: async () => {
    const { data, error } = await supabase.rpc("marketing_unsubscribe", { _token: token }); if (error) throw error; return data as boolean;
  } });
  const msg = !UUID.test(token) || q.data === false ? "This unsubscribe link isn't valid." : q.isLoading ? "Unsubscribing…" : q.error ? "Something went wrong. Try the link again." : "You're unsubscribed. You won't get more emails from this list.";
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5">
      <SEOHead title="Unsubscribe" description="Email preferences." path="/sites/unsubscribe" noindex />
      <div className="max-w-md rounded-3xl border border-border bg-card p-8"><h1 className="font-hero text-3xl font-semibold">Email updates.</h1><p className="mt-4 text-muted-foreground">{msg}</p></div>
    </main>
  );
}
