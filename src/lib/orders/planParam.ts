/** Plan and billing choices carried in a link into site creation (pricing buttons, plan cards). Pure. */
const PLAN_ALIASES: Record<string, string> = { free: "launch", launch: "launch", plus: "starter", starter: "starter", pro: "business", business: "business" };

/** The plan a link asked for: `?plan=` (any plan) or `?trial=` (Plus or Pro). Null when the link names none. */
export function planSlugFromParams(params: URLSearchParams): string | null {
  const trial = params.get("trial");
  if (trial === "plus" || trial === "pro") return PLAN_ALIASES[trial];
  return PLAN_ALIASES[(params.get("plan") ?? "").toLowerCase()] ?? null;
}

/** Billing in the link wins, then what the visitor chose earlier, then yearly. */
export function billingFromParams(params: URLSearchParams, saved?: string | null): "month" | "year" {
  const b = params.get("billing");
  if (b === "month" || b === "year") return b;
  return saved === "month" ? "month" : "year";
}
