// Sites opening film: five short motion clips of business owners at work, played in order as one loop.
// Every scene is real footage; each poster is the first frame of its clip, used only while loading and as the still fallback.
// Phone clips are tall crops of the same footage. The earlier films and photographs stay in storage, unused here.
import boutiqueP from "@/assets/video/sites/sites-film-boutique-poster.webp.asset.json";
import boutiquePT from "@/assets/video/sites/sites-film-boutique-phone-poster.webp.asset.json";
import boutiqueV from "@/assets/video/sites/sites-film-boutique.mp4.asset.json";
import boutiqueVT from "@/assets/video/sites/sites-film-boutique-phone.mp4.asset.json";
import cafeP from "@/assets/video/sites/sites-film-cafe-poster.webp.asset.json";
import cafePT from "@/assets/video/sites/sites-film-cafe-phone-poster.webp.asset.json";
import cafeV from "@/assets/video/sites/sites-film-cafe.mp4.asset.json";
import cafeVT from "@/assets/video/sites/sites-film-cafe-phone.mp4.asset.json";
import storefrontP from "@/assets/video/sites/sites-film-storefront-poster.webp.asset.json";
import storefrontPT from "@/assets/video/sites/sites-film-storefront-phone-poster.webp.asset.json";
import storefrontV from "@/assets/video/sites/sites-film-storefront.mp4.asset.json";
import storefrontVT from "@/assets/video/sites/sites-film-storefront-phone.mp4.asset.json";
import shippingP from "@/assets/video/sites/sites-film-shipping-poster.webp.asset.json";
import shippingPT from "@/assets/video/sites/sites-film-shipping-phone-poster.webp.asset.json";
import shippingV from "@/assets/video/sites/sites-film-shipping.mp4.asset.json";
import shippingVT from "@/assets/video/sites/sites-film-shipping-phone.mp4.asset.json";
import customerP from "@/assets/video/sites/sites-film-customer-poster.webp.asset.json";
import customerPT from "@/assets/video/sites/sites-film-customer-phone-poster.webp.asset.json";
import customerV from "@/assets/video/sites/sites-film-customer.mp4.asset.json";
import customerVT from "@/assets/video/sites/sites-film-customer-phone.mp4.asset.json";

export type OrdersHeroScene = {
  id: "boutique" | "cafe" | "storefront" | "shipping" | "customer";
  still: string; stillTall: string;
  clip: string; clipTall: string;
  /** File sizes of the clips in bytes, reported with the first play. */
  clipBytes: number; clipTallBytes: number;
};

export const ORDERS_HERO_SCENES: OrdersHeroScene[] = [
  { id: "boutique", still: boutiqueP.url, stillTall: boutiquePT.url, clip: boutiqueV.url, clipTall: boutiqueVT.url, clipBytes: boutiqueV.size, clipTallBytes: boutiqueVT.size },
  { id: "cafe", still: cafeP.url, stillTall: cafePT.url, clip: cafeV.url, clipTall: cafeVT.url, clipBytes: cafeV.size, clipTallBytes: cafeVT.size },
  { id: "storefront", still: storefrontP.url, stillTall: storefrontPT.url, clip: storefrontV.url, clipTall: storefrontVT.url, clipBytes: storefrontV.size, clipTallBytes: storefrontVT.size },
  { id: "shipping", still: shippingP.url, stillTall: shippingPT.url, clip: shippingV.url, clipTall: shippingVT.url, clipBytes: shippingV.size, clipTallBytes: shippingVT.size },
  { id: "customer", still: customerP.url, stillTall: customerPT.url, clip: customerV.url, clipTall: customerVT.url, clipBytes: customerV.size, clipTallBytes: customerVT.size },
];
