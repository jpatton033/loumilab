import heroPricing from "@/assets/heroes/pricing.jpg";
import CustomSolutions from "@/components/brand/CustomSolutions";
import { PageHero, ClosingCta } from "@/components/brand/flow/Flow";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import PricingTable from "@/components/orders/PricingTable";
import { pricingHeading } from "@/data/orders/pricing";
import { ORDERS_CTA } from "@/data/orders/cta";
import { trackCtaClick } from "@/lib/tracking";
import { MODULE_PRICES, SEPARATELY_PRICED } from "../../../supabase/functions/_shared/sitesPlans";

const FAQ = [
  ["Does Loumilab take a percentage of my sales?", "No. Every plan has 0% Loumilab platform fees — on products, food orders, invoices and every other sale."],
  ["What about Stripe fees?", "Stripe charges its own card processing fees, paid from your Stripe account. Loumilab doesn't add anything on top."],
  ["Do tips go to me?", "Yes. Tips belong entirely to you, subject to Stripe's processing fees."],
  ["Do product variants count as separate products?", "No. A shirt in five sizes and three colors counts as one product."],
  ["Do cart, checkout and product pages count toward my page limit?", "No. Only pages you create yourself count."],
  ["Does the Free plan expire?", "No. Free means free: no expiry date and no card needed."],
  ["How do the 7-day trials work?", "Try Plus or Pro free for seven days with no card. You're never charged unless you choose a paid plan. If you don't, you return to Free and nothing is deleted. Each business gets one trial."],
  ["How much does yearly billing save?", "20%. Plus is $144 a year (about $12 a month, saving $36) and Pro is $278.40 a year (about $23.20 a month, saving $69.60), paid upfront for 12 months. Add-ons are billed separately and aren't discounted."],
  ["What if I go over my plan's limit?", "Nothing is deleted and your site stays online. You just can't add more until you upgrade or remove some."],
] as const;

const cents = (c: number | null) => (c == null ? "Separately priced" : c === 0 ? "Free" : `$${c / 100}/mo`);

const OrdersPricing = () => (
  <Layout>
    <SEOHead
      title="Pricing | Loumilab Sites"
      description="Loumilab Sites: Free forever, Plus $15/month and Pro $29/month, 20% off yearly, and a 7-day free trial of Plus or Pro. 0% Loumilab platform fees."
      breadcrumbs={[{ name: "Home", path: "/" }, { name: "Loumilab Sites", path: "/sites" }, { name: "Pricing", path: "/sites/pricing" }]}
      path="/sites/pricing"
      jsonLd={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      }}
    />
    <PageHero image={heroPricing} imageAlt="Receipts, a brass calculator and a pencil on a travertine table" eyebrow={pricingHeading.eyebrow} title={pricingHeading.title} lede={pricingHeading.subtitle} links={[{ label: "Plans", to: "#plans" }, { label: "Compare", to: "/sites/compare/square" }]} />
    <section id="plans" className="section-container scroll-mt-24 pt-16 pb-12 lg:pt-24">
      <PricingTable />
      <p className="mt-6 text-sm text-muted-foreground">{pricingHeading.footnote}</p>
      <p className="mt-3 text-sm text-muted-foreground">Compare: <Link to="/sites/compare/square" className="font-semibold text-foreground hover:text-accent">vs. Square</Link> · <Link to="/sites/compare/shopify" className="font-semibold text-foreground hover:text-accent">vs. Shopify</Link> · <Link to="/sites/compare/toast" className="font-semibold text-foreground hover:text-accent">vs. Toast</Link></p>
    </section>

    <section className="section-container pb-12">
      <h2 className="text-2xl font-semibold sm:text-3xl">What you pay, and what you don't.</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          ["Loumilab platform fees", "0% on every plan."],
          ["Payment processing", "Charged by Stripe, paid from your Stripe account."],
          ["Delivery and service charges", "Set by you, kept by you."],
          ["Taxes and tips", "Collected for you. Tips are yours."],
          ["Subscription", "Free, $15 or $29 per month, or 20% less billed yearly. Try Plus or Pro free for 7 days."],
          ["Business tools", "Optional. Many are free; paid tools are billed monthly and can be cancelled anytime."],
        ].map(([t, b]) => (
          <li key={t} className="rounded-3xl border border-border bg-card p-5"><p className="font-semibold">{t}</p><p className="mt-1 text-sm text-muted-foreground">{b}</p></li>
        ))}
      </ul>
    </section>

    <section id="tools" className="section-container scroll-mt-24 pb-12">
      <h2 className="text-2xl font-semibold sm:text-3xl">Business tools.</h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">Add only what you need. Each add-on is billed monthly and can be turned off anytime. Pro includes Advanced Commerce and Advanced Analytics.</p>
      <div className="mt-6 divide-y divide-border rounded-3xl border border-border bg-card">
        {MODULE_PRICES.map((m) => (
          <div key={m.key} className="flex items-center justify-between p-4 text-sm">
            <span className="font-medium">{m.name}</span>
            <span className="text-muted-foreground">{m.monthlyPriceCents === 0 ? "Free" : `${m.key === "security" ? "From " : ""}${cents(m.monthlyPriceCents)}`}</span>
          </div>
        ))}
        {SEPARATELY_PRICED.map((m) => (
          <div key={m.name} className="flex items-center justify-between p-4 text-sm">
            <Link to={m.href} className="font-medium hover:underline">{m.name}</Link>
            <span className="text-muted-foreground">{m.note}</span>
          </div>
        ))}
      </div>
    </section>

    <section className="section-container pb-12">
      <h2 className="text-2xl font-semibold sm:text-3xl">Questions.</h2>
      <div className="mt-6 divide-y divide-border rounded-3xl border border-border bg-card">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group p-5">
            <summary className="cursor-pointer list-none font-medium">{q}</summary>
            <p className="mt-2 text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
    </section>

    <CustomSolutions context="sites_pricing" variant="closing" />

    <ClosingCta tone="dark" title="Start with a website. Build a business." lede={ORDERS_CTA.support} cta={{ label: ORDERS_CTA.label, to: ORDERS_CTA.href, onClick: () => trackCtaClick("pricing_page", ORDERS_CTA.variant) }} />
  </Layout>
);

export default OrdersPricing;
