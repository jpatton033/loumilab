import { customerHost, customerHref, customerUrl } from "@/lib/siteAddress";
import PromoBanner from "@/components/orders/PromoBanner";
import { track, trackBuilderStarted, trackSites } from "@/lib/tracking";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import Eyebrow from "@/components/brand/Eyebrow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ImageUpload from "@/components/orders/ImageUpload";
import StoreStatusBadge from "@/components/orders/StoreStatusBadge";
import StoreLink from "@/components/orders/StoreLink";
import PublishStoreButton from "@/components/orders/PublishStoreButton";
import PayoutSetupCard from "@/components/orders/PayoutSetupCard";
import AgreementConsent from "@/components/orders/AgreementConsent";
import { useAcceptAgreements, useAgreementStatus } from "@/lib/orders/agreements";
import { formatMoney } from "@/data/orders/storefronts";
import { usePublicPlans, planPriceLabel, planPeriodLabel, formatFeeBps } from "@/lib/orders/plans";
import { useSaveStoreSetup, useOnboardingPrefill, type OnboardingItem } from "@/lib/orders/store-admin";
import { useMerchantSetup, SETUP_STEP_INDEX } from "@/lib/orders/setup";
import { supabase } from "@/integrations/supabase/client";
import {
  useIndustries,
  groupIndustries,
  findIndustry,
  resolveTerms,
  resolveWorkflow,
  PURCHASE_MODELS,
} from "@/lib/orders/industries";
import { toast } from "sonner";
import SetupDesigner from "@/components/orders/builder/SetupDesigner";
import { SitePreview } from "@/components/orders/showcase/SitePreview";
import { initialSetupDesign, setPendingDesign, setupProducts, withSetupDetails } from "@/lib/orders/builder/presets";
import { getPendingTemplate } from "@/lib/orders/builder/queries";
import type { Design } from "@/lib/orders/builder/schema";
import { Monitor, Smartphone, Eye } from "lucide-react";
import { SITE_TYPES, findSiteType, orderGroupsForType, siteTypeForIndustry, type SiteTypeId } from "@/lib/orders/siteTypes";
import { findTemplate } from "@/lib/orders/builder/templates";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { startTrial, subscribeToPlan } from "@/lib/orders/billing";
import { billingFromParams, planSlugFromParams } from "@/lib/orders/planParam";

const DRAFT_KEY = "loumilab-orders-onboarding-draft-v2";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 40);

interface OnboardingDraft {
  step: number;
  siteType?: SiteTypeId | null;
  industrySlug: string;
  purchaseModels: string[];
  name: string;
  category: string;
  location: string;
  description: string;
  logoUrl: string | null;
  items: OnboardingItem[];
  hours: string;
  pickupInfo: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryFee: string;
  planSlug: string | null;
  billing?: "month" | "year";
}

const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const readDraft = (): OnboardingDraft | null => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingDraft & { savedAt?: number };
    // Drafts only bridge a sign-in round trip; stale ones are discarded.
    if (!parsed.savedAt || Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const GetStarted = () => {
  const navigate = useNavigate();
  const restored = useRef<OnboardingDraft | null>(readDraft());
  const saved = restored.current;

  const [step, setStep] = useState(saved?.step ?? 0);
  const [email, setEmail] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  // ?industry= (from the Live Preview) applies only to fresh visitors; a draft or saved store wins.
  const [industrySlug, setIndustrySlug] = useState(() => {
    if (saved?.industrySlug) return saved.industrySlug;
    if (typeof window === "undefined") return "food-catering";
    const q = new URLSearchParams(window.location.search);
    const s = q.get("industry");
    if (s && /^[a-z-]{2,40}$/.test(s)) return s;
    // A website type chosen on the Sites page (a design or an experience) brings its own category, not the food default.
    return findSiteType(q.get("type") as SiteTypeId)?.defaultIndustry ?? "food-catering";
  });
  // ?type= (from the Sites homepage experiences) applies only to fresh visitors.
  const [siteType, setSiteType] = useState<SiteTypeId | null>(() => {
    if (saved?.siteType) return saved.siteType;
    if (typeof window === "undefined") return null;
    return findSiteType(new URLSearchParams(window.location.search).get("type") as SiteTypeId)?.id ?? null;
  });
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [purchaseModels, setPurchaseModels] = useState<string[]>(saved?.purchaseModels ?? ["products"]);
  // A name typed on the Orders homepage ("Try it here") carries in via ?name=,
  // but only for fresh visitors — a draft or a saved store always wins.
  const [name, setName] = useState(() => {
    if (saved?.name) return saved.name;
    if (typeof window === "undefined") return "";
    const n = new URLSearchParams(window.location.search).get("name");
    return n ? n.trim().slice(0, 60) : "";
  });
  const [category, setCategory] = useState(saved?.category ?? "");
  const [location, setLocation] = useState(saved?.location ?? "");
  const [description, setDescription] = useState(saved?.description ?? "");
  const [logoUrl, setLogoUrl] = useState<string | null>(saved?.logoUrl ?? null);
  const [items, setItems] = useState<OnboardingItem[]>(saved?.items ?? [{ name: "", price: "" }]);
  const [hours, setHours] = useState(saved?.hours ?? "Fri–Sun · 4–9 PM");
  const [pickupInfo, setPickupInfo] = useState(saved?.pickupInfo ?? "Pickup only");
  const [pickupEnabled, setPickupEnabled] = useState(saved?.pickupEnabled ?? true);
  const [deliveryEnabled, setDeliveryEnabled] = useState(saved?.deliveryEnabled ?? false);
  const [deliveryFee, setDeliveryFee] = useState(saved?.deliveryFee ?? "");
  // A plan chosen on a pricing button or plan card wins over an earlier draft and is never asked for again.
  const linkedPlan = useRef(typeof window === "undefined" ? null : planSlugFromParams(new URLSearchParams(window.location.search)));
  const [planSlug, setPlanSlug] = useState<string | null>(linkedPlan.current ?? saved?.planSlug ?? null);
  /** True until the industry-default effect has run once, so a restored draft wins. */
  const keepRestoredModels = useRef(!!saved);

  const { data: agreementStatus } = useAgreementStatus();
  const acceptAgreements = useAcceptAgreements();
  const [agreed, setAgreed] = useState(false);

  const { data: industries } = useIndustries();
  const { data: plans } = usePublicPlans();
  const saveSetup = useSaveStoreSetup();

  const industry = findIndustry(industries, industrySlug);
  const terms = resolveTerms(industry);
  const workflow = resolveWorkflow(industry);
  const groups = useMemo(() => groupIndustries(industries ?? []), [industries]);
  const currentType = findSiteType(siteType);
  const groupSplit = useMemo(() => orderGroupsForType(groups, currentType), [groups, currentType]);
  const { data: setup } = useMerchantSetup(terms.catalog);

  const signedIn = !!email;

  const merchantId = setup?.merchantId ?? undefined;

  // Session — the wizard saves progress the moment a merchant is signed in.
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setEmail(data.user?.email ?? null);
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Default the purchase models to whatever the chosen industry usually does.
  useEffect(() => {
    if (keepRestoredModels.current) {
      keepRestoredModels.current = false;
      return;
    }
    if (industry?.default_purchase_models?.length) {
      setPurchaseModels(industry.default_purchase_models);
    }
  }, [industry?.slug]);

  useEffect(() => {
    if (!planSlug && plans?.length) setPlanSlug(plans[1]?.slug ?? plans[0].slug);
  }, [plans, planSlug]);

  // A merchant who already has a store sees their saved details, not a blank
  // form — otherwise the auto-save would overwrite real data with defaults.
  const { data: prefill, isFetched: prefillReady } = useOnboardingPrefill();
  // A browser draft only fills in for visitors without a saved store: once a
  // store exists on file, it always wins over whatever this browser kept.
  const hydrated = useRef(false);
  useEffect(() => {
    if (hydrated.current || !prefill) return;
    if (saved && !prefill.businessName) return;
    hydrated.current = true;
    keepRestoredModels.current = true;
    setIndustrySlug(prefill.industrySlug);
    if (prefill.businessName) setSiteType((findSiteType(prefill.siteType)?.id ?? siteTypeForIndustry(prefill.industrySlug, findIndustry(industries, prefill.industrySlug)?.group_label)));
    if (prefill.purchaseModels.length) setPurchaseModels(prefill.purchaseModels);
    if (prefill.planSlug && !linkedPlan.current) setPlanSlug(prefill.planSlug);
    if (prefill.businessName) setName(prefill.businessName);
    if (prefill.category) setCategory(prefill.category);
    if (prefill.location) setLocation(prefill.location);
    if (prefill.description) setDescription(prefill.description);
    if (prefill.logoUrl) setLogoUrl(prefill.logoUrl);
    if (prefill.hours) setHours(prefill.hours);
    if (prefill.pickupInfo) setPickupInfo(prefill.pickupInfo);
    setPickupEnabled(prefill.pickupEnabled);
    setDeliveryEnabled(prefill.deliveryEnabled);
    if (prefill.deliveryFee) setDeliveryFee(prefill.deliveryFee);
    if (prefill.items.length) setItems(prefill.items);
  }, [prefill]);


  const stepTitles = [
    "Your website",
    "How customers buy",
    "Business information",
    "Store details & branding",
    `Add your ${terms.catalog.toLowerCase()}`,
    industry?.is_food ? "Fulfilment & hours" : "Availability",
    "Save your website",
    "Payments (optional)",
    "Choose your plan",
    "Preview & publish",
  ];
  const lastStep = stepTitles.length - 1;

  // Returning merchants pick up at the first unfinished step, and dashboard
  // links can point straight at one (?step=5).
  const [params] = useSearchParams();
  const stepParam = params.get("step");
  const [billing, setBilling] = useState<"month" | "year">(() => billingFromParams(params, saved?.billing));
  const [trialStarted, setTrialStarted] = useState(false);
  const jumped = useRef(false);
  const [resumed, setResumed] = useState(false);
  useEffect(() => {
    if (jumped.current) return;
    if (stepParam !== null && Number.isFinite(Number(stepParam))) {
      jumped.current = true;
      setStep(Math.min(lastStep, Math.max(0, Number(stepParam))));
      return;
    }
    if (!setup?.merchantId) return;
    jumped.current = true;
    const outstanding = setup.tasks.find((t) => t.required && t.id !== "publish" && !t.done);
    const next = outstanding ? SETUP_STEP_INDEX[outstanding.id] : lastStep;
    if (next > 0) {
      setStep(next);
      setResumed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setup?.merchantId, stepParam]);

  useEffect(() => {
    if (agreementStatus?.accepted) setAgreed(true);
  }, [agreementStatus?.accepted]);

  const slug = useMemo(() => slugify(name) || "your-store", [name]);
  const monogram = useMemo(
    () =>
      name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase())
        .join("") || "LO",
    [name]
  );

  const canContinue =
    (step === 6 && signedIn && agreed) ||
    (step === 0 && !!siteType && !!industrySlug) ||
    (step === 1 && purchaseModels.length > 0) ||
    (step === 2 && name.trim().length > 1) ||
    (step === 3 && description.trim().length > 4) ||
    (step === 5 && (pickupEnabled || deliveryEnabled)) ||
    step === 4 ||
    step === 7 ||
    step === 8;

  const updateItem = (i: number, patch: Partial<OnboardingItem>) =>
    setItems((prev) => prev.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));

  const toggleModel = (id: string) =>
    setPurchaseModels((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));

  const previewStore = {
    name: name || "Your Store",
    location: location || "Your city",
    description: description || `Tell customers what you offer and why they'll come back.`,
    monogram,
    logoUrl,
    acceptingOrders: setup?.isPublic ?? false,
    hours,
    pickupInfo,
  };

  const selectedPlan = plans?.find((p) => p.slug === planSlug) ?? null;
  const [subscribing, setSubscribing] = useState(false);
  const namedItems = items.filter((i) => i.name.trim());
  // Live preview: the real website renderer, with the merchant's own look and details.
  const [design, setDesignState] = useState<Design>(() => initialSetupDesign(getPendingTemplate(), industrySlug));
  const setDesign = (d: Design) => { setDesignState(d); setPendingDesign(d); };
  /** Picks a website type: starting category, purchase options and design follow, all changeable later. */
  const chooseSiteType = (id: SiteTypeId) => {
    if (id === siteType) return;
    const t = findSiteType(id)!;
    setSiteType(id);
    setShowAllGroups(false);
    const current = findIndustry(industries, industrySlug);
    if (!current || !t.groups.includes(current.group_label)) {
      if (t.defaultIndustry !== industrySlug) keepRestoredModels.current = true;
      setIndustrySlug(t.defaultIndustry);
    }
    setPurchaseModels(t.purchaseModels);
    setDesign(findTemplate(t.template).build());
  };
  const [previewViewport, setPreviewViewport] = useState<"mobile" | "desktop">("mobile");
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewDesign = useMemo(() => withSetupDetails(design, { name, description, category, location }), [design, name, description, category, location]);
  const livePreview = (vp: "mobile" | "desktop") => (
    <SitePreview design={previewDesign} storeName={previewStore.name} products={setupProducts(items)} viewport={vp}
      store={{ logoUrl, location: previewStore.location, hours, pickupInfo, monogram }}
      emptyText={`Your ${terms.catalog.toLowerCase()} will appear here.`} />
  );

  const stepCardRef = useRef<HTMLDivElement>(null);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const el = stepCardRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const headerOffset = window.innerWidth >= 1024 ? 104 : 88;
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }, [step]);

  const snapshot = (): OnboardingDraft => ({
    step,
    siteType,
    industrySlug,
    purchaseModels,
    name,
    category,
    location,
    description,
    logoUrl,
    items,
    hours,
    pickupInfo,
    pickupEnabled,
    deliveryEnabled,
    deliveryFee,
    planSlug,
    billing,
  });

  // Answers survive a sign-in round trip and an accidental refresh.
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...snapshot(), savedAt: Date.now() }));
    } catch {
      // Storage unavailable — progress still saves to the merchant record.
    }
  });

  const setupPayload = () => ({
    businessName: name,
    slug,
    industrySlug,
    purchaseModels,
    siteType,
    planSlug,
    category,
    location,
    description,
    hours,
    pickupInfo,
    logoUrl,
    pickupEnabled,
    deliveryEnabled,
    deliveryFee,
    items,
  });

  /** Persists whatever is filled in so far. Silent unless it fails. */
  const persist = async (silent = true) => {
    if (!signedIn || name.trim().length < 2) return false;
    // Never save before saved details have had a chance to load.
    if (!prefillReady) return false;
    try {
      await saveSetup.mutateAsync(setupPayload());
      return true;
    } catch (error) {
      if (!silent) {
        toast.error("Couldn't save your store", {
          description: error instanceof Error ? error.message : "Please try again in a moment.",
        });
      }
      return false;
    }
  };

  const goToSignIn = (mode: "signup" | "signin") =>
    navigate(`/orders/sign-in?${mode === "signup" ? "mode=signup&" : ""}next=${encodeURIComponent("/sites/get-started?step=6")}`);

  const advance = async () => {
    if (step === 6 && agreed && !agreementStatus?.accepted) {
      acceptAgreements.mutate(undefined, {
        onError: (error) =>
          toast.error("Couldn't record your agreement", {
            description: error instanceof Error ? error.message : "Please try again.",
          }),
      });
    }
    // Once the visitor is moving through the steps themselves, saving their site must never jump them elsewhere.
    jumped.current = true;
    if (step >= 2) void persist();
    if (step === 0) { track("StartOnboarding"); trackBuilderStarted(); }
    setStep((s) => Math.min(lastStep, s + 1));
  };

  const finishSaving = async () => {
    const ok = await persist(false);
    if (ok) {
      toast.success("Everything is saved", {
        description: setup?.canPublish
          ? "You're ready to publish whenever you like."
          : "Pick up where you left off from your dashboard any time.",
      });
    }
    return ok;
  };

  const busy = saveSetup.isPending;

  return (
    <Layout>
      <SEOHead
        title="Get Started with Loumilab Sites | Create Your Website"
        description="Set up your Loumilab Sites storefront in a few guided steps: create your account, add business details and what you offer, and publish. Connect payments whenever you're ready."
        path="/sites/get-started"
        jsonLd={GET_STARTED_JSONLD}
      />

      <section className="section-padding pt-6 sm:pt-14 lg:pt-20">
        <div className="section-container">
          <Link
            to="/sites"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={15} /> Back to Loumilab Sites
          </Link>

          <div className="mt-5 max-w-2xl sm:mt-8">
            <Eyebrow>Create your website</Eyebrow>
            <h1 className="mt-3 font-hero text-3xl font-semibold leading-tight tracking-tight sm:mt-5 sm:text-4xl lg:text-6xl">
              {name.trim() ? `Let's build ${name.trim()}.` : "Let's build your website."}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:mt-5 sm:text-lg">
              No account or card needed to start.{" "}
              <span className="hidden sm:inline">Build your website first and watch it take shape in the preview,
              then save it with a free account. </span>It stays private until you publish.
            </p>
            <PromoBanner surface={step === 0 ? "onboarding" : "builder"} className="mt-6" />
          </div>

          {/* Progress */}
          {/* Phones: one slim row of steps, so the first choice is on screen straight away */}
          <nav aria-label="Store setup progress" className="mt-5 flex gap-1 sm:hidden">
            {stepTitles.map((title, i) => (
              <button
                key={title}
                type="button"
                data-testid="setup-step-segment"
                aria-label={`Step ${i + 1} of ${stepTitles.length}: ${title}`}
                aria-current={i === step ? "step" : undefined}
                disabled={i > step}
                onClick={() => i <= step && setStep(i)}
                className="flex h-9 min-w-0 flex-1 items-center"
              >
                <span aria-hidden="true" className={`h-1.5 w-full rounded-full ${i === step ? "bg-foreground" : i < step ? "bg-accent" : "bg-border"}`} />
              </button>
            ))}
          </nav>

          <nav aria-label="Store setup progress" className="mt-12 hidden gap-2 sm:flex sm:flex-wrap">
            {stepTitles.map((title, i) => (
              <Button
                key={title}
                type="button"
                variant="outline"
                aria-label={`Step ${i + 1} of ${stepTitles.length}: ${title}`}
                aria-current={i === step ? "step" : undefined}
                disabled={i > step}
                onClick={() => i <= step && setStep(i)}
                className={`h-auto min-w-0 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-100 ${
                  i === step
                    ? "border-transparent bg-foreground text-background"
                    : i < step
                      ? "border-accent/20 bg-accent/10 text-accent"
                      : "border-border text-muted-foreground"
                }`}
              >
                <span aria-hidden="true">
                  {i < step ? <Check size={12} className="mr-1 inline" /> : `${i + 1}. `}
                  {title}
                </span>
              </Button>
            ))}
          </nav>

          <div className="mt-3 grid grid-cols-1 gap-10 sm:mt-10 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Form */}
            <div
              ref={stepCardRef}
              className="min-w-0 break-words rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-7 lg:p-9"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold max-sm:min-w-0 max-sm:flex-1">
                  Step {step + 1} of {stepTitles.length} — {stepTitles[step]}
                </h2>
                {setup?.merchantId && <StoreStatusBadge status={setup.status} />}
                {/* Phones: the preview opens from here, clear of the Back and Continue buttons */}
                <Button type="button" variant="outline" size="sm" onClick={() => setPreviewOpen(true)} className="min-h-11 rounded-full sm:hidden"><Eye size={16} /> Preview</Button>
              </div>

              {resumed && (
                <p className="mt-3 rounded-2xl border border-border bg-secondary px-4 py-3 text-sm text-muted-foreground">
                  Picking up where you left off — everything you saved before is still here.
                </p>
              )}


              <div className="mt-7 space-y-5">
                {step === 6 && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-border bg-secondary p-4">
                      <p className="font-display text-sm font-semibold">
                        {name.trim() || "Your store"} · {namedItems.length} {terms.catalog.toLowerCase()} ·{" "}
                        {[pickupEnabled && (industry?.is_food ? "Pickup" : "On-site"), deliveryEnabled && (industry?.is_food ? "Delivery" : "Travel")]
                          .filter(Boolean)
                          .join(" & ") || "No fulfilment yet"}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Looking good. Create a free account to save it — you'll come right back here with
                        everything filled in.
                      </p>
                    </div>
                    {!authChecked ? (
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 size={15} className="animate-spin" /> Checking your account…
                      </p>
                    ) : signedIn ? (
                      <div className="rounded-2xl border border-accent/20 bg-accent/5 p-5">
                        <p className="flex items-center gap-2 font-display text-sm font-semibold text-accent">
                          <Check size={15} /> Signed in as {email}
                        </p>
                        <p className="mt-2 text-sm text-muted-foreground">
                          We'll send a short welcome email once your merchant account is created.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-3">
                        <Button type="button" className="h-auto min-h-11 max-w-full whitespace-normal rounded-full sm:min-h-0" onClick={() => goToSignIn("signup")}>
                          Create your account <ArrowRight size={16} />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-auto min-h-11 max-w-full whitespace-normal rounded-full sm:min-h-0"
                          onClick={() => goToSignIn("signin")}
                        >
                          I already have one
                        </Button>
                      </div>
                    )}
                    {signedIn && (
                      <div className="rounded-2xl border border-border bg-secondary p-5">
                        <AgreementConsent checked={agreed} onCheckedChange={setAgreed} />
                        {!agreed && (
                          <p className="mt-3 text-xs text-muted-foreground">
                            Required to continue — it takes one tick.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {step === 0 && (
                  <div className="space-y-8">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        What are you creating? This sets your starting design and suggestions — you can add selling, services or bookings any time.
                      </p>
                      <div role="radiogroup" aria-label="Website type" className="mt-4 grid gap-3 sm:grid-cols-2">
                        {SITE_TYPES.map((t) => {
                          const active = siteType === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => chooseSiteType(t.id)}
                              className={`overflow-hidden rounded-2xl border text-left transition-colors ${active ? "border-accent bg-accent/5" : "border-border hover:border-foreground/20"}`}
                            >
                              <img src={findTemplate(t.template).image} alt="" loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
                              <div className="p-4">
                                <span className="font-display text-sm font-semibold">{t.name}</span>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.tagline}</p>
                                <p className="mt-2 text-[11px] text-muted-foreground/80">{t.examples}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {currentType && (
                      <div className="rounded-2xl border border-border bg-secondary p-4 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">Starting sections: </span>
                        {currentType.sections.join(" · ")}
                      </div>
                    )}
                    {siteType && (
                      <div className="space-y-6">
                        <p className="text-sm text-muted-foreground">Which fits your business best? We adjust the wording and tools you see.</p>
                        {[...groupSplit.primary, ...(showAllGroups || !groupSplit.primary.length ? groupSplit.others : [])].map((group) => (
                          <div key={group.label}>
                            <p className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                              {group.label}
                            </p>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                              {group.items.map((option) => (
                                <button
                                  key={option.slug}
                                  type="button"
                                  aria-pressed={industrySlug === option.slug}
                                  onClick={() => setIndustrySlug(option.slug)}
                                  className={`rounded-2xl border p-4 text-left transition-colors ${
                                    industrySlug === option.slug ? "border-accent bg-accent/5" : "border-border hover:border-foreground/20"
                                  }`}
                                >
                                  <span className="font-display text-sm font-semibold">{option.name}</span>
                                  {option.description && (
                                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{option.description}</p>
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                        {groupSplit.primary.length > 0 && groupSplit.others.length > 0 && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setShowAllGroups((v) => !v)}>
                            {showAllGroups ? "Show fewer categories" : "Show all categories"}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {step === 1 && (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Choose everything that applies — many businesses do more than one.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {PURCHASE_MODELS.map((model) => (
                        <Button
                          key={model.id}
                          type="button"
                          variant="outline"
                          aria-pressed={purchaseModels.includes(model.id)}
                          onClick={() => toggleModel(model.id)}
                          className={`block h-auto whitespace-normal rounded-2xl border p-4 text-left transition-colors ${
                            purchaseModels.includes(model.id)
                              ? "border-accent bg-accent/5"
                              : "border-border hover:border-foreground/20"
                          }`}
                        >
                          <span className="font-display text-sm font-semibold">{model.label}</span>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{model.description}</p>
                        </Button>
                      ))}
                    </div>
                    <div className="rounded-2xl border border-border bg-secondary p-4 text-sm text-muted-foreground">
                      Your workflow: {workflow.join(" → ")}
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="biz-name">Business name</Label>
                      <Input id="biz-name" name="business-name" autoComplete="organization" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sunday Kitchen" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="biz-category">What do you offer?</Label>
                      <Input
                        id="biz-category"
                        name="business-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder={industry?.is_food ? "Home-cooked meals, baked goods, catering…" : "Repairs, installs, service calls…"}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="biz-location">City</Label>
                      <Input id="biz-location" name="business-city" autoComplete="address-level2" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Atlanta, GA" />
                    </div>
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="biz-desc">Store description</Label>
                      <Textarea
                        id="biz-desc"
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={
                          industry?.is_food
                            ? "Weekend comfort food, made from scratch and ready for pickup."
                            : "Licensed, insured and same-week availability across the metro."
                        }
                      />
                    </div>
                    <ImageUpload
                      merchantId={merchantId}
                      kind="logo"
                      label="Store logo"
                      hint={
                        merchantId
                          ? "Optional. Shown on your storefront and order updates."
                          : "You can add your logo after you save your store."
                      }
                      value={logoUrl}
                      onChange={setLogoUrl}
                    />
                    <SetupDesigner design={design} onChange={setDesign} />
                    <div className="rounded-2xl border border-border bg-secondary p-4 text-sm">
                      <p className="text-muted-foreground">Your store link will be</p>
                      <p className="mt-1 font-display font-semibold">
                        {customerHost(setup?.slug ?? slug)}
                      </p>
                    </div>
                  </>
                )}

                {step === 4 && (
                  <>
                    {items.map((item, i) => (
                      <div key={i} className="space-y-3 rounded-2xl border border-border p-4">
                        <div className="grid gap-3 sm:grid-cols-[1.5fr_0.7fr]">
                          <div className="space-y-2">
                            <Label htmlFor={`item-${i}`}>
                              {terms.catalogItem} {i + 1}
                            </Label>
                            <Input
                              id={`item-${i}`}
                              value={item.name}
                              onChange={(e) => updateItem(i, { name: e.target.value })}
                              placeholder={industry?.is_food ? "Chicken Alfredo" : "Outlet installation"}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`price-${i}`}>Price{industry?.is_food ? "" : " (optional)"}</Label>
                            <Input
                              id={`price-${i}`}
                              inputMode="decimal"
                              value={item.price}
                              onChange={(e) => updateItem(i, { price: e.target.value })}
                              placeholder={industry?.is_food ? "16.00" : "Quote"}
                            />
                          </div>
                        </div>
                        <ImageUpload
                          merchantId={merchantId}
                          kind="item"
                          shape="wide"
                          label={`${terms.catalogItem} image`}
                          value={item.imageUrl ?? null}
                          onChange={(url) => updateItem(i, { imageUrl: url })}
                        />
                      </div>
                    ))}
                    {!industry?.is_food && (
                      <p className="text-xs text-muted-foreground">
                        Not sure on price? Leave it blank and quote each {terms.transaction.toLowerCase()} individually.
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 rounded-full sm:min-h-0"
                      onClick={() => setItems((prev) => [...prev, { name: "", price: "" }])}
                    >
                      Add another {terms.catalogItem.toLowerCase()}
                    </Button>
                  </>
                )}

                {step === 5 && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="hours">{industry?.is_food ? "Ordering hours" : "Working hours"}</Label>
                      <Input id="hours" value={hours} onChange={(e) => setHours(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pickup">{terms.location} details</Label>
                      <Input id="pickup" value={pickupInfo} onChange={(e) => setPickupInfo(e.target.value)} />
                    </div>
                    <div className="space-y-4 rounded-2xl border border-border p-4">
                      <Label htmlFor="pickup-enabled" className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
                        <span>
                          <span className="block text-sm font-semibold">
                            {industry?.is_food ? "Pickup" : "On-site or in-store"}
                          </span>
                          <span id="pickup-help" className="block text-xs font-normal text-muted-foreground">
                            Customers come to you at the details above.
                          </span>
                        </span>
                        <Switch id="pickup-enabled" aria-label={industry?.is_food ? "Pickup" : "On-site or in-store"} aria-describedby="pickup-help" className="relative after:absolute after:-inset-y-2.5 after:inset-x-0 after:content-['']" checked={pickupEnabled} onCheckedChange={setPickupEnabled} />
                      </Label>
                      <Label htmlFor="delivery-enabled" className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
                        <span>
                          <span className="block text-sm font-semibold">
                            {industry?.is_food ? "Delivery" : "We travel to the customer"}
                          </span>
                          <span id="delivery-help" className="block text-xs font-normal text-muted-foreground">Add a flat fee if you charge for travel.</span>
                        </span>
                        <Switch id="delivery-enabled" aria-label={industry?.is_food ? "Delivery" : "We travel to the customer"} aria-describedby="delivery-help" className="relative after:absolute after:-inset-y-2.5 after:inset-x-0 after:content-['']" checked={deliveryEnabled} onCheckedChange={setDeliveryEnabled} />
                      </Label>
                      {deliveryEnabled && (
                        <div className="space-y-2">
                          <Label htmlFor="delivery-fee">Fee</Label>
                          <Input
                            id="delivery-fee"
                            inputMode="decimal"
                            value={deliveryFee}
                            onChange={(e) => setDeliveryFee(e.target.value)}
                            placeholder="5.00"
                            className="sm:w-32"
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}

                {step === 7 && (
                  <div className="space-y-5">
                    <div className="flex items-start gap-2 rounded-2xl border border-border bg-secondary p-4 text-sm text-muted-foreground">
                      <ShieldCheck size={16} className="mt-0.5 shrink-0 text-accent" />
                      <span>
                        Build and publish your website first. Activate payment processing whenever your business is
                        ready. Payments are handled securely by Stripe, and Loumilab Sites never stores your bank details.
                      </span>
                    </div>
                    {signedIn ? (
                      <div className="rounded-2xl border border-border p-5">
                        <PayoutSetupCard bare returnPath="/sites/get-started?step=7" />
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        You can skip this step. Save your site with an account first if you'd like to connect payments now.
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {setup?.payoutStatus === "payout_enabled"
                        ? "Payouts are active — continue to choose your plan."
                        : "This step is optional — your website can be published without it. Until Stripe is connected, visitors see your items with a contact button instead of checkout."}
                    </p>
                    {setup?.payoutStatus !== "payout_enabled" && (
                      <Button type="button" variant="outline" className="rounded-full" onClick={() => setStep(8)}>
                        Set up later
                      </Button>
                    )}
                  </div>
                )}

                {step === 8 && (
                  <div className="grid gap-3">
                    {(plans ?? []).map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => setPlanSlug(p.slug)}
                        className={`rounded-2xl border p-5 text-left transition-colors ${
                          planSlug === p.slug ? "border-accent bg-accent/5" : "border-border hover:border-foreground/20"
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-4">
                          <span className="font-display font-semibold">{p.name}</span>
                          <span className="font-display font-semibold">
                            {planPriceLabel(p, false)}{" "}
                            <span className="text-sm font-normal text-muted-foreground">
                              {planPeriodLabel(p, false)}
                            </span>
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {p.platform_fee_bps == null
                            ? "Custom platform fee"
                            : "0% Loumilab platform fees"}
                        </p>
                      </button>
                    ))}
                    {selectedPlan?.requires_subscription && (
                      <div className="rounded-2xl border border-border p-5 text-sm">
                        <p className="text-muted-foreground">
                          Your site starts on the Free plan, which never expires. Try {selectedPlan.name} free for 7 days
                          with no card needed, or subscribe now. You can also do this later from Payments in your dashboard.
                        </p>
                        <div className="mt-3 inline-flex rounded-full border border-border p-1" role="group" aria-label="Billing frequency">
                          {(["year", "month"] as const).map((b) => (
                            <button
                              key={b}
                              type="button"
                              aria-pressed={billing === b}
                              onClick={() => { setBilling(b); trackSites("billing_frequency_selected", { frequency: b, from: "setup" }); }}
                              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${billing === b ? "bg-foreground text-background" : "text-muted-foreground"}`}
                            >
                              {b === "year" ? "Yearly — save 20%" : "Monthly"}
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {billing === "year" && selectedPlan.annual_price_cents
                            ? `$${(selectedPlan.annual_price_cents / 100).toFixed(2).replace(/\.00$/, "")} billed once a year (about $${(selectedPlan.annual_price_cents / 1200).toFixed(2).replace(/\.00$/, "")}/month).`
                            : `$${((selectedPlan.monthly_price_cents ?? 0) / 100).toFixed(0)} billed every month.`}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            className="min-h-11 sm:min-h-0"
                            disabled={subscribing || !signedIn || trialStarted}
                            onClick={async () => {
                              setSubscribing(true);
                              try {
                                await persist(false);
                                const r = await startTrial(selectedPlan.slug === "business" ? "pro" : "plus");
                                setTrialStarted(true);
                                trackSites("premium_trial_started", { plan: selectedPlan.name.toLowerCase(), from: "setup" });
                                toast.success(`Your ${selectedPlan.name} trial has started`, {
                                  description: `It ends on ${new Date(r.ends_at).toLocaleDateString()}. No charge unless you choose a plan.`,
                                });
                              } catch (error) {
                                toast.error("Couldn't start the trial", {
                                  description: error instanceof Error ? error.message : "Please try again in a moment.",
                                });
                              }
                              setSubscribing(false);
                            }}
                          >
                            {trialStarted ? "Trial started" : `Try ${selectedPlan.name} free for 7 days`}
                          </Button>
                        <Button
                          type="button"
                          className="min-h-11 sm:min-h-0"
                          disabled={subscribing || !signedIn}
                          onClick={async () => {
                            setSubscribing(true);
                            try {
                              await persist(false);
                              const { url } = await subscribeToPlan(selectedPlan.slug, billing);
                              trackSites(billing === "year" ? "annual_subscription_started" : "monthly_subscription_started", { plan: selectedPlan.name.toLowerCase(), from: "setup" });
                              window.location.href = url;
                            } catch (error) {
                              toast.error("Couldn't open checkout", {
                                description: error instanceof Error ? error.message : "Please try again in a moment.",
                              });
                              setSubscribing(false);
                            }
                          }}
                        >
                          {subscribing && <Loader2 className="h-4 w-4 animate-spin" />}
                          Subscribe to {selectedPlan.name}
                        </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {step === 9 && setup?.isPublic && setup.slug ? (
                  <div className="space-y-4 text-sm">
                    <div className="rounded-2xl border border-accent/20 bg-accent/5 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-display text-base font-semibold text-accent">Your store is live</p>
                        <StoreStatusBadge status={setup.status} />
                      </div>
                      <p className="mt-2 text-muted-foreground">
                        Customers can order from your link right now. We've emailed it to you as well.
                      </p>
                    </div>
                    <StoreLink slug={setup.slug} isPublic />
                    <div className="flex flex-wrap gap-3">
                      <Button asChild className="min-h-11 rounded-full sm:min-h-0">
                        <Link to="/sites/dashboard">
                          Manage orders <ArrowRight size={16} />
                        </Link>
                      </Button>
                      <Button asChild variant="outline" className="min-h-11 rounded-full sm:min-h-0">
                        <Link to="/sites/dashboard">Manage store</Link>
                      </Button>
                    </div>
                  </div>
                ) : step === 9 ? (
                  <div className="space-y-4 text-sm">
                    <div className="rounded-2xl border border-border p-5">
                      <p className="font-display font-semibold">{name || "Your Store"}</p>
                      <p className="mt-1 text-muted-foreground">
                        {industry?.name ?? "Industry not set"} · {location || "City not set"}
                      </p>
                      <p className="mt-3 text-muted-foreground">{previewStore.description}</p>
                    </div>
                    <div className="rounded-2xl border border-border p-5">
                      <p className="font-display font-semibold">
                        {namedItems.length} {terms.catalogItem.toLowerCase()}
                        {namedItems.length === 1 ? "" : "s"}
                      </p>
                      <ul className="mt-2 space-y-1 text-muted-foreground">
                        {namedItems.map((i, idx) => (
                          <li key={idx}>
                            {i.name} —{" "}
                            {Number(i.price) > 0
                              ? formatMoney(Math.round(Number(i.price) * 100))
                              : "priced per request"}
                          </li>
                        ))}
                        {namedItems.length === 0 && <li>Nothing added yet.</li>}
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-border p-5">
                      <p className="font-display font-semibold">{selectedPlan?.name ?? "No"} plan</p>
                      <p className="mt-1 text-muted-foreground">
                        {hours} · {pickupInfo}
                      </p>
                      <p className="mt-1 text-muted-foreground">{workflow.join(" → ")}</p>
                    </div>

                    {setup?.merchantId && (
                      <div className="rounded-2xl border border-border p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="font-display font-semibold">Before you go live</p>
                          <StoreStatusBadge status={setup.status} />
                        </div>
                        <ul className="mt-3 space-y-1.5">
                          {setup.tasks
                            .filter((t) => t.required && t.id !== "publish")
                            .map((task) => (
                              <li key={task.id} className="flex flex-wrap items-center gap-2 text-muted-foreground">
                                <Check
                                  size={14}
                                  className={`shrink-0 ${task.done ? "text-accent" : "opacity-25"}`}
                                />
                                <span>{task.id === "catalog" ? terms.catalog : task.label}</span>
                                {!task.done && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-auto min-h-11 rounded-full px-2 py-1 text-xs text-accent sm:min-h-0"
                                    onClick={() => setStep(SETUP_STEP_INDEX[task.id])}
                                  >
                                    Finish
                                  </Button>
                                )}
                              </li>
                            ))}
                        </ul>
                        {setup.slug && <StoreLink className="mt-4" slug={setup.slug} />}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              <div className="mt-9 flex flex-wrap items-center justify-between gap-3 max-sm:sticky max-sm:bottom-0 max-sm:z-20 max-sm:-mx-5 max-sm:-mb-5 max-sm:rounded-b-3xl max-sm:border-t max-sm:border-border max-sm:bg-card max-sm:px-5 max-sm:pt-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-sm:shadow-[var(--shadow-soft)]">
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 rounded-full sm:min-h-0"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                >
                  <ArrowLeft size={16} /> Back
                </Button>

                {step < lastStep ? (
                  <Button
                    type="button"
                    className="h-auto min-h-11 w-full whitespace-normal rounded-full sm:min-h-0 sm:w-auto"
                    disabled={!canContinue}
                    onClick={advance}
                  >
                    {step === 6 && !signedIn ? "Create an account above" : `Continue to ${stepTitles[step + 1].toLowerCase()}`}{" "}
                    <ArrowRight size={16} />
                  </Button>
                ) : setup?.isPublic ? (
                  <Button asChild className="min-h-11 w-full rounded-full sm:min-h-0 sm:w-auto">
                    <Link to="/sites/dashboard">
                      Go to dashboard <ArrowRight size={16} />
                    </Link>
                  </Button>
                ) : (
                  <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 rounded-full sm:min-h-0"
                      onClick={() => void finishSaving()}
                      disabled={busy || name.trim().length < 2}
                    >
                      {busy ? <Loader2 size={16} className="animate-spin" /> : null} Save and finish later
                    </Button>
                    {setup ? (
                      <PublishStoreButton
                        snapshot={setup}
                        catalogLabel={terms.catalog}
                        size="default"
                        className="min-h-11 sm:min-h-0"
                        onPublished={() => {
                          try {
                            localStorage.removeItem(DRAFT_KEY);
                          } catch {
                            // Ignore storage errors.
                          }
                        }}
                      />
                    ) : null}
                  </div>
                )}
              </div>

              {step === lastStep && setup && !setup.canPublish && (
                <p className="mt-4 text-xs text-muted-foreground">
                  Publishing unlocks once the required steps above are done. Everything you've entered is saved —
                  you can leave and come back any time.
                </p>
              )}

            </div>

            {/* Small screens: open the live preview without scrolling past the form */}
            <Button type="button" onClick={() => setPreviewOpen(true)} className="fixed bottom-5 right-5 z-40 hidden rounded-full shadow-lg sm:inline-flex lg:hidden"><Eye size={16} /> Preview</Button>
            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
              <DialogContent className="max-h-[92vh] max-w-[430px] overflow-y-auto p-3 pt-10">
                <DialogTitle className="sr-only">Live preview of your storefront</DialogTitle>
                {livePreview("mobile")}
              </DialogContent>
            </Dialog>
            {/* Live preview */}
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Live preview
              </p>
              <div className="mt-3 flex justify-end gap-1">
                <Button type="button" size="icon" variant={previewViewport === "mobile" ? "default" : "outline"} className="h-9 w-9 rounded-full" aria-label="Phone preview" aria-pressed={previewViewport === "mobile"} onClick={() => setPreviewViewport("mobile")}><Smartphone size={15} /></Button>
                <Button type="button" size="icon" variant={previewViewport === "desktop" ? "default" : "outline"} className="h-9 w-9 rounded-full" aria-label="Desktop preview" aria-pressed={previewViewport === "desktop"} onClick={() => setPreviewViewport("desktop")}><Monitor size={15} /></Button>
              </div>
              <div className="mt-3 max-h-[70vh] overflow-y-auto rounded-2xl" aria-label="Storefront preview">
                {previewViewport === "desktop"
                  ? <div className="overflow-hidden"><div style={{ width: "1100px", zoom: 0.4 }}>{livePreview("desktop")}</div></div>
                  : livePreview("mobile")}
              </div>
              <p className="mt-5 text-sm text-muted-foreground">
                Already set up?{" "}
                <Link to="/sites/dashboard" className="font-semibold text-accent hover:underline">
                  Open the dashboard
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default GetStarted;

const GET_STARTED_JSONLD = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Loumilab Sites", item: "https://loumilab.com/sites" },
    { "@type": "ListItem", position: 2, name: "Get started", item: "https://loumilab.com/sites/get-started" },
  ],
};
