import type { SiteTypeId } from "@/lib/orders/siteTypes";
import northline from "@/assets/sites-previews/northline-studio-thumb.webp.asset.json";
import elara from "@/assets/sites-previews/elara-hayes-thumb.webp.asset.json";
import crown from "@/assets/sites-previews/crown-studio-thumb.webp.asset.json";
import veridian from "@/assets/sites-previews/veridian-thumb.webp.asset.json";
import hearth from "@/assets/sites-previews/hearth-grain-thumb.webp.asset.json";
import avara from "@/assets/sites-previews/avara-site-1200.webp.asset.json";

/** Sample sites shown first on the Sites page. `key` is a SHOWCASE key, so every card opens the same design the builder edits. */
export const DESIGN_GALLERY: { key: string; name: string; kind: string; forWho: string; type: SiteTypeId; thumb: string }[] = [
  { key: "fashion", name: "Avara", kind: "Fashion store", forWho: "Fashion brands and independent labels", type: "store", thumb: avara.url },
  { key: "home", name: "Northline Studio", kind: "Business website", forWho: "Consultants, studios and trades", type: "business", thumb: northline.url },
  { key: "creative", name: "Elara Hayes", kind: "Creative portfolio", forWho: "Photographers, designers and artists", type: "creative", thumb: elara.url },
  { key: "beauty", name: "Crown Studio", kind: "Professional services", forWho: "Salons, wellness and personal services", type: "business", thumb: crown.url },
  { key: "streetwear", name: "Veridian", kind: "Online store", forWho: "Brands, retailers and makers", type: "store", thumb: veridian.url },
  { key: "catering", name: "Hearth & Grain", kind: "Food & ordering", forWho: "Kitchens, bakers and caterers", type: "food", thumb: hearth.url },
];
export const findGalleryDesign = (key: string | undefined) => DESIGN_GALLERY.find((d) => d.key === key);
