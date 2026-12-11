import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatMoneyCents } from "@/lib/orders/plans";

interface Report {
  plus_trials: number; pro_trials: number; active_trials: number; converted: number;
  returned_to_free: number; monthly_subs: number; annual_subs: number; mrr_cents: number; arr_cents: number;
}

/** Staff-only trial and subscription summary. Yearly plans count as 1/12 per month in MRR. */
const TrialReportPanel = () => {
  const { data } = useQuery({
    queryKey: ["admin", "sites-trial-report"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sites_trial_report");
      if (error) throw error;
      return data as unknown as Report;
    },
  });
  if (!data) return null;
  const ended = data.converted + data.returned_to_free;
  const rate = (n: number) => (ended ? `${Math.round((n / ended) * 100)}%` : "—");
  const cells: [string, string][] = [
    ["Plus trials", String(data.plus_trials)],
    ["Pro trials", String(data.pro_trials)],
    ["Active trials", String(data.active_trials)],
    ["Trial → paid", rate(data.converted)],
    ["Trial → Free", rate(data.returned_to_free)],
    ["Monthly / yearly", `${data.monthly_subs} / ${data.annual_subs}`],
    ["Normalized MRR", formatMoneyCents(data.mrr_cents)],
    ["ARR", formatMoneyCents(data.arr_cents)],
  ];
  return (
    <section className="mb-6 rounded-3xl border border-border bg-card p-6">
      <h2 className="font-display text-lg font-semibold">Trials & subscriptions</h2>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {cells.map(([k, v]) => (
          <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-1 text-xl font-semibold">{v}</dd></div>
        ))}
      </dl>
    </section>
  );
};
export default TrialReportPanel;
