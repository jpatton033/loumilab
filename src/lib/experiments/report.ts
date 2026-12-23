/** Shapes the staff-only experiment report into side-by-side rows. Pure, so the counting rules are testable. */
export type Variant = "a" | "b";
export interface RawReport {
  verified: Partial<Record<Variant, Record<string, number>>>;
  events: { variant: Variant; event: string; n: number }[];
  fallbacks: { variant: Variant; reason: string; n: number }[];
  perf: { variant: Variant; event: string; n: number; avg: number; p50: number; p75: number }[];
  first_assigned: string | null;
  options: { countries: string[]; browsers: string[]; sources: string[]; campaigns: string[] };
}
export interface VariantTotals {
  assigned: number; measured: number; videoPlays: number; fallbacks: number; videoFailed: number;
  ctaClicks: number; designsViewed: number; builderStarts: number; signupStarted: number; registered: number;
  sitesCreated: number; sitesPublished: number; pricingViewed: number; planSelected: number;
  /** Trials are their own figure and never add to paying customers. */
  trials: number; checkoutsStarted: number; checkoutsCompleted: number; subscriptionsActive: number;
  /** Paying customers: at least one real payment above zero. */
  paying: number; revenueCents: number; jsErrors: number; leftWithoutAction: number;
}

export function variantTotals(r: RawReport, v: Variant): VariantTotals {
  const ev = (name: string) => r.events.find((e) => e.variant === v && e.event === name)?.n ?? 0;
  const ver = r.verified[v] ?? {};
  const n = (k: string) => Number(ver[k] ?? 0);
  const measured = ev("hero_viewed");
  return {
    assigned: n("assigned"), measured, videoPlays: ev("video_started"), fallbacks: ev("video_fallback"), videoFailed: ev("video_failed"),
    ctaClicks: ev("cta_clicked"), designsViewed: ev("designs_viewed"), builderStarts: ev("builder_started"), signupStarted: ev("signup_started"),
    registered: n("registered"), sitesCreated: n("sites_created"), sitesPublished: n("sites_published"),
    pricingViewed: ev("pricing_viewed"), planSelected: ev("plan_selected"), trials: n("trials"),
    checkoutsStarted: ev("checkout_started"), checkoutsCompleted: n("checkouts_completed"), subscriptionsActive: n("subscriptions_active"),
    paying: n("paying"), revenueCents: n("revenue_cents"), jsErrors: ev("js_error"),
    leftWithoutAction: Math.max(0, measured - n("engaged")),
  };
}

export const rate = (x: number, n: number): number | null => (n > 0 ? x / n : null);
/** B against A, as a fraction (0.25 = 25% higher). Null when A has nothing to compare with. */
export const relativeDiff = (a: number | null, b: number | null): number | null => (a && b != null ? (b - a) / a : null);
export const pct = (v: number | null, digits = 1) => (v == null ? "—" : `${(v * 100).toFixed(digits)}%`);
export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
