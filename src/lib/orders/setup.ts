import { customerHost, customerHref, customerShareUrl } from "@/lib/siteAddress";
import { useQuery } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePayoutStatus } from "@/lib/orders/connect";


/**
 * One source of truth for "how far along is this merchant?".
 *
 * The onboarding wizard, the dashboard setup card and the publish control all
 * read from here, so a merchant never sees two different answers. Publishing
 * requirements are also enforced in the database, this is the friendly mirror.
 */

export type StorefrontStatus = "setup" | "ready" | "published" | "paused" | "restricted";

/** The address customers use. Always canonical, so a shared link never breaks. */
export const STORE_ORIGIN = "https://loumilab.com";

/** In-app route for the storefront (preview or live). */
export const storePath = (slug: string) => customerHref("store", slug);

/** Full, shareable customer URL for a storefront. */
export const storeUrl = (slug: string) => customerShareUrl("store", slug);

/** Wizard step index for each setup task, so "Finish" lands in the right place. */
export const SETUP_STEP_INDEX: Record<SetupStepId, number> = {
  account: 6,
  business: 3,
  branding: 3,
  catalog: 4,
  fulfilment: 5,
  payments: 7,
  publish: 9,
};

export const STATUS_LABELS: Record<StorefrontStatus, string> = {
  setup: "Setup incomplete",
  ready: "Ready to publish",
  published: "Published",
  paused: "Paused",
  restricted: "Needs attention",
};

export const STATUS_DESCRIPTIONS: Record<StorefrontStatus, string> = {
  setup: "Your site isn't public yet. Finish the steps below to launch.",
  ready: "Everything's in place. Publish whenever you're ready — payments can come later.",
  published: "Your site is live at your link.",
  paused: "You've paused your site. Visitors can't see it right now.",
  restricted: "Loumilab has restricted this site. Contact support to make it public again.",
};


export type SetupStepId =
  | "account"
  | "business"
  | "branding"
  | "catalog"
  | "fulfilment"
  | "payments"
  | "publish";

export interface SetupTask {
  id: SetupStepId;
  label: string;
  detail: string;
  done: boolean;
  /** Where the merchant goes to finish it. */
  href: string;
  /** Required before the store can be published. */
  required: boolean;
}

export interface SetupSnapshot {
  merchantId: string | null;
  storefrontId: string | null;
  slug: string | null;
  status: StorefrontStatus;
  tasks: SetupTask[];
  completed: number;
  total: number;
  /** Every required task is done — the merchant may publish. */
  canPublish: boolean;
  payoutStatus: string;
  isPublic: boolean;
}

interface SetupSource {
  merchant: { id: string; business_name: string; contact_email: string; industry_slug: string } | null;
  storefront: {
    id: string;
    slug: string;
    status: StorefrontStatus;
    description: string | null;
    location: string | null;
    hours: string | null;
    logo_url: string | null;
    monogram: string | null;
    pickup_enabled: boolean;
    delivery_enabled: boolean;
  } | null;
  catalogCount: number;
  payoutStatus: string;
  /** Basic Commerce or Food & Ordering is on. Defaults to true for older callers. */
  sells?: boolean;
}

const emptySnapshot: SetupSnapshot = {
  merchantId: null,
  storefrontId: null,
  slug: null,
  status: "setup",
  tasks: [],
  completed: 0,
  total: 0,
  canPublish: false,
  payoutStatus: "not_started",
  isPublic: false,
};

export const buildSnapshot = (source: SetupSource, catalogLabel = "items"): SetupSnapshot => {
  const { merchant, storefront, catalogCount, payoutStatus } = source;
  const sells = source.sells ?? true;
  const rawStatus: StorefrontStatus = storefront?.status ?? "setup";
  const payoutsReady = payoutStatus === "payout_enabled";

  const tasks: SetupTask[] = [
    {
      id: "account",
      label: "Merchant account",
      detail: merchant ? merchant.business_name : "Register your business with Loumilab Sites.",
      done: !!merchant,
      href: "/sites/get-started?step=6",
      required: true,
    },
    {
      id: "business",
      label: "Store details",
      detail: storefront?.description
        ? "Name, city and description are set."
        : "Tell customers who you are and what you offer.",
      done: !!storefront && !!storefront.description?.trim(),
      href: "/sites/get-started?step=3",
      required: true,
    },
    {
      id: "branding",
      label: "Store branding",
      detail: storefront?.logo_url ? "Your logo is in place." : "Add a logo so your store looks like you.",
      done: !!storefront?.logo_url,
      href: "/sites/get-started?step=3",
      required: false,
    },
    {
      id: "catalog",
      label: `What you sell`,
      detail:
        catalogCount > 0
          ? `${catalogCount} ${catalogLabel.toLowerCase()} added.`
          : `Add at least one of your ${catalogLabel.toLowerCase()}.`,
      done: catalogCount > 0,
      href: "/sites/dashboard",
      // Mirrors storefront_can_publish: items are needed only when the site sells.
      required: sells,
    },
    {
      id: "fulfilment",
      label: "How customers get it",
      detail:
        storefront?.pickup_enabled || storefront?.delivery_enabled
          ? "Pickup and delivery preferences are set."
          : "Choose pickup, delivery or both.",
      done: !!(storefront?.pickup_enabled || storefront?.delivery_enabled),
      href: "/sites/get-started?step=5",
      required: sells,
    },
    {
      id: "payments",
      label: "Payments & payouts",
      detail: payoutsReady
        ? "Payouts are active — you'll get paid automatically."
        : payoutStatus === "not_started"
          ? "Connect Stripe whenever you're ready to take online payments."
          : "A few details are still needed before you can take online payments.",
      done: payoutsReady,
      href: "/sites/dashboard",
      // Stripe is needed to take payments, never to publish.
      required: false,
    },
    {
      id: "publish",
      label: "Publish your store",
      detail:
        rawStatus === "published"
          ? "Your site is live."
          : "Go live when you're happy with your preview.",
      done: rawStatus === "published",
      href: "/sites/dashboard",
      required: false,
    },
  ];

  const required = tasks.filter((t) => t.required && t.id !== "publish");
  const canPublish = required.every((t) => t.done) && rawStatus !== "restricted";
  // "Setup incomplete" only while something required is missing.
  const status: StorefrontStatus = rawStatus === "setup" && canPublish && !!storefront ? "ready" : rawStatus;

  return {
    merchantId: merchant?.id ?? null,
    storefrontId: storefront?.id ?? null,
    slug: storefront?.slug ?? null,
    status,
    tasks,
    completed: tasks.filter((t) => t.done).length,
    total: tasks.length,
    canPublish,
    payoutStatus,
    isPublic: status === "published",
  };
};

/**
 * Live setup snapshot for the signed-in merchant. The payments step reads the
 * shared, Stripe-synced payout status so this checklist and the Payments &
 * payouts panel always tell the merchant the same thing.
 */
export const useMerchantSetup = (catalogLabel = "items") => {
  const { data: payouts } = usePayoutStatus();
  const livePayoutStatus = payouts?.account?.payout_status ?? null;

  return useQuery({
    queryKey: ["orders", "setup", livePayoutStatus],

    queryFn: async (): Promise<SetupSnapshot> => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return emptySnapshot;

      const { data: merchant } = await supabase
        .from("merchants")
        .select("id, business_name, contact_email, industry_slug")
        .eq("owner_id", auth.user.id)
        .maybeSingle();

      if (!merchant) return { ...emptySnapshot, tasks: buildSnapshot({ merchant: null, storefront: null, catalogCount: 0, payoutStatus: "not_started" }, catalogLabel).tasks };

      const [{ data: storefront }, { data: account }, { data: selling }] = await Promise.all([
        supabase
          .from("merchant_storefronts")
          .select(
            "id, slug, status, description, location, hours, logo_url, monogram, pickup_enabled, delivery_enabled",
          )
          .eq("merchant_id", merchant.id)
          .order("created_at")
          .limit(1)
          .maybeSingle(),
        supabase
          .from("merchant_stripe_accounts")
          .select("payout_status")
          .eq("merchant_id", merchant.id)
          .maybeSingle(),
        supabase
          .from("merchant_modules")
          .select("module_key")
          .eq("merchant_id", merchant.id)
          .eq("enabled", true)
          .in("module_key", ["commerce", "food"]),
      ]);

      let catalogCount = 0;
      if (storefront?.id) {
        const [{ count: products }, { count: services }] = await Promise.all([
          supabase
            .from("merchant_products")
            .select("id", { count: "exact", head: true })
            .eq("storefront_id", storefront.id)
            .eq("is_active", true),
          supabase
            .from("merchant_services")
            .select("id", { count: "exact", head: true })
            .eq("merchant_id", merchant.id)
            .eq("is_active", true),
        ]);
        catalogCount = (products ?? 0) + (services ?? 0);
      }

      return buildSnapshot(
        {
          merchant: merchant as SetupSource["merchant"],
          storefront: (storefront ?? null) as SetupSource["storefront"],
          catalogCount,
          payoutStatus: livePayoutStatus ?? account?.payout_status ?? "not_started",
          sells: (selling ?? []).length > 0,
        },
        catalogLabel,
      );
    },
  });
};


/** Publish, pause or resume the merchant's storefront. */
export const useSetStorefrontStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: StorefrontStatus }) => {
      const { error } = await supabase.from("merchant_storefronts").update({ status }).eq("id", id);
      if (error) throw error;
      // Going live is worth an email — sent once, and never blocking the action.
      if (status === "published") {
        void supabase.functions.invoke("orders-store-published").catch(() => undefined);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
};

