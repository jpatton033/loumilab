import { customerHost, customerHref, customerUrl, customerShareUrl } from "@/lib/siteAddress";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import StorefrontHeader from "@/components/orders/StorefrontHeader";
import ProductCatalog from "@/components/orders/ProductCatalog";
import CartBar from "@/components/orders/CartBar";
import CheckoutSheet from "@/components/orders/CheckoutSheet";
import InquiryForm from "@/components/orders/InquiryForm";
import InquiryDialog from "@/components/orders/InquiryDialog";
import { normalizeInquiryForm } from "@/lib/orders/inquiries";
import type { StoreProduct } from "@/data/orders/storefronts";
import PublishStoreButton from "@/components/orders/PublishStoreButton";
import { useHidesBranding } from "@/lib/orders/branding";
import { useMerchantSetup } from "@/lib/orders/setup";
import { useCart } from "@/hooks/use-cart";
import { getStorefront } from "@/data/orders/storefronts";
import { usePublicStorefront, toStoreProduct } from "@/lib/orders/storefront";
import { useIndustryExperience } from "@/lib/orders/industries";
import { toast } from "sonner";
import { ITEM_ACTIONS, inquiryCta, requestTypeFor, resolveItemAction, type RequestType } from "@/lib/orders/paymentsMode";
import SiteRenderer, { siteThemeVars } from "@/components/orders/builder/SiteRenderer";
import { usePublishedDesign } from "@/lib/orders/builder/queries";
import StorefrontFavicon from "@/components/orders/builder/StorefrontFavicon";

const jsonLdCache = new Map<string, Record<string, unknown>[]>();

/** Structured data for a public storefront (cached so the head effect doesn't rerun each render). */
const storeJsonLd = (
  store: { name: string; slug: string; description: string; location: string; acceptingOrders?: boolean; products: { name: string; description: string; priceCents: number; availability: string }[] },
  isFood: boolean,
) => {
  const url = customerShareUrl("store", store.slug);
  const key = `${url}|${isFood}|${store.products.length}|${store.name}|${store.location}|${!!store.acceptingOrders}`;
  const hit = jsonLdCache.get(key);
  if (hit) return hit;
  const business: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": isFood ? "FoodEstablishment" : "LocalBusiness",
    name: store.name,
    url,
  };
  // Only sites that can take an order online advertise one.
  if (store.acceptingOrders) business.potentialAction = { "@type": "OrderAction", target: url };
  if (store.description) business.description = store.description;
  if (store.location) business.address = { "@type": "PostalAddress", addressLocality: store.location };
  const items = store.products.filter((p) => p.availability === "available").slice(0, 50);
  if (items.length) {
    business[isFood ? "hasMenu" : "makesOffer"] = isFood
      ? {
          "@type": "Menu",
          hasMenuItem: items.map((p) => ({
            "@type": "MenuItem",
            name: p.name,
            ...(p.description ? { description: p.description } : {}),
            offers: { "@type": "Offer", price: (p.priceCents / 100).toFixed(2), priceCurrency: "USD" },
          })),
        }
      : items.map((p) => ({
          "@type": "Offer",
          price: (p.priceCents / 100).toFixed(2),
          priceCurrency: "USD",
          itemOffered: { "@type": "Product", name: p.name },
        }));
  }
  const value = [
    business,
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Loumilab Sites", item: "https://loumilab.com/sites" },
        { "@type": "ListItem", position: 2, name: store.name, item: url },
      ],
    },
  ];
  jsonLdCache.set(key, value);
  return value;
};

/**
 * Reusable merchant storefront template. Live storefronts render from the
 * database; the seeded demo slugs still fall back to local sample data so the
 * marketing preview keeps working.
 */
const Storefront = () => {
  const { slug, page: pageSlug } = useParams<{ slug: string; page?: string }>();
  const [params] = useSearchParams();
  const { data: live, isLoading, isError } = usePublicStorefront(slug);
  /** Published builder design; stores without one keep the classic template. */
  const { data: design } = usePublishedDesign(slug);
  const demo = getStorefront(slug);
  const cart = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  /** The item (or general request) whose form is open. */
  const [inquiry, setInquiry] = useState<{ item: StoreProduct | null; type: RequestType } | null>(null);
  /** Owner-aware: the merchant viewing their own store gets a way back and a publish control. */
  const { data: setup } = useMerchantSetup();
  const isOwner = !!setup?.slug && setup.slug === slug;

  /** A live row exists whenever the visitor can read the store (public, paused, or owner preview). */
  const isLive = !!live;
  const status = live?.store.status ?? "setup";
  const isPublic = status === "published";
  const isPaused = status === "paused";

  const store = isLive
    ? {
        name: live.store.name,
        slug: live.store.slug,
        location: live.store.location ?? "",
        description: live.store.description ?? "",
        monogram: live.store.monogram ?? live.store.name.slice(0, 2).toUpperCase(),
        logoUrl: live.store.logo_url,
        acceptingOrders: isPublic && live.acceptingOrders,
        hours: live.store.hours ?? "",
        pickupInfo: live.store.pickup_info ?? (live.store.delivery_enabled ? "Delivery available" : "Pickup"),
        industrySlug: live.industrySlug,
        products: live.products.map(toStoreProduct),
      }
    : demo;


  const { industry, terms, workflow } = useIndustryExperience(store?.industrySlug);
  const hidesBranding = useHidesBranding({ merchantId: live?.store.merchant_id });
  /** Service businesses lead with a request → estimate flow, not a cart. */
  const requestLed = !!industry && !industry.is_food && /request|inquiry/i.test(workflow[0] ?? "");

  /**
   * Every item has its own button: its own setting, then the site default, then
   * the legacy behavior. Add to cart needs active payments; otherwise the item
   * shows the owner's fallback button. The server applies the same rule.
   */
  const paymentsActive = live ? live.acceptingOrders : true;
  const cta = inquiryCta(live?.inquiryCta);
  const actionFor = (p: StoreProduct) => resolveItemAction({
    itemAction: p.action, itemLabel: p.actionLabel, siteDefault: live?.defaultAction,
    requestLed, paymentsActive, fallback: live?.inquiryCta,
  });
  const anyCart = !!store?.products.some((p) => actionFor(p).action === "cart");
  /** No item can be bought online: the site reads as a catalog with a request form. */
  const catalogOnly = !anyCart && !requestLed;
  const inquiryFormConfig = useMemo(() => normalizeInquiryForm(live?.inquiryForm, live?.siteType), [live?.inquiryForm, live?.siteType]);
  const generalType: RequestType = requestLed ? "service" : (requestTypeFor(resolveItemAction({ itemAction: cta.key, paymentsActive: true }).action) ?? "contact");
  const describe = (type: RequestType) => ({
    title: ITEM_ACTIONS.find((a) => a.key === type)!.label,
    intro: type === "quote" ? "Tell the business what you need and they'll reply with a quote."
      : type === "service" ? "Tell the business what you need. Nothing is booked until they confirm with you."
      : type === "inquire" ? "Ask your question and the business will get back to you."
      : "Send a message and the business will get back to you.",
  });
  const onItem = (p: StoreProduct) => {
    const a = actionFor(p);
    const type = requestTypeFor(a.action);
    if (a.action === "cart") cart.add(p);
    else if (type) setInquiry({ item: p, type });
  };
  const themeVars = isLive && design ? siteThemeVars(design.theme) : undefined;
  const formTarget = { form: inquiryFormConfig, businessName: store?.name, slug: isLive && isPublic ? live.store.slug : undefined, storefrontId: live?.store.id };
  const catalogProps = {
    onAdd: onItem, actionFor, priceIsStarting: requestLed,
    quantity: (id: string) => cart.lines.find((l) => l.product.id === id)?.quantity ?? 0,
  };
  /** Sites with nothing to buy online end with a general request form. */
  const generalForm = !anyCart ? (
    <div id="store-inquiry" className="scroll-mt-24">
      <InquiryForm {...formTarget} requestType={generalType} heading={describe(generalType).title} intro={describe(generalType).intro} themeVars={themeVars} />
    </div>
  ) : null;

  useEffect(() => {
    if (params.get("checkout") === "cancelled") {
      toast.info("Checkout cancelled", { description: "Your cart is still here whenever you're ready." });
    }
  }, [params]);

  if (isLoading && !demo) {
    return (
      <Layout>
        <SEOHead title="Loumilab Sites Storefront" description="Order online from a local business on Loumilab Sites." path={`/orders/store/${slug ?? ""}`} />
        <section className="section-padding pt-16 text-center">
          <div className="section-container">
            <p className="text-muted-foreground">Loading store…</p>
          </div>
        </section>
      </Layout>
    );
  }

  if (!store) {
    return (
      <Layout>
        {/* A failed load (e.g. a crawler timeout) must not tell search engines the store is gone. */}
        <SEOHead
          title="Store Unavailable — Loumilab Sites"
          description="This storefront is not available right now."
          path={isError ? `/orders/store/${slug ?? ""}` : "/sites"}
          noindex={!isError}
        />
        <section className="section-padding pt-16 text-center">
          <div className="section-container">
            <h1 className="font-hero text-4xl font-semibold tracking-tight">This store is unavailable right now</h1>
            <p className="mt-4 text-muted-foreground">
              It may be paused for a short while, or the link may have changed. Please check back soon.
            </p>
            <Button asChild className="mt-8 rounded-full">
              <Link to="/sites">Explore Loumilab Sites</Link>
            </Button>
          </div>
        </section>
      </Layout>
    );
  }

  const checkout = () => {
    if (isLive) {
      if (!isPublic) {
        toast.info("Preview mode", { description: "Publish your store from the dashboard to take real orders." });
        return;
      }
      if (!live.acceptingOrders) {
        toast.error("Not accepting orders", { description: "This store has paused new orders." });
        return;
      }
      setCheckoutOpen(true);
      return;
    }
    toast.success("Order placed (demo)", {
      description: `${cart.count} item${cart.count > 1 ? "s" : ""} · this storefront is a preview, no payment was taken.`,
    });
    cart.clear();
  };


  const sitePage = pageSlug ? design?.pages?.find((p) => p.slug === pageSlug && !p.hidden) : undefined;
  if (pageSlug && design !== undefined && !sitePage) {
    return (
      <Layout>
        <SEOHead title={`Page not found — ${store.name}`} description={`This page isn't available on ${store.name}.`} path={`/orders/store/${store.slug}`} noindex />
        <section className="section-padding pt-16 text-center">
          <div className="section-container">
            <h1 className="font-hero text-4xl font-semibold tracking-tight">This page isn't available.</h1>
            <p className="mt-4 text-muted-foreground">It may have been renamed or hidden.</p>
            <Button asChild className="mt-8 rounded-full"><Link to={`/orders/store/${store.slug}`}>Go to {store.name}</Link></Button>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead
        title={sitePage ? (sitePage.seoTitle || `${sitePage.title} — ${store.name}`) : catalogOnly ? `${store.name} | Loumilab Sites` : `${store.name} — Order Online | Loumilab Sites`}
        description={(sitePage?.seoDescription || store.description || (catalogOnly ? `${store.name} on Loumilab Sites.` : `Order online from ${store.name} on Loumilab Sites.`)).slice(0, 160)}
        path={`/orders/store/${store.slug}${sitePage ? `/${sitePage.slug}` : ""}`}
        noindex={isLive && !isPublic}
        jsonLd={isLive && isPublic ? storeJsonLd(store, !!industry?.is_food) : undefined}
      />

      <section className={isLive && design ? "pt-6" : "pb-32 pt-14 lg:pt-16"}>
        <div className="section-container max-w-3xl">
          {params.get("from") === "local" && (
            <Link to="/sites/local" className="mb-6 inline-block text-sm font-medium text-muted-foreground hover:text-foreground">
              ← Found on Loumilab Local
            </Link>
          )}
          {!hidesBranding && (
            <Link
              to="/sites"
              className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft size={15} /> Powered by Loumilab Sites
            </Link>
          )}

          {isLive && !isPublic && (
            <div className="mt-6 rounded-2xl border border-border bg-secondary p-4 text-sm">
              <p className="font-display font-semibold">
                {isPaused ? "This store is temporarily unavailable" : "Preview — not published yet"}
              </p>
              <p className="mt-1 text-muted-foreground">
                {isPaused
                  ? "The business has paused this site. Please check back soon."
                  : "Only you can see this page. Publish whenever you're ready."}
              </p>
              {isOwner && setup && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <PublishStoreButton snapshot={setup} catalogLabel={terms.catalog} size="sm" />
                  <Button asChild size="sm" variant="ghost" className="rounded-full">
                    <Link to="/sites/dashboard">Back to dashboard</Link>
                  </Button>
                </div>
              )}
            </div>
          )}

          {isLive && isPublic && isOwner && (
            <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-border bg-secondary p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground">
                This is your live store, exactly as customers see it.
              </p>
              <Button asChild size="sm" variant="outline" className="rounded-full">
                <Link to="/sites/dashboard">Manage store</Link>
              </Button>
            </div>
          )}

          {!(isLive && design) && (<>
          <div className="mt-8">

            <StorefrontHeader store={store} hideOrderStatus={catalogOnly} />
          </div>

          <h2 className="mt-12 font-display text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {terms.catalog}
          </h2>

          {store.products.length === 0 ? (
            <p className="mt-5 rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground">
              This store hasn't published anything yet.
            </p>
          ) : (
            <div className="mt-5">
              <ProductCatalog products={store.products} {...catalogProps} />
            </div>
          )}

          {generalForm && <div className="mt-12">{generalForm}</div>}

          <p className="mt-10 text-sm text-muted-foreground">
            {store.pickupInfo} · {store.hours}
          </p>
          </>)}
        </div>
      </section>

      {isLive && design && (
        <div className="pb-32">
          <StorefrontFavicon url={design.brand?.favicon} />
          <SiteRenderer
            design={design}
            pageSlug={pageSlug ?? null}
            pageHref={(p) => `/orders/store/${store.slug}${p ? `/${p}` : ""}`}
            showBranding={!hidesBranding}
            store={{ name: store.name, logoUrl: "logoUrl" in store ? store.logoUrl : null, monogram: store.monogram, hours: store.hours, pickupInfo: store.pickupInfo, location: store.location }}
            renderProducts={({ featured }) => {
              return (
                <ProductCatalog products={store.products} featured={featured} themed {...catalogProps} />
              );
            }}
          />
          {generalForm && <div className="section-container mt-12 max-w-3xl">{generalForm}</div>}
        </div>
      )}

      {inquiry && (
        <InquiryDialog open onOpenChange={(o) => { if (!o) setInquiry(null); }} {...formTarget} themeVars={themeVars}
          requestType={inquiry.type} item={inquiry.item ? { id: isLive ? inquiry.item.id : null, name: inquiry.item.name } : null}
          title={inquiry.item ? `${describe(inquiry.type).title}: ${inquiry.item.name}` : describe(inquiry.type).title}
          description={describe(inquiry.type).intro} />
      )}

      {anyCart && (
        <CartBar count={cart.count} subtotalCents={cart.subtotalCents} ctaLabel="Place order" onCheckout={checkout} />
      )}

      {isLive && isPublic && anyCart && (
        <CheckoutSheet
          open={checkoutOpen}
          onOpenChange={setCheckoutOpen}
          store={live.store}
          lines={cart.lines}
          subtotalCents={cart.subtotalCents}
        />
      )}
    </Layout>
  );
};

export default Storefront;
