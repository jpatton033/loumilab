/**
 * Sites premium trials and annual billing rules. Pure module shared by the
 * site, the orders-billing function and tests.
 */
import { SITES_PLANS, type SitesPlanSlug } from "./sitesPlans.ts";

export const TRIAL_DAYS = 7;
export const ANNUAL_DISCOUNT_PCT = 20;
const DAY = 24 * 60 * 60 * 1000;

export type TrialPlan = "plus" | "pro";
/** Database slugs behind the public plan names. */
export const TRIAL_DB_SLUG: Record<TrialPlan, string> = { plus: "starter", pro: "business" };

export const trialEndsAt = (start: Date, days = TRIAL_DAYS) => new Date(start.getTime() + days * DAY);

/** Whole days left, rounded up; 0 once the trial has ended. */
export const trialDaysLeft = (endsAt: Date, now: Date) =>
  Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / DAY));

export type TrialRefusal = "already_trialed" | "paid_plan" | "not_found";

/**
 * One trial per business and per account, ever. Switching Plus ↔ Pro never
 * restarts it, and a business already paying for a plan can't take one.
 */
export function trialEligibility(input: {
  businessHasTrial: boolean;
  accountHasTrial: boolean;
  hasPaidSubscription: boolean;
}): { ok: true } | { ok: false; reason: TrialRefusal } {
  if (input.hasPaidSubscription) return { ok: false, reason: "paid_plan" };
  if (input.businessHasTrial || input.accountHasTrial) return { ok: false, reason: "already_trialed" };
  return { ok: true };
}

export const annualSavingsCents = (plan: SitesPlanSlug) =>
  SITES_PLANS[plan].monthlyPriceCents * 12 - SITES_PLANS[plan].annualPriceCents;

export const annualMonthlyEquivalentCents = (plan: SitesPlanSlug) =>
  Math.round(SITES_PLANS[plan].annualPriceCents / 12);

/** Normalized monthly recurring revenue: a yearly payment counts as 1/12 a month. */
export const normalizedMrrCents = (amountCents: number, interval: "month" | "year") =>
  interval === "year" ? Math.round(amountCents / 12) : amountCents;

/** Trial emails: day 1 welcome, day 4 discovery, day 6 ending soon, day 7 ended. */
export const TRIAL_EMAILS = [
  { template: "sites-trial-welcome", day: 0 },
  { template: "sites-trial-discover", day: 3 },
  { template: "sites-trial-ending", day: 5 },
  { template: "sites-trial-ended", day: 7 },
] as const;

export const trialEmailSchedule = (start: Date, endsAt: Date) =>
  TRIAL_EMAILS.map((e) => ({
    template: e.template,
    sendAt: e.day === 7 ? endsAt : new Date(start.getTime() + e.day * DAY),
  }));
