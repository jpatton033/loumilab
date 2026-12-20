import { useId, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StoreProductCard from "@/components/orders/StoreProductCard";
import type { StoreProduct } from "@/data/orders/storefronts";
import { catalogCollections, filterCatalog } from "@/lib/orders/catalog";
import { siteButtonStyle } from "@/components/orders/builder/SiteRenderer";

interface Props {
  products: StoreProduct[];
  onAdd: (product: StoreProduct) => void;
  quantity?: (id: string) => number;
  featured?: number;
  themed?: boolean;
  preview?: boolean;
  priceIsStarting?: boolean;
  actionLabel?: string;
  /** Per-item button (cart, request or display only). */
  actionFor?: (product: StoreProduct) => { action: string; label: string };
}

/** The same collection browser and product cards on the live website and editor canvas. */
const ProductCatalog = ({ products, onAdd, quantity, featured, themed = false, preview = false, priceIsStarting, actionLabel, actionFor }: Props) => {
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState("");
  const id = useId();
  const collections = catalogCollections(products);
  const current = collections.includes(collection) ? collection : "";
  const list = featured ? products.slice(0, featured) : filterCatalog(products, query, current);
  if (!products.length) return <p className="text-sm opacity-70">No products available.</p>;

  return (
    <div className="space-y-5" onClick={preview ? (e) => e.stopPropagation() : undefined}>
      {!featured && (
        <div className="flex flex-col gap-4">
          <div className="relative w-full sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3 top-3 opacity-60" />
            <Input id={id} aria-label="Search products" placeholder="Search products" value={query}
              onChange={(e) => setQuery(e.target.value)} className={`pl-9 ${themed ? "border-current/20 bg-[var(--site-surface)] text-[var(--site-text)] placeholder:text-[var(--site-muted)]" : ""}`} />
          </div>
          {collections.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Product collections">
              {["", ...collections].map((name) => (
                <Button key={name} size="sm" variant={current === name ? "default" : "outline"}
                  aria-pressed={current === name} onClick={() => setCollection(name)}
                  style={themed && current === name ? siteButtonStyle : undefined}
                  className={themed && current !== name ? "border-current/20 bg-transparent text-inherit hover:bg-[var(--site-surface)] hover:text-[var(--site-text)]" : ""}>
                  {name || "All"}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      {list.length ? (
        <div className={`grid gap-5 sm:grid-cols-2 ${themed ? "lg:grid-cols-3" : ""}`}>
          {list.map((product) => <StoreProductCard key={product.id} product={product} quantity={quantity?.(product.id) ?? 0}
            onAdd={onAdd} themed={themed} preview={preview} priceIsStarting={priceIsStarting} actionLabel={actionLabel} action={actionFor?.(product)} />)}
        </div>
      ) : <p role="status" className="py-8 text-sm opacity-70">No matching products.</p>}
    </div>
  );
};

export default ProductCatalog;