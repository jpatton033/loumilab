import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { NavLayout } from "./navLayout";

const uid = async () => (await supabase.auth.getUser()).data.user?.id ?? null;

export const useNavPrefs = () =>
  useQuery({
    queryKey: ["admin", "nav-prefs"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const id = await uid();
      const [mine, org, roles] = await Promise.all([
        id ? supabase.from("admin_nav_preferences").select("layout").eq("user_id", id).maybeSingle() : null,
        supabase.from("admin_nav_defaults").select("layout").eq("id", 1).maybeSingle(),
        id ? supabase.rpc("is_super_admin", { _uid: id }) : null,
      ]);
      const has = (l: unknown) => !!l && typeof l === "object" && Array.isArray((l as NavLayout).groups);
      return {
        personal: has(mine?.data?.layout) ? (mine!.data!.layout as unknown) : null,
        org: has(org.data?.layout) ? (org.data!.layout as unknown) : null,
        isSuper: !!roles?.data,
      };
    },
  });

export const useSaveNavPrefs = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ layout, scope }: { layout: NavLayout | null; scope: "personal" | "org" }) => {
      const id = await uid();
      if (!id) throw new Error("Not signed in");
      if (scope === "org") {
        const { error } = await supabase
          .from("admin_nav_defaults")
          .upsert({ id: 1, layout: (layout ?? {}) as unknown as Json });
        if (error) throw error;
        return;
      }
      if (layout === null) {
        const { error } = await supabase.from("admin_nav_preferences").delete().eq("user_id", id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase
        .from("admin_nav_preferences")
        .upsert({ user_id: id, layout: layout as unknown as Json, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "nav-prefs"] }),
  });
};
