import { useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import ImageUpload from "@/components/orders/ImageUpload";
import { useDeleteProduct, useSaveProduct, useStorefrontProducts } from "@/lib/orders/store-admin";
import { formatCents, type LiveProduct } from "@/lib/orders/storefront";
import { catalogCollections, catalogPriceCents, filterCatalog } from "@/lib/orders/catalog";
import { ITEM_ACTIONS } from "@/lib/orders/paymentsMode";
import { toast } from "sonner";

interface Props {
  merchantId: string;
  storefrontId: string;
  currency: string;
  catalogLabel: string;
  itemLabel: string;
  priceOptional: boolean;
}

const errorMessage = (err: unknown) => err instanceof Error ? err.message : "Please try again.";

const CatalogManager = ({ merchantId, storefrontId, currency, catalogLabel, itemLabel, priceOptional }: Props) => {
  const { data: products = [], isLoading, error } = useStorefrontProducts(storefrontId);
  const save = useSaveProduct(merchantId, storefrontId);
  const remove = useDeleteProduct(storefrontId);
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState("all");
  const [editor, setEditor] = useState<LiveProduct | "new" | null>(null);
  const [deleting, setDeleting] = useState<LiveProduct | null>(null);
  const collections = catalogCollections(products);
  const list = filterCatalog(products.map((p) => ({ ...p, description: p.description ?? "" })), query,
    collection === "all" ? "" : collection);

  return (
    <section className="space-y-5 border-t border-border pt-6" aria-label={catalogLabel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">{catalogLabel}</h2>
        <Button onClick={() => setEditor("new")}><Plus size={16} /> Add {itemLabel.toLowerCase()}</Button>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3 text-muted-foreground" />
          <Input aria-label={`Search ${catalogLabel.toLowerCase()}`} placeholder="Search catalog" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Select value={collection} onValueChange={setCollection}>
          <SelectTrigger aria-label="Filter collection" className="sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All collections</SelectItem>{collections.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {isLoading ? <p role="status" className="py-6 text-sm text-muted-foreground">Loading catalog…</p>
        : error ? <p role="alert" className="text-sm text-destructive">Couldn't load your catalog. Please refresh.</p>
        : !list.length ? <p role="status" className="py-8 text-sm text-muted-foreground">{products.length ? "No matching items." : "Your catalog is empty."}</p>
        : <div className="divide-y divide-border border-y border-border">
          {list.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 py-4">
              <div className="flex min-w-0 items-center gap-3">
                {p.image_url && <img src={p.image_url} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" loading="lazy" />}
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">{p.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{p.price_cents > 0 ? formatCents(p.price_cents, currency) : "Priced per request"}{p.category && ` · ${p.category}`}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{!p.is_active ? "Hidden" : p.availability === "sold_out" ? "Sold out" : p.availability === "unavailable" ? "Unavailable" : "Available"}{p.action && ` · ${ITEM_ACTIONS.find((a) => a.key === p.action)?.label ?? ""}`}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={`Edit ${p.name}`} onClick={() => setEditor(p)}><Pencil size={16} /></Button></TooltipTrigger><TooltipContent>Edit item</TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" disabled={save.isPending} aria-label={`${p.is_active ? "Hide" : "Show"} ${p.name}`}
                  onClick={() => save.mutate({ id: p.id, name: p.name, price_cents: p.price_cents, is_active: !p.is_active }, {
                    onSuccess: () => toast.success(p.is_active ? "Item hidden" : "Item visible"),
                    onError: (err) => toast.error("Couldn't update visibility", { description: errorMessage(err) }),
                  })}>{p.is_active ? <Eye size={16} /> : <EyeOff size={16} />}</Button></TooltipTrigger><TooltipContent>{p.is_active ? "Hide item" : "Show item"}</TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={`Remove ${p.name}`} onClick={() => setDeleting(p)} className="text-muted-foreground hover:text-destructive"><Trash2 size={16} /></Button></TooltipTrigger><TooltipContent>Remove item</TooltipContent></Tooltip>
              </div>
            </div>
          ))}
        </div>}
      <Dialog open={editor !== null} onOpenChange={(open) => { if (!open && !save.isPending) setEditor(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto bg-background sm:max-w-xl" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{editor === "new" ? "Add" : "Edit"} {itemLabel.toLowerCase()}</DialogTitle></DialogHeader>
          {editor && <ProductForm key={editor === "new" ? "new" : editor.id} product={editor === "new" ? null : editor}
            merchantId={merchantId} collections={collections} currency={currency} itemLabel={itemLabel} priceOptional={priceOptional}
            saving={save.isPending} onCancel={() => setEditor(null)} onSave={(input) => save.mutate(input, {
              onSuccess: () => { setEditor(null); toast.success(editor === "new" ? `${itemLabel} added` : `${itemLabel} updated`); },
              onError: (err) => toast.error("Couldn't save item", { description: errorMessage(err) }),
            })} />}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!deleting} onOpenChange={(open) => { if (!open && !remove.isPending) setDeleting(null); }}>
        <AlertDialogContent className="w-[calc(100%-2rem)]">
          <AlertDialogHeader><AlertDialogTitle>Remove {deleting?.name}?</AlertDialogTitle><AlertDialogDescription>Existing orders keep their item details. This item will be removed from your catalog.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel><Button variant="destructive" disabled={remove.isPending} onClick={() => {
            if (!deleting) return;
            remove.mutate(deleting.id, { onSuccess: () => { setDeleting(null); toast.success("Item removed"); }, onError: (err) => toast.error("Couldn't remove item", { description: errorMessage(err) }) });
          }}>{remove.isPending ? "Removing…" : "Remove item"}</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};

type FormInput = Parameters<ReturnType<typeof useSaveProduct>["mutate"]>[0];
const ProductForm = ({ product, merchantId, currency, collections, itemLabel, priceOptional, saving, onCancel, onSave }: {
  product: LiveProduct | null; merchantId: string; currency: string; collections: string[]; itemLabel: string;
  priceOptional: boolean; saving: boolean; onCancel: () => void; onSave: (input: FormInput) => void;
}) => {
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? (product.price_cents / 100).toFixed(2) : "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [image, setImage] = useState(product?.image_url ?? null);
  const [availability, setAvailability] = useState<LiveProduct["availability"]>(product?.availability ?? "available");
  const [active, setActive] = useState(product?.is_active ?? true);
  const [action, setAction] = useState(product?.action ?? "default");
  const [actionLabel, setActionLabel] = useState(product?.action_label ?? "");

  return <form className="space-y-5" onSubmit={(e) => {
    e.preventDefault();
    const cents = catalogPriceCents(price, priceOptional);
    if (name.trim().length < 2 || cents === null) { toast.error("Enter an item name and a valid price."); return; }
    onSave({ id: product?.id, name: name.trim(), description: description.trim(), price_cents: cents,
      category: category.trim() || null, image_url: image, availability, is_active: active,
      action: action === "default" ? null : action, action_label: action === "default" || action === "display" ? null : actionLabel.trim() || null });
  }}>
    <fieldset disabled={saving} className="space-y-5">
      <div className="space-y-2"><Label htmlFor="catalog-name">{itemLabel} name</Label><Input id="catalog-name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="catalog-description">Description</Label><Textarea id="catalog-description" rows={3} maxLength={280} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="catalog-price">Price ({currency.toUpperCase()}){priceOptional ? " · optional" : ""}</Label><Input id="catalog-price" inputMode="decimal" required={!priceOptional} value={price} onChange={(e) => setPrice(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="catalog-collection">Collection</Label><Input id="catalog-collection" list="catalog-collections" maxLength={80} value={category} onChange={(e) => setCategory(e.target.value)} /><datalist id="catalog-collections">{collections.map((c) => <option key={c} value={c} />)}</datalist></div>
      </div>
      <div className="space-y-2"><Label>Availability</Label><Select value={availability} onValueChange={(v) => { if (v === "available" || v === "sold_out" || v === "unavailable") setAvailability(v); }}>
        <SelectTrigger aria-label="Availability"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="available">Available</SelectItem><SelectItem value="sold_out">Sold out</SelectItem><SelectItem value="unavailable">Unavailable</SelectItem></SelectContent>
      </Select></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label>Button</Label><Select value={action} onValueChange={setAction}>
          <SelectTrigger aria-label="Button"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="default">Use website default</SelectItem>{ITEM_ACTIONS.map((a) => <SelectItem key={a.key} value={a.key}>{a.label}</SelectItem>)}</SelectContent>
        </Select><p className="text-xs text-muted-foreground">{action === "default" ? "Follows the default set under Buttons & inquiry form." : ITEM_ACTIONS.find((a) => a.key === action)?.hint}</p></div>
        {action !== "default" && action !== "display" && <div className="space-y-2"><Label htmlFor="catalog-action-label">Button text · optional</Label><Input id="catalog-action-label" maxLength={40} placeholder={ITEM_ACTIONS.find((a) => a.key === action)?.button} value={actionLabel} onChange={(e) => setActionLabel(e.target.value)} /></div>}
      </div>
      <div className="flex items-center justify-between gap-4"><Label htmlFor="catalog-visible">Visible on website</Label><Switch id="catalog-visible" checked={active} onCheckedChange={setActive} /></div>
      <ImageUpload merchantId={merchantId} kind="item" shape="wide" label={`${itemLabel} image`} value={image} onChange={setImage} />
    </fieldset>
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save item"}</Button></div>
  </form>;
};

export default CatalogManager;