import { cn } from "@/lib/utils";
import storeShot from "@/assets/sites-previews/veridian-site.webp.asset.json";
import fashionShot from "@/assets/sites-previews/avara-site.webp.asset.json";
import foodShot from "@/assets/sites-previews/hearth-grain-site.webp.asset.json";
import businessShot from "@/assets/sites-previews/northline-studio-site.webp.asset.json";
import creativeShot from "@/assets/sites-previews/elara-hayes-site.webp.asset.json";
import storeShotSm from "@/assets/sites-previews/veridian-site-1200.webp.asset.json";
import fashionShotSm from "@/assets/sites-previews/avara-site-1200.webp.asset.json";
import foodShotSm from "@/assets/sites-previews/hearth-grain-site-1200.webp.asset.json";
import businessShotSm from "@/assets/sites-previews/northline-studio-site-1200.webp.asset.json";
import creativeShotSm from "@/assets/sites-previews/elara-hayes-site-1200.webp.asset.json";

export type MarketingSiteKey = "streetwear" | "fashion" | "catering" | "home" | "creative";

/** Captured from the shared Sites renderer at 1440px, exported at 2x, never cropped; `small` is the same capture at 1200px for phones. Keys match SHOWCASE. */
export const SITE_SCREENSHOTS: Record<MarketingSiteKey, { src: string; small: string; sample: string; experience: string; w: number; h: number }> = {
  streetwear: { src: storeShot.url, small: storeShotSm.url, sample: "Veridian", experience: "online store", w: 2880, h: 2772 },
  fashion: { src: fashionShot.url, small: fashionShotSm.url, sample: "Avara", experience: "fashion store", w: 2880, h: 2322 },
  catering: { src: foodShot.url, small: foodShotSm.url, sample: "Hearth & Grain", experience: "food and ordering website", w: 2880, h: 2854 },
  home: { src: businessShot.url, small: businessShotSm.url, sample: "Northline Studio", experience: "business website", w: 2880, h: 4542 },
  creative: { src: creativeShot.url, small: creativeShotSm.url, sample: "Elara Hayes", experience: "photography portfolio", w: 2880, h: 3428 },
};

export const MarketingSiteScreenshot = ({ site, className, eager = false }: { site: MarketingSiteKey; className?: string; eager?: boolean }) => {
  const shot = SITE_SCREENSHOTS[site];
  return (
    <img
      src={shot.src}
      srcSet={`${shot.small} 1200w, ${shot.src} ${shot.w}w`}
      sizes="(max-width: 1023px) 100vw, 58vw"
      alt={`${shot.sample}, a sample ${shot.experience} made with Loumilab Sites`}
      width={shot.w}
      height={shot.h}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      className={cn("block h-auto w-full", className)}
    />
  );
};
