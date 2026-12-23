import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Palette, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { trackSites } from "@/lib/tracking";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import Eyebrow from "@/components/brand/Eyebrow";
import { Button } from "@/components/ui/button";
import MetricCard from "@/components/orders/MetricCard";
import PayoutSetupCard from "@/components/orders/PayoutSetupCard";
import PaymentsPanel from "@/components/orders/PaymentsPanel";
import StorePanel from "@/components/orders/StorePanel";
import InquiriesPanel from "@/components/orders/InquiriesPanel";
import InquiryAnalytics from "@/components/orders/InquiryAnalytics";
import { isUnread } from "@/lib/orders/inquiries";
import OrderQueue from "@/components/orders/OrderQueue";
import LiveOrderQueue from "@/components/orders/LiveOrderQueue";
import OrderSummaryPanel from "@/components/orders/OrderSummaryPanel";
import AnalyticsPanel from "@/components/orders/AnalyticsPanel";
import EstimatesPanel from "@/components/orders/EstimatesPanel";
import LockedFeature from "@/components/orders/LockedFeature";
import MerchantMessages from "@/components/orders/MerchantMessages";
import MerchantContactCard from "@/components/orders/MerchantContactCard";
import LocalProfileCard from "@/components/orders/local/LocalProfileCard";
import {
  useMerchantConversations,
  unreadByOrder,
  totalUnread,
} from "@/lib/orders/messaging";
import {
  ORDER_STATUS_LABELS,
  useAdvanceOrder,
  useMerchantOrders,
  useOrderAnalytics,
  describeChange,
  type LiveOrderStatus,
} from "@/lib/orders/orders";
import { formatCents } from "@/lib/orders/storefront";
import { useReconcilePendingOrders } from "@/lib/orders/reconcile";

import {
  dashboardMetrics,
  demoOrders,
  nextStatus,
  ORDER_STATUSES,
  type MerchantOrder,
  type OrderStatus,
} from "@/data/orders/dashboard";
import { demoStorefront, formatMoney } from "@/data/orders/storefronts";
import {
  useIndustries,
  findIndustry,
  resolveTerms,
  resolveModules,
  resolveWorkflow,
  MODULE_LABELS,
  MODULE_ENTITLEMENT,
  type ModuleKey,
} from "@/lib/orders/industries";
import { useMyMerchant, useJobs, useAdvanceJob, useScheduleJob, nextJobStatus, JOB_STATUS_LABELS } from "@/lib/orders/commerce";
import JobScheduleControls from "@/components/orders/JobScheduleControls";
import CalendarIntegrationsCard from "@/components/orders/CalendarIntegrationsCard";
import { useJobCalendarEvents, syncJobToCalendar, retryFailedCalendarSyncs } from "@/lib/orders/calendarSync";
import { usePublicPlans } from "@/lib/orders/plans";
import { resolveEntitlements, isEnabled, type EntitlementKey } from "@/lib/orders/entitlements";
import SetupChecklist from "@/components/orders/SetupChecklist";
import { AgreementConsentCard } from "@/components/orders/AgreementConsent";
import StoreLink from "@/components/orders/StoreLink";
import PublishStoreButton from "@/components/orders/PublishStoreButton";
import { storePath } from "@/lib/orders/setup";
import { useMerchantSetup } from "@/lib/orders/setup";
import { useMerchantModules } from "@/lib/sites/useModules";
const CustomersPanel = lazy(() => import("@/components/sites/CustomersPanel"));
const AppointmentsPanel = lazy(() => import("@/components/sites/AppointmentsPanel"));
import { activeTools } from "@/lib/sites/modules";
import MerchantPromoCard from "@/components/orders/MerchantPromoCard";
import FeeProgressCard from "@/components/orders/FeeProgressCard";
import HelpDrawer from "@/components/orders/HelpDrawer";


type Filter = "All" | OrderStatus;
const filters: Filter[] = ["All", ...ORDER_STATUSES];

/** Order of the live status chips, active stages first. */
const LIVE_FILTER_ORDER: LiveOrderStatus[] = [
  "paid",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "refunded",
  "cancelled",
  "failed",
  "pending",
];

type RangeKey = "all" | "today" | "7" | "30";
const RANGE_DAYS: Record<RangeKey, number | null> = { all: null, today: 1, "7": 7, "30": 30 };
const RANGE_LABELS: Record<RangeKey, string> = {
  all: "All",
  today: "Last 24 hrs",
  "7": "7 days",
  "30": "30 days",
};
const FULFILMENT_LABELS = { all: "All", pickup: "Pickup", delivery: "Delivery" } as const;

const Dashboard = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<MerchantOrder[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [accepting, setAccepting] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  /** Links from request emails open the inbox directly. */
  const [activeModule, setActiveModule] = useState<ModuleKey | "messages" | "inquiries">(
    searchParams.get("tab") === "inquiries" || searchParams.get("request") ? "inquiries" : "orders");
  /** Order the merchant chose to message from the queue. */
  const [messageOrderId, setMessageOrderId] = useState<string | null>(null);
  /** Demo-only industry preview when the visitor has no merchant record. */
  const [previewIndustry, setPreviewIndustry] = useState(demoStorefront.industrySlug);

  // Returning from plan checkout, or following an upgrade link: say what happened and open Plan & payments.
  useEffect(() => {
    const subscribed = searchParams.get("subscribed"), cancelled = searchParams.get("billing") === "cancelled", tab = searchParams.get("tab");
    if (!subscribed && !cancelled && tab !== "payments") return;
    setActiveModule("payments");
    if (subscribed) {
      trackSites("checkout_completed", { plan: subscribed === "business" ? "pro" : "plus" });
      toast.success("Thank you. Your plan is being activated", { description: "It usually shows here within a minute. Your website and everything in it are unchanged." });
    } else if (cancelled) {
      trackSites("checkout_cancelled");
      toast("Checkout cancelled. Nothing was charged", { description: "Your website is saved exactly as you left it. You can pick a plan again anytime." });
    }
    setSearchParams((prev) => { const n = new URLSearchParams(prev); ["subscribed", "billing", "tab"].forEach((k) => n.delete(k)); return n; }, { replace: true });
  }, [searchParams, setSearchParams]);

  const { data: merchant } = useMyMerchant();
  const { data: industries } = useIndustries();
  const { data: plans } = usePublicPlans();


  const industrySlug = merchant?.industry_slug ?? previewIndustry;
  const industry = findIndustry(industries, industrySlug);
  const terms = resolveTerms(industry);
  const { data: siteMods } = useMerchantModules(merchant?.id);
  // Demo/preview (no merchant) and loading keep the full industry tool set.
  const modules = merchant && siteMods ? activeTools(resolveModules(industry), siteMods.state) : resolveModules(industry);
  const workflow = resolveWorkflow(industry);

  const plan = plans?.find((p) => p.slug === (merchant?.plan_slug ?? "launch")) ?? null;
  const entitlements = resolveEntitlements(plan);
  const messagingEnabled = isEnabled(entitlements, "messaging.enabled");
  const { data: conversations } = useMerchantConversations(merchant?.id, messagingEnabled);
  const unreadOrders = unreadByOrder(conversations);
  const unreadTotal = totalUnread(conversations);


  const { data: jobs, isLoading: jobsLoading } = useJobs(merchant?.id);
  const unreadRequests = (jobs ?? []).filter(isUnread).length;
  const advanceJob = useAdvanceJob(merchant?.id);
  const scheduleJob = useScheduleJob(merchant?.id);
  const calendarSyncOn = isEnabled(entitlements, "calendar.sync");
  const { data: calendarEvents, refetch: refetchCalendarEvents } = useJobCalendarEvents(calendarSyncOn ? merchant?.id : null);
  const retriedCalendar = useRef(false);
  useEffect(() => {
    if (!calendarSyncOn || !merchant?.id || retriedCalendar.current) return;
    retriedCalendar.current = true;
    void retryFailedCalendarSyncs().then(() => refetchCalendarEvents());
  }, [calendarSyncOn, merchant?.id, refetchCalendarEvents]);
  const { data: setup } = useMerchantSetup(terms.catalog);

  const {
    data: liveOrdersData,
    isFetching: ordersLoading,
    refetch: refetchOrders,
  } = useMerchantOrders(merchant?.id);
  const liveOrders = liveOrdersData ?? [];
  const analytics = useOrderAnalytics(liveOrdersData);
  // Self-heal orders left "Awaiting payment" by a missed Stripe notification.
  useReconcilePendingOrders(merchant?.id, liveOrders.filter((o) => o.status === "pending").length);
  const advanceOrder = useAdvanceOrder(merchant?.id);
  const [liveFilter, setLiveFilter] = useState<LiveOrderStatus | "all">("all");
  const [queueView, setQueueView] = useState<"orders" | "summary">("orders");
  const [fulfilmentFilter, setFulfilmentFilter] = useState<"all" | "pickup" | "delivery">("all");
  const [rangeFilter, setRangeFilter] = useState<RangeKey>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const liveFilters = useMemo<(LiveOrderStatus | "all")[]>(() => {
    const present = LIVE_FILTER_ORDER.filter((s) => liveOrders.some((o) => o.status === s));
    return ["all", ...present];
  }, [liveOrders]);

  const visibleLiveOrders = useMemo(() => {
    const days = RANGE_DAYS[rangeFilter];
    const from = days === null ? null : new Date(Date.now() - days * 86400000);
    return liveOrders.filter((o) => {
      if (liveFilter !== "all" && o.status !== liveFilter) return false;
      if (fulfilmentFilter !== "all" && o.fulfilment !== fulfilmentFilter) return false;
      if (from && new Date(o.paid_at ?? o.created_at) < from) return false;
      return true;
    });
  }, [liveOrders, liveFilter, fulfilmentFilter, rangeFilter]);

  const selectedOrders = useMemo(
    () => visibleLiveOrders.filter((o) => selectedIds.includes(o.id)),
    [visibleLiveOrders, selectedIds],
  );
  const summaryOrders = selectedOrders.length ? selectedOrders : visibleLiveOrders;

  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  useEffect(() => {
    if (liveFilter !== "all" && !liveFilters.includes(liveFilter)) setLiveFilter("all");
  }, [liveFilters, liveFilter]);

  useEffect(() => {
    if (activeModule !== "messages" && activeModule !== "inquiries" && !modules.includes(activeModule)) setActiveModule(modules[0] ?? "messages");
  }, [industrySlug]);

  useEffect(() => {
    if (queueView === "summary") {
      document.body.classList.add("print-prep-summary");
    } else {
      document.body.classList.remove("print-prep-summary");
    }
    return () => document.body.classList.remove("print-prep-summary");
  }, [queueView]);

  const visible = useMemo(
    () => (filter === "All" ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  );

  const advance = (orderId: string) =>
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus(o.status) } : o)));

  const openLive = liveOrders.filter((o) =>
    ["paid", "preparing", "ready", "out_for_delivery"].includes(o.status),
  );
  const openCount = merchant ? openLive.length : orders.filter((o) => o.status !== "Completed").length;
  const openValue = merchant
    ? openLive.reduce((sum, o) => sum + o.total_cents, 0)
    : orders
        .filter((o) => o.status !== "Completed")
        .reduce((sum, o) => sum + o.totalCents, 0);


  const moduleAllowed = (key: ModuleKey) => {
    const required = MODULE_ENTITLEMENT[key] as EntitlementKey | undefined;
    return !required || isEnabled(entitlements, required);
  };

  const transactionsLabel = terms.transactions;
  const firstOutstanding = setup?.tasks.find((t) => t.required && t.id !== "publish" && !t.done);

  return (
    <Layout>
      <SEOHead
        title="Orders Dashboard — Loumilab Sites"
        description="Manage incoming work, update statuses, and track daily revenue from one simple merchant dashboard."
        path="/sites/dashboard"
        noindex
      />

      <section className="section-padding pt-14 lg:pt-20">
        <div className="section-container">
          <Link
            to="/sites"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={15} /> Back to Orders
          </Link>

          <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
            <div>
              <Eyebrow>Merchant dashboard</Eyebrow>
              <h1 className="mt-5 font-hero text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">
                {merchant?.business_name ?? ""}
              </h1>
              <p className="mt-3 text-muted-foreground">
                {openCount} open {transactionsLabel.toLowerCase().replace(/s$/, "")}
                {openCount === 1 ? "" : "s"} · {formatMoney(openValue)} in the queue
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {industry?.name ?? "Food & Catering"} · {plan?.name ?? "Starter"} plan
              </p>
              <MerchantPromoCard merchantId={merchant?.id} />
              <FeeProgressCard enabled={Boolean(merchant?.id)} />
            </div>

            <div className="flex w-full flex-wrap items-center gap-3 lg:w-auto">
              {!merchant && (
                <>
                  <Button
                    variant={accepting ? "secondary" : "default"}
                    className="rounded-full"
                    onClick={() => setAccepting((v) => !v)}
                  >
                    {accepting
                      ? `Pause new ${transactionsLabel.toLowerCase()}`
                      : `Resume ${transactionsLabel.toLowerCase()}`}
                  </Button>
                  <Button variant="outline" asChild className="rounded-full">
                    <Link to={`/orders/store/${demoStorefront.slug}`}>
                      Preview storefront <ExternalLink size={15} />
                    </Link>
                  </Button>
                </>
              )}
              {merchant && setup?.slug && (
                <StoreLink slug={setup.slug} isPublic={setup.isPublic} variant="inline" />
              )}
              {merchant && setup?.slug && (
                <Button asChild size="lg" className="rounded-full">
                  <Link to="/sites/dashboard/website"><Palette size={15} /> Website builder</Link>
                </Button>
              )}
              {merchant && (
                <Button asChild variant="outline" size="lg" className="rounded-full">
                  <Link to="/sites/dashboard/modules">Modules</Link>
                </Button>
              )}
              {merchant && <HelpDrawer merchantId={merchant.id} />}
              <Button asChild variant="ghost" size="lg" className="rounded-full">
                <Link to={merchant ? "/sign-out?portal=orders" : "/orders/sign-in?next=/orders/dashboard"}>{merchant ? "Sign out" : "Sign in"}</Link>
              </Button>
            </div>
          </div>

          <div className="mt-8 space-y-6">
            <AgreementConsentCard merchantId={merchant?.id} />
            {setup && (
              <SetupChecklist
                snapshot={setup}
                catalogLabel={terms.catalog}
                onJump={(id) => {
                  if (id === "catalog") {
                    setActiveModule(
                      modules.find((m) => m === "menu" || m === "products" || m === "services") ?? modules[0],
                    );
                    return true;
                  }
                  if (id === "payments") {
                    setActiveModule("payments");
                    return true;
                  }
                  return false;
                }}
              />
            )}
          </div>



          {!merchant && (
            <div className="mt-6 rounded-2xl border border-border bg-secondary p-4 text-sm text-muted-foreground">
              <p>Demo dashboard with sample data. Actions update this screen only.</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">Preview industry:</span>
                {(industries ?? []).slice(0, 6).map((i) => (
                  <button
                    key={i.slug}
                    type="button"
                    onClick={() => setPreviewIndustry(i.slug)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      industrySlug === i.slug
                        ? "border-transparent bg-foreground text-background"
                        : "border-border hover:text-foreground"
                    }`}
                  >
                    {i.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {merchant ? (
              <>
                <MetricCard
                  label="Today's revenue"
                  value={formatCents(analytics.today.revenueCents, analytics.currency)}
                  delta={
                    describeChange(analytics.today.revenueCents, analytics.sameDayLastWeek.revenueCents) ??
                    "No sales yet today"
                  }
                />
                <MetricCard
                  label={transactionsLabel}
                  value={String(analytics.today.orders)}
                  delta={
                    analytics.awaitingAction
                      ? `${analytics.awaitingAction} still to finish`
                      : "Nothing waiting on you"
                  }
                />
                <MetricCard
                  label="Average order"
                  value={formatCents(analytics.today.averageCents, analytics.currency)}
                  delta={
                    describeChange(analytics.today.averageCents, analytics.sameDayLastWeek.averageCents) ??
                    `${formatCents(analytics.last30.averageCents, analytics.currency)} over 30 days`
                  }
                />
              </>
            ) : (
              dashboardMetrics.map((m) => (
                <MetricCard
                  key={m.id}
                  label={m.id === "orders" ? transactionsLabel : m.label}
                  value={m.value}
                  delta={m.delta}
                />
              ))
            )}
          </div>


          {/* Industry modules */}
          <div className="-mx-6 mt-10 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {modules.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveModule(key)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  activeModule === key
                    ? "border-transparent bg-foreground text-background"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {key === "orders" || key === "jobs"
                  ? transactionsLabel
                  : key === "menu" || key === "products" || key === "services"
                    ? terms.catalog
                    : MODULE_LABELS[key]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveModule("inquiries")}
              className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                activeModule === "inquiries"
                  ? "border-transparent bg-foreground text-background"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              Inquiries
              {unreadRequests > 0 && (
                <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground">
                  {unreadRequests}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveModule("messages")}
              className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                activeModule === "messages"
                  ? "border-transparent bg-foreground text-background"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              Messages
              {unreadTotal > 0 && (
                <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground">
                  {unreadTotal}
                </span>
              )}
            </button>
          </div>

          <div className="mt-6 space-y-6">
            {/* Transactions */}
            {(activeModule === "orders" || activeModule === "jobs") && (
              <>
                {merchant ? (
                  <>
                    <div className="sticky top-16 z-20 -mx-6 flex flex-wrap items-center gap-2 bg-background/95 px-6 py-3 backdrop-blur sm:mx-0 sm:px-0 print:hidden">
                      <div className="inline-flex rounded-full border border-border p-1">
                        {(["orders", "summary"] as const).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setQueueView(v)}
                            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                              queueView === v
                                ? "bg-foreground text-background"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {v === "orders" ? `${transactionsLabel} view` : "Summary view"}
                          </button>
                        ))}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto rounded-full"
                        disabled={ordersLoading}
                        onClick={() => void refetchOrders()}
                      >
                        <RefreshCw size={14} className={ordersLoading ? "animate-spin" : undefined} /> Refresh
                      </Button>
                    </div>

                    <div className="-mx-6 space-y-2 px-6 sm:mx-0 sm:px-0 print:hidden">
                      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                        {liveFilters.map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setLiveFilter(f)}
                            className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                              liveFilter === f
                                ? "border-transparent bg-foreground text-background"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {f === "all" ? "All" : ORDER_STATUS_LABELS[f]}
                            {f !== "all" && ` (${liveOrders.filter((o) => o.status === f).length})`}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                        {(["all", "pickup", "delivery"] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setFulfilmentFilter(f)}
                            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                              fulfilmentFilter === f
                                ? "border-foreground text-foreground"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {FULFILMENT_LABELS[f]}
                          </button>
                        ))}
                        <span className="mx-1 hidden w-px bg-border sm:block" />
                        {(["all", "today", "7", "30"] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setRangeFilter(f)}
                            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                              rangeFilter === f
                                ? "border-foreground text-foreground"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {RANGE_LABELS[f]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {queueView === "summary" ? (
                      <OrderSummaryPanel
                        orders={summaryOrders}
                        businessName={merchant.business_name}
                        isSelection={selectedOrders.length > 0}
                        onClearSelection={() => setSelectedIds([])}
                      />
                    ) : (
                      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-soft)]">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
                          <div className="min-w-0">
                            <p className="font-display font-semibold">{transactionsLabel}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{workflow.join(" → ")}</p>
                          </div>
                          {selectedOrders.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {selectedOrders.length} selected
                              </span>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="rounded-full"
                                onClick={() => setQueueView("summary")}
                              >
                                Prep summary
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="rounded-full"
                                onClick={() => setSelectedIds([])}
                              >
                                Clear
                              </Button>
                            </div>
                          )}
                        </div>
                        <LiveOrderQueue
                          orders={visibleLiveOrders}
                          storeSlug={setup?.slug}
                          pending={advanceOrder.isPending}
                          onAdvance={(order, status) => advanceOrder.mutate({ id: order.id, status })}
                          selectedIds={selectedIds}
                          onToggleSelect={toggleSelected}
                          unread={unreadOrders}
                          showCustomerEmail={!messagingEnabled}
                          onMessage={
                            messagingEnabled
                              ? (order) => {
                                  setMessageOrderId(order.id);
                                  setActiveModule("messages");
                                }
                              : undefined
                          }
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {filters.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFilter(f)}
                          className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                            filter === f
                              ? "border-transparent bg-foreground text-background"
                              : "border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {f}
                          {f !== "All" && ` (${orders.filter((o) => o.status === f).length})`}
                        </button>
                      ))}
                    </div>
                    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-soft)]">
                      <div className="border-b border-border px-5 py-4 sm:px-6">
                        <p className="font-display font-semibold">{transactionsLabel} queue</p>
                        <p className="mt-1 text-xs text-muted-foreground">{workflow.join(" → ")}</p>
                      </div>
                      <OrderQueue orders={visible} onAdvance={advance} />
                    </div>
                  </>
                )}

                {merchant && jobs?.length ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
                    <div>
                      <p className="font-display font-semibold">Requests from your website</p>
                      <p className="mt-1 text-sm text-muted-foreground">{jobs.length} in Inquiries &amp; Requests{unreadRequests ? ` · ${unreadRequests} unread` : ""}. Schedule and move work forward from each request.</p>
                    </div>
                    <Button variant="outline" size="sm" className="rounded-full" onClick={() => setActiveModule("inquiries")}>Open Inquiries &amp; Requests</Button>
                  </div>
                ) : null}
              </>
            )}


            {/* Inquiries & Requests: every plan */}
            {activeModule === "inquiries" &&
              (merchant ? (
                <InquiriesPanel
                  merchantId={merchant.id}
                  businessName={merchant.business_name}
                  jobs={jobs ?? []}
                  loading={jobsLoading}
                  messagingEnabled={messagingEnabled}
                  renderWorkTools={modules.includes("jobs") ? (job) => (
                    <>
                            <JobScheduleControls
                              job={job}
                              businessName={merchant.business_name}
                              industrySlug={industrySlug}
                              onSave={(scheduled_for) => scheduleJob.mutate({ id: job.id, scheduled_for })}
                              syncStatus={calendarSyncOn ? calendarEvents?.[job.id]?.sync_status : null}
                              onRetry={() => void syncJobToCalendar(job.id).then(() => refetchCalendarEvents())}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-full"
                              onClick={() => advanceJob.mutate({ id: job.id, status: nextJobStatus(job.status) })}
                            >
                              Move to {JOB_STATUS_LABELS[nextJobStatus(job.status)]}
                            </Button>
                    </>
                  ) : undefined}
                />
              ) : (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
                  <p className="font-display font-semibold">Inquiries &amp; Requests</p>
                  <p className="mt-2 text-sm text-muted-foreground">Sign in with your business account to see quote requests, questions and service requests from your website.</p>
                </div>
              ))}

            {/* Catalog */}
            {(activeModule === "menu" || activeModule === "products" || activeModule === "services") && (
              <StorePanel
                merchantId={merchant?.id}
                businessName={merchant?.business_name}
                catalogLabel={terms.catalog}
                itemLabel={terms.catalogItem}
                priceOptional={!industry?.is_food}
                siteType={merchant?.site_type}
              />

            )}

            {/* Estimates */}
            {activeModule === "estimates" &&
              (moduleAllowed("estimates") ? (
                merchant ? (
                  <EstimatesPanel
                    merchantId={merchant.id}
                    depositsEnabled={isEnabled(entitlements, "deposits.enabled")}
                    invoicingEnabled={isEnabled(entitlements, "invoicing.enabled")}
                  />
                ) : (
                  <div className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground sm:p-8">
                    Sign in with a merchant account to send estimates, collect deposits and invoice balances.
                  </div>
                )
              ) : (
                <LockedFeature
                  entitlement="quotes.enabled"
                  description={`Send priced estimates, collect a deposit and invoice the balance for every ${terms.transaction.toLowerCase()}.`}
                />
              ))}

            {/* Schedule */}
            {activeModule === "schedule" && (
              <div className="space-y-4">
                {merchant && calendarSyncOn ? (
                  <CalendarIntegrationsCard merchantId={merchant.id} />
                ) : (
                  <LockedFeature entitlement="calendar.sync" description="Connect your Google or Outlook calendar and sync appointments automatically." />
                )}
                {moduleAllowed("schedule") ? (
                  <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
                    <p className="font-display font-semibold">{terms.schedule}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Approved work appears here with its {terms.schedule.toLowerCase()} and {terms.location.toLowerCase()}.
                    </p>
                  </div>
                ) : (
                  <LockedFeature
                    entitlement="orders.scheduling"
                    description={`Let customers book a ${terms.schedule.toLowerCase()} and keep your day organised.`}
                  />
                )}
              </div>
            )}

            {activeModule === "customers" && (
              !isEnabled(entitlements, "customer_insights.enabled") ? (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
                  <p className="font-display font-semibold">{terms.customer}s</p>
                  <LockedFeature
                    className="mt-5"
                    entitlement="customer_insights.enabled"
                    description="See repeat customers, lifetime value and who to follow up with."
                  />
                </div>
              ) : merchant ? (
                <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
                  <CustomersPanel merchantId={merchant.id} label={terms.customer} crm={!!siteMods?.state.crm} />
                </Suspense>
              ) : (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
                  <p className="font-display font-semibold">{terms.customer}s</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Customers from your orders and job requests are saved automatically. Turn on Customer Management to see them in one list with tags, notes, history, import, export and merging.
                  </p>
                  <Button asChild size="sm" className="mt-4"><Link to="/sites/dashboard/modules">Open Modules</Link></Button>
                </div>
              )
            )}

            {activeModule === "bookings" && merchant && (
              <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
                <AppointmentsPanel merchantId={merchant.id} bookingUrl={setup?.slug ? `/orders/book/${setup.slug}` : undefined} />
              </Suspense>
            )}

            {activeModule === "payments" && <div className="mb-6"><PayoutSetupCard /></div>}
            {activeModule === "payments" && (
              <PaymentsPanel merchantId={merchant?.id} planSlug={merchant?.plan_slug} />
            )}

            {activeModule === "analytics" &&
              (merchant ? (
                <div className="space-y-6">
                  <AnalyticsPanel
                    analytics={analytics}
                    transactionsLabel={transactionsLabel}
                    catalogItemLabel={terms.catalogItem}
                  />
                  <InquiryAnalytics merchantId={merchant.id} />
                  {!isEnabled(entitlements, "exports.enabled") && (
                    <LockedFeature
                      entitlement="exports.enabled"
                      description="Download your data as CSV for accounting and reporting."
                    />
                  )}
                </div>
              ) : (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
                  <p className="font-display font-semibold">Analytics</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Revenue, {transactionsLabel.toLowerCase()} volume, best sellers and repeat rate appear
                    here once you are signed in with your business account.
                  </p>
                </div>
              ))}

            {/* Customer messaging */}
            {activeModule === "messages" &&
              (!merchant ? (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
                  <p className="font-display font-semibold">Messages</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Sign in with your business account to message customers about their orders.
                  </p>
                </div>
              ) : messagingEnabled ? (
                <MerchantMessages
                  merchantId={merchant.id}
                  businessName={merchant.business_name}
                  startOrderId={messageOrderId}
                  onStartHandled={() => setMessageOrderId(null)}
                />
              ) : (
                <LockedFeature
                  entitlement="messaging.enabled"
                  description="Message customers about their orders inside Loumilab Sites, without sharing personal phone numbers. On your current plan, each order shows the customer's email so you can still reach them."
                />
              ))}

            {merchant && <LocalProfileCard merchantId={merchant.id} standalone={!setup?.storefrontId} />}
            {merchant && <MerchantContactCard merchantId={merchant.id} />}
          </div>
        </div>
      </section>

      {/* Mobile: one always-visible next action so nothing important is buried. */}
      {merchant && setup && (
        <div className="sticky bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
          {!setup.canPublish ? (
            firstOutstanding ? (
              <Button
                className="w-full rounded-full"
                onClick={() => {
                  if (firstOutstanding.id === "catalog") {
                    setActiveModule(
                      modules.find((m) => m === "menu" || m === "products" || m === "services") ?? modules[0],
                    );
                  } else if (firstOutstanding.id === "payments") {
                    setActiveModule("payments");
                  } else {
                    navigate(firstOutstanding.href);
                    return;
                  }
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Continue setup: {firstOutstanding.id === "catalog" ? terms.catalog : firstOutstanding.label}
              </Button>
            ) : null
          ) : setup.isPublic ? (
            <Button asChild className="w-full rounded-full">
              <Link to={storePath(setup.slug ?? "")}>
                View live store <ExternalLink size={15} />
              </Link>
            </Button>
          ) : (
            <PublishStoreButton
              snapshot={setup}
              catalogLabel={terms.catalog}
              size="default"
              className="w-full"
            />
          )}
        </div>
      )}
    </Layout>
  );
};

export default Dashboard;
