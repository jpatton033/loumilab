/**
 * Fixed-plan statistics for Sites experiments. Pure functions: the dashboard and tests share them.
 * The plan (baseline, smallest lift worth detecting, sample size) is set before the test starts,
 * and significance is evaluated only once that sample and the minimum run time are both reached.
 */
export const Z_ALPHA_95 = 1.959964; // two-sided 95% confidence
export const Z_POWER_80 = 0.841621; // 80% power

/** Visitors needed per version to detect a relative lift of `mdeRelative` over `baseline`. Null when inputs are unusable. */
export function sampleSizePerVariant(baseline: number, mdeRelative: number, za = Z_ALPHA_95, zb = Z_POWER_80): number | null {
  const p1 = baseline, p2 = baseline * (1 + mdeRelative);
  if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1) || p1 === p2) return null;
  const pbar = (p1 + p2) / 2;
  const n = (za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2;
  return Math.ceil(n);
}

/** Days until both versions reach the planned sample at the given eligible visitors per day. */
export const daysToTarget = (targetPerVariant: number, eligiblePerDay: number): number | null =>
  eligiblePerDay > 0 ? Math.ceil((2 * targetPerVariant) / eligiblePerDay) : null;

const erf = (x: number) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};
export const normalCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

export interface ProportionTest { rateA: number; rateB: number; relative: number | null; z: number | null; p: number | null }
/** Two-sided two-proportion z-test (pooled). `relative` is B against A. */
export function twoProportionTest(xa: number, na: number, xb: number, nb: number): ProportionTest {
  const rateA = na > 0 ? xa / na : 0, rateB = nb > 0 ? xb / nb : 0;
  const relative = rateA > 0 ? (rateB - rateA) / rateA : null;
  if (na <= 0 || nb <= 0) return { rateA, rateB, relative, z: null, p: null };
  const pooled = (xa + xb) / (na + nb);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / na + 1 / nb));
  if (!(se > 0)) return { rateA, rateB, relative, z: null, p: null };
  const z = (rateB - rateA) / se;
  return { rateA, rateB, relative, z, p: 2 * (1 - normalCdf(Math.abs(z))) };
}

export type ExperimentStatusLabel =
  | "Not started" | "Collecting data" | "Insufficient data" | "Directional improvement"
  | "Statistically significant" | "Completed" | "Paused";

export interface StatusInput {
  status: "draft" | "running" | "paused" | "completed";
  days: number; minDays: number;
  nA: number; nB: number; target: number | null;
  xA: number; xB: number; // primary metric: websites created
}
export interface StatusResult { label: ExperimentStatusLabel; planReached: boolean; significant: boolean; leader: "a" | "b" | null; note: string }

/** The one rule that decides what the dashboard may claim. A result is never called significant before the plan is reached. */
export function experimentStatus(i: StatusInput): StatusResult {
  const t = twoProportionTest(i.xA, i.nA, i.xB, i.nB);
  const planReached = i.target != null && Math.min(i.nA, i.nB) >= i.target && i.days >= i.minDays;
  const significant = planReached && t.p != null && t.p < 0.05;
  const leader: "a" | "b" | null = t.rateA === t.rateB ? null : t.rateB > t.rateA ? "b" : "a";
  const base: Pick<StatusResult, "planReached" | "significant" | "leader"> = { planReached, significant, leader: significant ? leader : null };
  if (i.status === "draft") return { ...base, label: "Not started", note: "The test has not been started." };
  if (i.status === "paused") return { ...base, label: "Paused", note: "No new visitors are being enrolled." };
  if (i.status === "completed") {
    return { ...base, label: "Completed", note: significant ? "Ended with a statistically significant difference." : planReached ? "Ended inconclusive: the planned sample showed no significant difference." : "Ended before the planned sample was reached: inconclusive." };
  }
  if (planReached) {
    return significant
      ? { ...base, label: "Statistically significant", note: "The planned sample and run time are reached and the difference passes a 95% confidence test." }
      : { ...base, label: "Insufficient data", note: "Inconclusive: the planned sample is reached and the difference is not statistically significant." };
  }
  if (i.days < i.minDays) return { ...base, label: "Collecting data", note: `Before the ${i.minDays}-day checkpoint. No conclusion yet.` };
  const directional = i.xA + i.xB >= 20 && t.relative != null && Math.abs(t.relative) >= 0.1;
  return directional
    ? { ...base, leader, label: "Directional improvement", note: "An early lean, not a result: the planned sample has not been reached." }
    : { ...base, label: "Insufficient data", note: "Past the checkpoint, but the planned sample has not been reached." };
}
