import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Availability, ModuleState, SitesModuleKey } from "./modules";

export const useModuleCatalog = () => useQuery({
  queryKey: ["sites-module-catalog"],
  queryFn: async () => {
    const { data, error } = await supabase.from("sites_module_catalog").select("module_key,status");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((r) => [r.module_key, r.status])) as Availability;
  },
});

export const useMerchantModules = (merchantId?: string) => useQuery({
  queryKey: ["merchant-modules", merchantId],
  enabled: !!merchantId,
  queryFn: async () => {
    const { data, error } = await supabase.from("merchant_modules").select("module_key,enabled,admin_locked").eq("merchant_id", merchantId!);
    if (error) throw error;
    const state: ModuleState = {}; const locked: Partial<Record<SitesModuleKey, boolean>> = {};
    for (const r of data ?? []) { state[r.module_key as SitesModuleKey] = r.enabled; locked[r.module_key as SitesModuleKey] = r.admin_locked; }
    return { state, locked };
  },
});

export const useModuleHistory = (merchantId?: string) => useQuery({
  queryKey: ["merchant-module-history", merchantId],
  enabled: !!merchantId,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("sites_my_module_history", { _merchant: merchantId! });
    if (error) throw error;
    return data ?? [];
  },
});

export const useSetModule = (merchantId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, enabled }: { key: SitesModuleKey; enabled: boolean }) => {
      const { error } = await supabase.rpc("sites_set_module", { _merchant: merchantId!, _module: key, _enabled: enabled });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["merchant-modules", merchantId] });
      qc.invalidateQueries({ queryKey: ["merchant-module-history", merchantId] });
    },
  });
};

export type AddonSub = { module_key: string; status: string; grace_until: string | null; current_period_end: string | null; cancel_at_period_end: boolean };

export const useAddonSubscriptions = (merchantId?: string) => useQuery({
  queryKey: ["addon-subscriptions", merchantId],
  enabled: !!merchantId,
  queryFn: async () => {
    const { data, error } = await supabase.from("merchant_module_subscriptions")
      .select("module_key,status,grace_until,current_period_end,cancel_at_period_end").eq("merchant_id", merchantId!);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((r) => [r.module_key, r])) as Record<string, AddonSub>;
  },
});

/** Starts Stripe checkout, or cancels/resumes at period end. Access changes only after payment confirmation. */
export const addonAction = async (action: "checkout" | "cancel" | "resume", module: string) => {
  const { data, error } = await supabase.functions.invoke("sites-addons", { body: { action, module, returnUrl: window.location.origin } });
  if (error || data?.error) throw new Error(typeof data?.error === "string" ? data.error : "Couldn't reach billing. Try again.");
  return data as { url?: string; ok?: boolean };
};
