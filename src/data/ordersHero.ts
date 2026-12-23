// Orders hero film "The Business Behind the Business": one ordered scene list.
// kind "film" = footage; "storefront"/"order" = coded demo screens over a still.
// Stills are the first frame of each clip, so the still-to-film fade never jumps.
// Phone clips are lighter re-encodes of the *-tall originals, which stay in storage untouched.
import dedication from "@/assets/video/orders/orders-hero-dedication-poster.webp.asset.json";
import dedicationT from "@/assets/video/orders/orders-hero-dedication-phone-poster.webp.asset.json";
import craft from "@/assets/video/orders/orders-hero-craft-poster.webp.asset.json";
import craftT from "@/assets/video/orders/orders-hero-craft-phone-poster.webp.asset.json";
import challenge from "@/assets/video/orders/orders-hero-challenge-poster.webp.asset.json";
import challengeT from "@/assets/video/orders/orders-hero-challenge-phone-poster.webp.asset.json";
import impact from "@/assets/video/orders/orders-hero-impact-poster.webp.asset.json";
import impactT from "@/assets/video/orders/orders-hero-impact-phone-poster.webp.asset.json";

import dedicationV from "@/assets/video/orders/orders-hero-dedication.mp4.asset.json";
import dedicationVT from "@/assets/video/orders/orders-hero-dedication-phone.mp4.asset.json";
import craftV from "@/assets/video/orders/orders-hero-craft.mp4.asset.json";
import craftVT from "@/assets/video/orders/orders-hero-craft-phone.mp4.asset.json";
import challengeV from "@/assets/video/orders/orders-hero-challenge.mp4.asset.json";
import challengeVT from "@/assets/video/orders/orders-hero-challenge-phone.mp4.asset.json";
import impactV from "@/assets/video/orders/orders-hero-impact.mp4.asset.json";
import impactVT from "@/assets/video/orders/orders-hero-impact-phone.mp4.asset.json";

export type OrdersHeroScene = {
  id: "dedication" | "craft" | "challenge" | "connection" | "simplicity" | "impact";
  kind: "film" | "storefront" | "order";
  still: string; stillTall: string;
  clip?: string; clipTall?: string;
  /** File sizes of the clips in bytes, reported with the first play. */
  clipBytes?: number; clipTallBytes?: number;
};

export const ORDERS_SCENE_SECONDS = 5;

export const ORDERS_HERO_SCENES: OrdersHeroScene[] = [
  { id: "dedication", kind: "film", still: dedication.url, stillTall: dedicationT.url, clip: dedicationV.url, clipTall: dedicationVT.url, clipBytes: dedicationV.size, clipTallBytes: dedicationVT.size },
  { id: "craft", kind: "film", still: craft.url, stillTall: craftT.url, clip: craftV.url, clipTall: craftVT.url, clipBytes: craftV.size, clipTallBytes: craftVT.size },
  { id: "challenge", kind: "film", still: challenge.url, stillTall: challengeT.url, clip: challengeV.url, clipTall: challengeVT.url, clipBytes: challengeV.size, clipTallBytes: challengeVT.size },
  { id: "connection", kind: "storefront", still: craft.url, stillTall: craftT.url },
  { id: "simplicity", kind: "order", still: challenge.url, stillTall: challengeT.url },
  { id: "impact", kind: "film", still: impact.url, stillTall: impactT.url, clip: impactV.url, clipTall: impactVT.url, clipBytes: impactV.size, clipTallBytes: impactVT.size },
];

export const ORDERS_HERO_POSTER = { wide: dedication.url, tall: dedicationT.url };

/** Isolated demo data shown in the hero; never sent anywhere. */
export const DEMO_ORDER = { number: "1042", item: "Celebration Cake", total: "$48.00", payment: "Paid", pickup: "Saturday, 10:00 AM", status: "New" } as const;
