import type { StoreProduct } from "@/data/orders/storefronts";

export const collectionKey = (value?: string | null) => (value ?? "").trim().toLocaleLowerCase();

export const catalogCollections = (products: Pick<StoreProduct, "category">[]): string[] => {
  const names = new Map<string, string>();
  for (const p of products) {
    const name = p.category?.trim();
    if (name && !names.has(collectionKey(name))) names.set(collectionKey(name), name);
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b));
};

export const filterCatalog = <T extends Pick<StoreProduct, "name" | "description" | "category">>(
  products: T[], query = "", collection = "",
): T[] => {
  const search = query.trim().toLocaleLowerCase();
  return products.filter((p) =>
    (!collection || collectionKey(p.category) === collectionKey(collection)) &&
    (!search || [p.name, p.description, p.category ?? ""].some((v) => v.toLocaleLowerCase().includes(search))),
  );
};

/** Decimal input to integer cents without accepting scientific notation or rounding fractions. */
export const catalogPriceCents = (value: string, priceOptional = false): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return priceOptional ? 0 : null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents <= 2147483647 && (priceOptional ? cents >= 0 : cents > 0) ? cents : null;
};