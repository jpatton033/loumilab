import type { Collector, ListItem, Row } from "../types.ts";
import { formatInt, formatWhen, metric } from "../util.ts";

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  plus: "Plus",
  pro: "Pro",
  launch: "Free",
  starter: "Plus",
  business: "Pro",
  custom: "Custom",
};

const PAYOUT_LABELS: Record<string, string> = {
  not_started: "Not started",
  onboarding: "Onboarding",
  pending_verification: "Pending verification",
  restricted: "Restricted",
  payout_enabled: "Payout enabled",
  disabled: "Disabled",
};

/** Merchant roster, plan mix and verification state — all live data today. */
export const merchantsCollector: Collector = {
  key: "merchants",
  title: "Merchants",
  module: "orders",
  async collect(ctx) {
    const { db, window, previous, settings } = ctx;

    const startIso = window.start.toISOString();
    const endIso = window.end.toISOString();
    const [{ data: all }, { data: accounts }, { data: storefronts }, { data: newProfiles }, { data: newTrials }, { data: newPlanPayments }] = await Promise.all([
      db.from("merchants").select("id, business_name, plan_slug, accepting_orders, created_at"),
      db
        .from("merchant_stripe_accounts")
        .select("merchant_id, payout_status, requirements_due, requirements_disabled_reason, livemode, updated_at"),
      db.from("merchant_storefronts").select("merchant_id, is_published, slug"),
      db.from("profiles").select("id").gte("created_at", startIso).lt("created_at", endIso),
      db.from("sites_trials").select("id, plan_slug").gte("created_at", startIso).lt("created_at", endIso),
      db.from("sites_plan_payments").select("id, amount_cents").gte("created_at", startIso).lt("created_at", endIso),
    ]);

    // A "live" merchant means a published storefront that is accepting orders.
    // This definition is shared with the Super Admin dashboard
    // (src/lib/admin/queries.ts) so both surfaces always agree.
    const storefrontList = (storefronts ?? []) as { merchant_id: string; is_published: boolean; slug?: string | null }[];
    const publishedMerchantIds = new Set(storefrontList.filter((s) => s.is_published).map((s) => s.merchant_id));
    const slugByMerchant = new Map(storefrontList.map((s) => [s.merchant_id, s.slug ?? null]));

    const merchants = all ?? [];
    const stripeAccounts = accounts ?? [];
    const profilesCount = (newProfiles ?? []).length;
    const trialsCount = (newTrials ?? []).length;
    const planPaymentsCount = (newPlanPayments ?? []).length;

    const inWindow = merchants.filter(
      (m: { created_at: string }) =>
        new Date(m.created_at) >= window.start && new Date(m.created_at) < window.end,
    );
    const inPrevious = merchants.filter(
      (m: { created_at: string }) =>
        new Date(m.created_at) >= previous.start && new Date(m.created_at) < previous.end,
    );

    const planCounts = new Map<string, number>();
    for (const m of merchants) planCounts.set(m.plan_slug, (planCounts.get(m.plan_slug) ?? 0) + 1);

    const payoutCounts = new Map<string, number>();
    for (const a of stripeAccounts) payoutCounts.set(a.payout_status, (payoutCounts.get(a.payout_status) ?? 0) + 1);

    const nameById = new Map(merchants.map((m: { id: string; business_name: string }) => [m.id, m.business_name]));

    const live = merchants.filter(
      (m: { id: string; accepting_orders: boolean }) => m.accepting_orders && publishedMerchantIds.has(m.id),
    );

    const rows: Row[] = [
      { label: "Live Sites (published and accepting orders)", value: formatInt(live.length) },
      { label: "Total Sites accounts", value: formatInt(merchants.length) },
      { label: "Still finishing setup", value: formatInt(merchants.length - live.length) },
      { label: "New Sites sign-ups", value: formatInt(inWindow.length) },
      { label: "New user accounts", value: formatInt(profilesCount) },
      { label: "New Sites trials", value: formatInt(trialsCount) },
      { label: "Paid plan upgrades / payments", value: formatInt(planPaymentsCount) },
      { label: "Accepting orders", value: formatInt(merchants.filter((m: { accepting_orders: boolean }) => m.accepting_orders).length) },
      { label: "Payments set up", value: formatInt(stripeAccounts.length) },
    ];

    for (const [slug, count] of [...planCounts.entries()].sort()) {
      rows.push({ label: `Plan — ${PLAN_LABELS[slug] ?? slug}`, value: formatInt(count) });
    }
    for (const [status, count] of [...payoutCounts.entries()].sort()) {
      rows.push({ label: `Payouts — ${PAYOUT_LABELS[status] ?? status}`, value: formatInt(count) });
    }

    // Merchants that genuinely need Loumilab attention.
    const needsAttention = stripeAccounts.filter(
      (a: { payout_status: string }) =>
        a.payout_status === "restricted" || a.payout_status === "disabled" || a.payout_status === "pending_verification",
    );

    const signupItems: ListItem[] = inWindow.slice(0, 8).map((m: {
      id: string;
      business_name: string;
      plan_slug: string;
      created_at: string;
    }) => {
      const published = publishedMerchantIds.has(m.id);
      const slug = slugByMerchant.get(m.id);
      return {
        title: m.business_name || slug || "New Sites account",
        meta: `New Sites sign-up · ${PLAN_LABELS[m.plan_slug] ?? m.plan_slug} · ${published ? "Published" : "Draft"}`,
        detail: [slug ? `${slug}.loumilab.com` : null, `Signed up ${formatWhen(m.created_at, settings.timezone)}`].filter(Boolean).join(" · "),
        linkPath: "/admin/orders",
        linkLabel: "View merchant",
      };
    });

    const items: ListItem[] = [
      ...signupItems,
      ...needsAttention.slice(0, 8).map((a: {
        merchant_id: string;
        payout_status: string;
        requirements_disabled_reason: string | null;
        updated_at: string;
      }) => ({
        title: nameById.get(a.merchant_id) ?? "Merchant",
        meta: PAYOUT_LABELS[a.payout_status] ?? a.payout_status,
        detail: a.requirements_disabled_reason
          ? `Stripe reason: ${a.requirements_disabled_reason}`
          : `Last updated ${formatWhen(a.updated_at, settings.timezone)}`,
        linkPath: "/admin/orders",
        linkLabel: "View merchant",
        severity: (a.payout_status === "disabled" ? "important" : "review") as ListItem["severity"],
      })),
    ];

    for (const a of needsAttention) {
      if (a.payout_status === "disabled" || a.payout_status === "restricted") {
        ctx.actions.push({
          severity: a.payout_status === "disabled" ? "critical" : "important",
          title: `${nameById.get(a.merchant_id) ?? "A merchant"} cannot receive payouts`,
          detail: a.requirements_disabled_reason ?? "Stripe has restricted this connected account.",
          system: "Loumilab Sites — Payouts",
          detectedAt: a.updated_at,
          recommendedAction: "Review the merchant's Stripe requirements and contact them to finish verification.",
          linkPath: "/admin/orders",
        });
      }
    }

    if (inWindow.length > 0) {
      ctx.changes.push({
        direction: "up",
        text: `${inWindow.length} new Sites sign-up${inWindow.length === 1 ? "" : "s"}`,
      });
    }
    if (trialsCount > 0) {
      ctx.changes.push({ direction: "up", text: `${trialsCount} new Sites trial${trialsCount === 1 ? "" : "s"} started` });
    }
    if (planPaymentsCount > 0) {
      ctx.changes.push({ direction: "up", text: `${planPaymentsCount} paid Sites plan payment${planPaymentsCount === 1 ? "" : "s"}` });
    }

    const verifying = payoutCounts.get("pending_verification") ?? 0;
    if (verifying > 0) {
      ctx.watch.push(
        `${verifying} merchant${verifying === 1 ? "" : "s"} still awaiting Stripe verification — they cannot accept orders until payouts are enabled.`,
      );
    }

    return {
      key: "merchants",
      title: "Sites Sign-ups & Merchants",
      status: "live",
      metrics: [
        metric("Live Sites", formatInt(live.length)),
        metric("Total Sites", formatInt(merchants.length)),
        metric("New Sites sign-ups", formatInt(inWindow.length), {
          current: inWindow.length,
          previous: inPrevious.length,
        }),
        metric("Verification issues", formatInt(needsAttention.length), { positiveIsGood: false }),
      ],
      rows,
      items,
      emptyLine:
        merchants.length === 0
          ? "No merchants have registered yet."
          : items.length === 0
            ? "No merchant verification or payout issues."
            : undefined,
      linkPath: "/admin/orders",
      linkLabel: "View merchants",
      note: "Plan upgrades, downgrades and cancellations are reported in the Subscriptions section.",
    };
  },
};
