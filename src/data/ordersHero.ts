// Sites: one ordered, people-focused sequence of editorial stills and retained footage.
// Video posters remain the first frame of each clip to avoid a still-to-film jump.
// Phone clips are lighter re-encodes of the *-tall originals, which stay in storage untouched.
import dedication from "@/assets/video/orders/orders-hero-dedication-poster.webp.asset.json";
import dedicationT from "@/assets/video/orders/orders-hero-dedication-phone-poster.webp.asset.json";
import craft from "@/assets/video/orders/orders-hero-craft-poster.webp.asset.json";
import craftT from "@/assets/video/orders/orders-hero-craft-phone-poster.webp.asset.json";
import impact from "@/assets/video/orders/orders-hero-impact-poster.webp.asset.json";
import impactT from "@/assets/video/orders/orders-hero-impact-phone-poster.webp.asset.json";

import dedicationV from "@/assets/video/orders/orders-hero-dedication.mp4.asset.json";
import dedicationVT from "@/assets/video/orders/orders-hero-dedication-phone.mp4.asset.json";
import craftV from "@/assets/video/orders/orders-hero-craft.mp4.asset.json";
import craftVT from "@/assets/video/orders/orders-hero-craft-phone.mp4.asset.json";
import impactV from "@/assets/video/orders/orders-hero-impact.mp4.asset.json";
import impactVT from "@/assets/video/orders/orders-hero-impact-phone.mp4.asset.json";

import consultancy from "@/assets/sites/people-consultancy.webp.asset.json";
import consultancyT from "@/assets/sites/people-consultancy-portrait.webp.asset.json";
import boutique from "@/assets/sites/people-boutique.webp.asset.json";
import boutiqueT from "@/assets/sites/people-boutique-portrait.webp.asset.json";
import studio from "@/assets/sites/people-studio.webp.asset.json";
import studioT from "@/assets/sites/people-studio-portrait.webp.asset.json";

export type OrdersHeroScene = {
  id: "consultancy" | "dedication" | "boutique" | "craft" | "studio" | "impact";
  kind: "film" | "photo";
  still: string; stillTall: string;
  clip?: string; clipTall?: string;
  /** File sizes of the clips in bytes, reported with the first play. */
  clipBytes?: number; clipTallBytes?: number;
};

export const ORDERS_SCENE_SECONDS = 5;

export const ORDERS_HERO_SCENES: OrdersHeroScene[] = [
  { id: "consultancy", kind: "photo", still: consultancy.url, stillTall: consultancyT.url },
  { id: "dedication", kind: "film", still: dedication.url, stillTall: dedicationT.url, clip: dedicationV.url, clipTall: dedicationVT.url, clipBytes: dedicationV.size, clipTallBytes: dedicationVT.size },
  { id: "boutique", kind: "photo", still: boutique.url, stillTall: boutiqueT.url },
  { id: "craft", kind: "film", still: craft.url, stillTall: craftT.url, clip: craftV.url, clipTall: craftVT.url, clipBytes: craftV.size, clipTallBytes: craftVT.size },
  { id: "studio", kind: "photo", still: studio.url, stillTall: studioT.url },
  { id: "impact", kind: "film", still: impact.url, stillTall: impactT.url, clip: impactV.url, clipTall: impactVT.url, clipBytes: impactV.size, clipTallBytes: impactVT.size },
];

export const ORDERS_HERO_POSTER = { wide: consultancy.url, tall: consultancyT.url };

/** Isolated demo data shown in the hero; never sent anywhere. */
export const DEMO_ORDER = { number: "1042", item: "Celebration Cake", total: "$48.00", payment: "Paid", pickup: "Saturday, 10:00 AM", status: "New" } as const;
