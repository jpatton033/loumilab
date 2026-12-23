import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import {
  ENTITLEMENT_LABELS,
  ENTITLEMENT_TIER,
  type EntitlementKey,
} from "@/lib/orders/entitlements";
import { trackSites } from "@/lib/tracking";
import { SITES_PLANS } from "../../../supabase/functions/_shared/sitesPlans";

interface LockedFeatureProps {
  entitlement: EntitlementKey;
  /** Optional override of the capability name. */
  label?: string;
  /** Short line describing what the capability does for this business. */
  description?: string;
  className?: string;
}

const usd = (cents: number) => { const d = cents / 100; return `$${Number.isInteger(d) ? d : d.toFixed(2)}`; };

/**
 * Capabilities a merchant's plan does not include are shown, never hidden.
 * Quiet inline state — no popups, no dark surfaces. Says which plan adds it, what that plan
 * costs and that a trial exists; everything on the current plan keeps working.
 */
const LockedFeature = ({ entitlement, label, description, className = "" }: LockedFeatureProps) => {
  const name = label ?? ENTITLEMENT_LABELS[entitlement] ?? "This feature";
  const plan = SITES_PLANS[ENTITLEMENT_TIER[entitlement] === "Pro" ? "pro" : "plus"];
  useEffect(() => { trackSites("upgrade_prompt_viewed", { feature: entitlement, plan: plan.slug }); }, [entitlement, plan.slug]);

  return (
    <div
      className={`rounded-3xl border border-dashed border-border bg-secondary/60 p-6 text-center ${className}`}
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
        <Lock size={15} />
      </span>
      <p className="mt-4 font-display text-sm font-semibold">
        {name} is part of the {plan.name} plan
      </p>
      {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {plan.name} is {usd(plan.monthlyPriceCents)} a month, or {usd(plan.annualPriceCents / 12)} a month billed yearly. It also raises your limits to{" "}
        {plan.limits.customPages == null ? "unlimited pages" : `${plan.limits.customPages} pages`} and {plan.limits.products.toLocaleString()} products.
        If your business hasn't used its trial, you can try it free for 7 days with no card.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
        <Link to="/sites/dashboard?tab=payments" onClick={() => trackSites("upgrade_requested", { feature: entitlement, plan: plan.slug })}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
          See {plan.name} and trial options
        </Link>
        <Link to="/sites/pricing" className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground hover:text-foreground hover:underline">
          Compare plans
        </Link>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Everything on your current plan keeps working.</p>
    </div>
  );
};

export default LockedFeature;
