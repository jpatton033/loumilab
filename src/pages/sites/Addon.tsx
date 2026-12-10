import { lazy, Suspense } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useMyMerchant } from "@/lib/orders/commerce";
import { ADDON_SCREENS, SITES_MODULES } from "@/lib/sites/modules";
import { useMerchantModules } from "@/lib/sites/useModules";

const Marketing = lazy(() => import("@/components/sites/addons/Marketing"));
const Documents = lazy(() => import("@/components/sites/addons/Documents"));
const Automation = lazy(() => import("@/components/sites/addons/Automation"));
const Security = lazy(() => import("@/components/sites/addons/Security"));
const Crm = lazy(() => import("@/components/sites/addons/Crm"));
const AdvancedCommerce = lazy(() => import("@/components/sites/addons/Reports").then((m) => ({ default: m.AdvancedCommerce })));
const AdvancedAnalytics = lazy(() => import("@/components/sites/addons/Reports").then((m) => ({ default: m.AdvancedAnalytics })));


export default function Addon() {
  const { key } = useParams();
  const mod = SITES_MODULES.find((m) => m.key === key && ADDON_SCREENS.includes(m.key));
  const { data: merchant } = useMyMerchant();
  const { data: mods, isLoading } = useMerchantModules(merchant?.id);
  const slug = useQuery({ queryKey: ["my-store-slug", merchant?.id], enabled: !!merchant?.id && key === "marketing", queryFn: async () => {
    const { data } = await supabase.from("merchant_storefronts").select("slug,is_published").eq("merchant_id", merchant!.id).limit(1).maybeSingle();
    return data?.is_published ? data.slug : null;
  } });

  if (!mod) return <main className="section-container py-20"><p>This add-on doesn't exist.</p><Link to="/sites/dashboard/modules" className="underline">Back to Modules</Link></main>;
  const on = !!mods?.state[mod.key];
  const id = merchant?.id;

  return (
    <main className="min-h-screen bg-background">
      <SEOHead title={`${mod.name} — Loumilab Sites`} description={mod.summary} path={`/sites/dashboard/addons/${mod.key}`} noindex />
      <div className="section-container max-w-4xl py-12">
        <Link to="/sites/dashboard/modules" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={14} /> Modules</Link>
        <h1 className="mt-6 font-hero text-4xl font-semibold tracking-tight">{mod.name}.</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">{mod.summary}</p>
        <div className="mt-8">
          {!id || isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : !on ? (
            <div className="rounded-3xl border border-border bg-card p-6"><p className="text-sm text-muted-foreground">{mod.name} is off. Turn it on in Modules to use it.</p><Button asChild size="sm" className="mt-4"><Link to="/sites/dashboard/modules">Open Modules</Link></Button></div>
          ) : (
            <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
              {mod.key === "marketing" && <Marketing merchantId={id} slug={slug.data} />}
              {mod.key === "documents" && <Documents merchantId={id} />}
              {mod.key === "automation" && <Automation merchantId={id} />}
              {mod.key === "security" && <Security merchantId={id} />}
              {mod.key === "crm" && <Crm merchantId={id} />}
              {mod.key === "advanced_commerce" && <AdvancedCommerce merchantId={id} />}
              {mod.key === "advanced_analytics" && <AdvancedAnalytics merchantId={id} />}
            </Suspense>
          )}
        </div>
      </div>
    </main>
  );
}
