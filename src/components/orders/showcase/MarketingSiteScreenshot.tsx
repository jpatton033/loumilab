import { cn } from "@/lib/utils";
import storeShot from "@/assets/sites-previews/store-final.webp.asset.json";
import foodShot from "@/assets/sites-previews/food-final.webp.asset.json";
import businessShot from "@/assets/sites-previews/business-final.webp.asset.json";
import creativeShot from "@/assets/sites-previews/creative-final.webp.asset.json";

export type MarketingSiteKey = "streetwear" | "catering" | "home" | "creative";

/** Captured from the shared Sites renderer at 1440px, then exported at 2x. */
export const SITE_SCREENSHOTS: Record<MarketingSiteKey, { src: string; sample: string; experience: string }> = {
  streetwear: { src: storeShot.url, sample: "Northline", experience: "online store" },
  catering: { src: foodShot.url, sample: "Ember Kitchen", experience: "food and ordering website" },
  home: { src: businessShot.url, sample: "Fieldwork Architecture", experience: "business website" },
  creative: { src: creativeShot.url, sample: "Ines Duarte Studio", experience: "creative portfolio" },
};

export const MarketingSiteScreenshot = ({ site, className, eager = false }: { site: MarketingSiteKey; className?: string; eager?: boolean }) => {
  const shot = SITE_SCREENSHOTS[site];
  return (
    <img
      src={shot.src}
      alt={`${shot.sample}, a sample ${shot.experience} made with Loumilab Sites`}
      width={2880}
      height={3200}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      className={cn("block h-auto w-full", className)}
    />
  );
};
