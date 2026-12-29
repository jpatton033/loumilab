import { useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HOME_PLAN_FEATURES } from "@/data/orders/homepage";
import { trackSites } from "@/lib/tracking";
import { cn } from "@/lib/utils";
import { SITES_PLANS, type SitesPlanSlug } from "../../../../supabase/functions/_shared/sitesPlans";

/** Who each plan is for. Prices and limits come from the shared plan catalog, never typed here. */
const PLANS: { slug: SitesPlanSlug; features: keyof typeof HOME_PLAN_FEATURES; need: string }[] = [
  { slug: "free", features: "launch", need: "Establish your online presence." },
  { slug: "plus", features: "starter", need: "Expand your website and business capabilities." },
  { slug: "pro", features: "business", need: "Access advanced functionality and greater flexibility." },
];
const usd = (cents: number) => { const d = cents / 100; return `$${Number.isInteger(d) ? d : d.toFixed(2)}`; };

/** Plans on the Sites page. A plan button carries the plan and billing choice into site creation. */
export default function HomePlans() {
  const [yearly, setYearly] = useState(false);
  const billing = yearly ? "year" : "month";
  return (
    <div>
      <div className="inline-flex rounded-full border border-border p-1" role="group" aria-label="Billing frequency">
        {([[false, "Monthly"], [true, "Yearly · save 20%"]] as const).map(([v, label]) => (
          <button key={label} type="button" aria-pressed={yearly === v}
            onClick={() => { setYearly(v); trackSites("billing_frequency_selected", { frequency: v ? "year" : "month", from: "homepage" }); }}
            className={cn("min-h-11 rounded-full px-5 text-sm font-semibold", yearly === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>{label}</button>
        ))}
      </div>
      <div className="mt-6 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
        {PLANS.map(({ slug, features, need }) => {
          const p = SITES_PLANS[slug];
          const paid = p.monthlyPriceCents > 0;
          const to = paid ? `/sites/get-started?trial=${slug}&billing=${billing}` : "/sites/get-started?plan=free";
          return (
            <div key={slug} className="flex flex-col bg-background p-6 max-md:p-5 sm:p-7">
              <p className="font-hero text-xl font-semibold">{p.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{need}</p>
              <p className="mt-4 max-md:mt-3"><span className="font-hero text-5xl font-bold tracking-tight max-md:text-4xl">{usd(paid && yearly ? p.annualPriceCents / 12 : p.monthlyPriceCents)}</span><span className="ml-1 text-sm text-muted-foreground">/month</span></p>
              <p className="mt-1 min-h-5 text-sm text-muted-foreground">
                {!paid ? "Free for as long as you like." : yearly ? `${usd(p.annualPriceCents)} billed once a year. Saves ${usd(p.monthlyPriceCents * 12 - p.annualPriceCents)}.` : `Or ${usd(p.annualPriceCents / 12)}/month billed yearly.`}
              </p>
              <Button asChild size="lg" variant={slug === "plus" ? "default" : "outline"} className="mt-5 w-full rounded-full max-md:mt-4">
                <Link data-primary-cta to={to} onClick={() => trackSites("plan_selected", { plan: slug, billing, from: "homepage" })}>{paid ? `Try ${p.name} free` : "Start for free"}</Link>
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">{paid ? `Free for 7 days, no card. After that you return to Free unless you subscribe.` : "No credit card required."}</p>
              <ul className="mt-6 space-y-2 border-t border-border pt-5 text-sm max-md:mt-4 max-md:pt-4">
                {/* Phones show the first three points; Compare plans has the rest */}
                {HOME_PLAN_FEATURES[features].map((f, i) => (
                  <li key={f.t} className={cn("flex items-start gap-2", i >= 3 && "max-md:hidden")}><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span className={f.soon ? "text-muted-foreground" : ""}>{f.t}{f.soon && <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide">Coming soon</span>}</span></li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
