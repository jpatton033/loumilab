/** Shapes the staff-only Sites funnel counts into stages with step-to-step rates. Pure, so the counting rules are testable. */
export interface RawFunnels {
  browsing: { visitors: number; continued: number; designs: number; creation: number; signup: number; pricing: number } | null;
  sources: string[];
  records: { accounts: number; sites_created: number; sites_published: number; trials_started: number; checkouts_started: number; checkouts_completed: number; first_payments: number; revenue_cents: number };
  now: { free_accounts: number; websites: number; published: number; active_trials: number; paying: number };
}
export interface Stage {
  label: string; n: number;
  /** Share of the previous stage that reached this one; null when the previous stage is empty or this stage can be reached another way. */
  fromPrevious: number | null;
  /** Share of the previous stage that did not get here. Never a reason, only a count. */
  dropped: number | null;
  /** Counted from real account, website or payment records rather than page visits. */
  verified?: boolean;
  /** People can reach this stage without the one above (a direct link, the dashboard), so no rate is shown. */
  optional?: boolean;
}

const stages = (rows: Omit<Stage, "fromPrevious" | "dropped">[]): Stage[] => {
  let prev: number | null = null;
  return rows.map((r) => {
    // A stage larger than the one before it was reached by another path: showing a rate above 100% would mislead.
    const comparable = !r.optional && prev != null && prev > 0 && r.n <= prev;
    const fromPrevious = comparable ? r.n / prev! : null;
    if (!r.optional) prev = r.n;
    return { ...r, fromPrevious, dropped: fromPrevious == null ? null : 1 - fromPrevious };
  });
};

export function creationFunnel(r: RawFunnels): Stage[] {
  const b = r.browsing ?? { visitors: 0, continued: 0, designs: 0, creation: 0, signup: 0, pricing: 0 };
  return stages([
    { label: "Sites page visitors", n: b.visitors },
    { label: "Went on to another page", n: b.continued },
    { label: "Viewed or previewed designs", n: b.designs, optional: true },
    { label: "Opened site creation", n: b.creation },
    { label: "Opened sign-up", n: b.signup },
    { label: "Accounts registered", n: r.records.accounts, verified: true },
    { label: "Websites created", n: r.records.sites_created, verified: true },
    { label: "Websites published", n: r.records.sites_published, verified: true },
  ]);
}

/** A free trial is its own stage and never counts as a payment. */
export function paidFunnel(r: RawFunnels): Stage[] {
  return stages([
    { label: "Pricing page visits", n: r.browsing?.pricing ?? 0 },
    { label: "Trials started (not paying)", n: r.records.trials_started, verified: true, optional: true },
    { label: "Checkouts started", n: r.records.checkouts_started, verified: true, optional: true },
    { label: "Checkouts completed", n: r.records.checkouts_completed, verified: true },
    { label: "First successful payments", n: r.records.first_payments, verified: true },
  ]);
}
