import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INQUIRY_CTAS } from "@/lib/orders/paymentsMode";
import { customerHost, customerHref, customerUrl } from "@/lib/siteAddress";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import FeesPanel from "@/components/orders/FeesPanel";
import ImageUpload from "@/components/orders/ImageUpload";
import StoreStatusBadge from "@/components/orders/StoreStatusBadge";
import CatalogManager from "@/components/orders/CatalogManager";
import {
  useCreateStorefront,
  useMyStorefront,
  useUpdateStorefront,
} from "@/lib/orders/store-admin";
import { STATUS_DESCRIPTIONS, type StorefrontStatus } from "@/lib/orders/setup";
import { formatCents } from "@/lib/orders/storefront";
import { toast } from "sonner";

interface Props {
  merchantId?: string;
  businessName?: string;
  catalogLabel: string;
  itemLabel: string;
  /** Service businesses may quote individually instead of listing a fixed price. */
  priceOptional?: boolean;
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

/** Merchant-facing storefront settings and catalog editor. */
const StorePanel = ({ merchantId, businessName, catalogLabel, itemLabel, priceOptional = false }: Props) => {
  const { data: store, isLoading } = useMyStorefront(merchantId);
  const create = useCreateStorefront(merchantId);
  const update = useUpdateStorefront(merchantId);

  const [name, setName] = useState(businessName ?? "");


  if (!merchantId) {
    return (
      <div className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground sm:p-8">
        Sign in with a merchant account to publish a storefront and manage your {catalogLabel.toLowerCase()}.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground sm:p-8">
        Loading your storefront…
      </div>
    );
  }

  if (!store) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const slug = slugify(name);
          if (slug.length < 3) {
            toast.error("Choose a store name with at least three letters.");
            return;
          }
          create.mutate(
            { name: name.trim(), slug },
            {
              onSuccess: () => toast.success("Storefront created", { description: customerHost(slug) }),
              onError: (err) =>
                toast.error("Couldn't create your storefront", {
                  description: err instanceof Error ? err.message : "Please try again.",
                }),
            },
          );
        }}
        className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8"
      >
        <p className="font-display font-semibold">Create your storefront</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your customers order from a single link. You can rename and style it any time.
        </p>
        <div className="mt-5 space-y-2">
          <Label htmlFor="store-name">Store name</Label>
          <Input id="store-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          {name && <p className="text-xs text-muted-foreground">{customerHost(slugify(name))}</p>}
        </div>
        <Button type="submit" disabled={create.isPending} className="mt-5 rounded-full">
          {create.isPending ? "Creating…" : "Create storefront"}
        </Button>
      </form>
    );
  }

  const patch = (fields: Record<string, unknown>) => update.mutate({ id: store.id, ...fields });

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-display font-semibold">{store.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{customerHost(store.slug)}</p>
            <StoreStatusBadge className="mt-3" status={(store.status ?? "setup") as StorefrontStatus} />
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link to={customerHref("store", store.slug)}>
              {store.status === "published" ? "View" : "Preview"} <ExternalLink size={14} />
            </Link>
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {STATUS_DESCRIPTIONS[(store.status ?? "setup") as StorefrontStatus]}
        </p>

        <div className="mt-6">
          <ImageUpload
            merchantId={merchantId}
            kind="logo"
            label="Store logo"
            hint="Shown on your storefront, receipts and order updates. PNG, JPG, WebP or SVG up to 5 MB."
            value={store.logo_url}
            onChange={(url) => patch({ logo_url: url })}
          />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="store-location">Location</Label>
            <Input
              id="store-location"
              defaultValue={store.location ?? ""}
              onBlur={(e) => patch({ location: e.target.value || null })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="store-hours">Hours</Label>
            <Input
              id="store-hours"
              defaultValue={store.hours ?? ""}
              onBlur={(e) => patch({ hours: e.target.value || null })}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="store-inquiry-cta">Button shown when online payments are off</Label>
            <Select defaultValue={(store as { inquiry_cta?: string }).inquiry_cta ?? "contact"} onValueChange={(v) => patch({ inquiry_cta: v })}>
              <SelectTrigger id="store-inquiry-cta"><SelectValue /></SelectTrigger>
              <SelectContent>
                {INQUIRY_CTAS.map((c) => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Until Stripe is connected, visitors see your items with this button instead of checkout.</p>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="store-desc">Description</Label>
            <Textarea
              id="store-desc"
              rows={2}
              defaultValue={store.description ?? ""}
              onBlur={(e) => patch({ description: e.target.value || null })}
            />
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Pickup</p>
              <p className="text-xs text-muted-foreground">{store.pickup_info ?? "Customers collect their order."}</p>
            </div>
            <Switch checked={store.pickup_enabled} onCheckedChange={(v) => patch({ pickup_enabled: v })} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Delivery</p>
              <p className="text-xs text-muted-foreground">
                Fee {formatCents(store.delivery_fee_cents, store.currency)} · minimum{" "}
                {formatCents(store.delivery_minimum_cents, store.currency)}
              </p>
            </div>
            <Switch checked={store.delivery_enabled} onCheckedChange={(v) => patch({ delivery_enabled: v })} />
          </div>
          <p className="text-xs text-muted-foreground">
            Publishing and pausing your store is handled from the setup panel at the top of your dashboard.
          </p>
        </div>

      </div>

      <FeesPanel store={store} patch={patch} />



      <CatalogManager merchantId={merchantId} storefrontId={store.id} currency={store.currency}
        catalogLabel={catalogLabel} itemLabel={itemLabel} priceOptional={priceOptional} />
    </div>
  );
};

export default StorePanel;
