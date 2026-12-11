import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Whether a business may hide "Powered by Loumilab Sites" (Pro only, via the
 * branding.remove_loumilab entitlement). Decided server-side; while loading or
 * on error the attribution stays visible.
 */
export const useHidesBranding = (opts: { merchantId?: string | null; orderToken?: string | null }) =>
  useQuery({
    queryKey: ["orders", "hides-branding", opts.merchantId ?? null, opts.orderToken ?? null],
    enabled: Boolean(opts.merchantId || opts.orderToken),
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<boolean> => {
      const { data, error } = opts.merchantId
        ? await supabase.rpc("merchant_hides_branding", { _merchant_id: opts.merchantId })
        : await supabase.rpc("order_hides_branding", { _token: opts.orderToken as string });
      if (error) return false;
      return data === true;
    },
  }).data === true;
