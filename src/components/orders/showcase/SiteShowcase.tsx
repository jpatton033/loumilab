import { useNavigate } from "react-router-dom";
import { SHOWCASE, setPendingDesign } from "@/lib/orders/builder/presets";
import { ORDERS_CTA } from "@/data/orders/cta";
import { cn } from "@/lib/utils";
import { MarketingSiteScreenshot } from "./MarketingSiteScreenshot";

/** A still, uncropped Northline capture from the same design the builder opens. */
export default function SiteShowcase({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const navigate = useNavigate();
  const site = SHOWCASE.find((s) => s.key === "streetwear")!;
  const start = () => { setPendingDesign(site.design()); navigate(ORDERS_CTA.href); };

  return (
    <div>
      <figure>
        <div className={cn("overflow-hidden rounded-xl border", tone === "dark" ? "border-atmo-ivory/15" : "border-border")}>
          <MarketingSiteScreenshot site="streetwear" />
        </div>
        <figcaption className={cn("mt-4 text-xs uppercase tracking-[0.18em]", tone === "dark" ? "text-atmo-ivory/60" : "text-muted-foreground")}>
          Sample website · {site.label} · Full Northline preview
        </figcaption>
      </figure>
      <button type="button" onClick={start} className={cn("mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline", tone === "dark" ? "text-atmo-ivory" : "text-foreground")}>
        Start with this template →
      </button>
    </div>
  );
}
