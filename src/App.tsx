import LegacyOrdersRedirect from "@/components/orders/LegacyOrdersRedirect";
import ConsentAndTracking from "./components/tracking/ConsentAndTracking";
import CalendarOAuthReturn from "./pages/orders/CalendarOAuthReturn";
import { lazy, Suspense } from "react";
import CustomerSite from "./components/CustomerSite";
import { slugFromHost } from "./lib/siteAddress";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LEGACY_STUDIO_ROUTES } from "./lib/senti/routes";
import Index from "./pages/Index";
import Services from "./pages/Services";
import HowWeWork from "./pages/HowWeWork";
import Products from "./pages/Products";
import Orders from "./pages/Orders";
import OrdersGetStarted from "./pages/orders/GetStarted";
const SpacesHome = lazy(() => import("./pages/spaces/Home"));
const SpacesSpec = lazy(() => import("./pages/spaces/Specification"));
const SpacesPricing = lazy(() => import("./pages/spaces/Pricing"));
const SpacesDashboard = lazy(() => import("./pages/spaces/Dashboard"));
const SpacesRun = lazy(() => import("./pages/spaces/Run"));
const SpacesInvite = lazy(() => import("./pages/spaces/Invite"));
const SpacesLibrary = lazy(() => import("./pages/spaces/Library"));
const SpacesGuide = lazy(() => import("./pages/spaces/Guide"));
import RequireMerchant from "./components/orders/RequireMerchant";
const OrdersDashboard = lazy(() => import("./pages/orders/Dashboard"));
const OrdersWebsiteBuilder = lazy(() => import("./pages/orders/WebsiteBuilder"));
import OrdersStorefront from "./pages/orders/Storefront";
import OrdersBook from "./pages/orders/Book";
import OrdersReceipt from "./pages/orders/Receipt";
import OrdersQuoteView from "./pages/orders/QuoteView";
import OrdersRequestStatus from "./pages/orders/RequestStatus";
import OrdersInvoiceView from "./pages/orders/InvoiceView";

import Insights from "./pages/Insights";
import Resources from "./pages/resources/Index";
import ResourcesSection from "./pages/resources/Section";
import ResourceArticle from "./pages/resources/Article";
const AdminKnowledgeCenter = lazy(() => import("./pages/admin/KnowledgeCenter"));
const AdminArticleEditor = lazy(() => import("./pages/admin/ArticleEditor"));
const AdminHeroShowcase = lazy(() => import("./pages/admin/HeroShowcase"));
const AdminOverview = lazy(() => import("./pages/admin/Overview"));
const AdminInquiries = lazy(() => import("./pages/admin/Inquiries"));
const AdminNewsletter = lazy(() => import("./pages/admin/Newsletter"));
const AdminOrdersPanel = lazy(() => import("./pages/admin/Orders"));
const AdminMerchantsDirectory = lazy(() => import("./pages/admin/MerchantsDirectory"));
const AdminPlans = lazy(() => import("./pages/admin/Plans"));
const AdminPromotions = lazy(() => import("./pages/admin/Promotions"));
const AdminSpacesOfficial = lazy(() => import("./pages/admin/SpacesOfficial"));
const AdminSpacesOperations = lazy(() => import("./pages/admin/SpacesOperations"));
const AdminSitesModules = lazy(() => import("./pages/admin/SitesModules"));
const AdminSitesExperiments = lazy(() => import("./pages/admin/SitesExperiments"));
const SitesModules = lazy(() => import("./pages/sites/Modules"));
const SitesAddon = lazy(() => import("./pages/sites/Addon"));
const SitesSubscribe = lazy(() => import("./pages/sites/Subscribe"));
const SitesUnsubscribe = lazy(() => import("./pages/sites/Unsubscribe"));
const SentiHome = lazy(() => import("./pages/senti/Home"));
const SentiLab = lazy(() => import("./pages/senti/Lab"));
const SentiResearch = lazy(() => import("./pages/senti/Research"));
const SentiUpdates = lazy(() => import("./pages/senti/Updates"));
const AdminSenti = lazy(() => import("./pages/admin/Senti"));
const StudioDashboard = lazy(() => import("./pages/senti/studio/Dashboard"));
const StudioExperiments = lazy(() => import("./pages/senti/studio/Experiments"));
const StudioObservations = lazy(() => import("./pages/senti/studio/Observations"));
const StudioMemory = lazy(() => import("./pages/senti/studio/Memory"));
const StudioLearning = lazy(() => import("./pages/senti/studio/Learning"));
const StudioEvaluations = lazy(() => import("./pages/senti/studio/Evaluations"));
const StudioDatasets = lazy(() => import("./pages/senti/studio/Datasets"));
const StudioWorldEvents = lazy(() => import("./pages/senti/studio/WorldEvents"));
const StudioJournal = lazy(() => import("./pages/senti/studio/Journal"));
const StudioExplore = lazy(() => import("./pages/senti/studio/Explore"));
const StudioWorkspace = lazy(() => import("./pages/senti/studio/Workspace"));
const StudioAdaptive = lazy(() => import("./pages/senti/studio/Adaptive"));
const StudioLibrary = lazy(() => import("./pages/senti/studio/Library"));
const AdminDomains = lazy(() => import("./pages/admin/Domains"));
const AdminSpacesLegal = lazy(() => import("./pages/admin/SpacesLegal"));
const AdminCustomProjects = lazy(() => import("./pages/admin/CustomProjects"));
const AdminStudioAssessments = lazy(() => import("./pages/admin/StudioAssessments"));
const StudioAssessment = lazy(() => import("./pages/studio/Assessment"));
const AdminIndustries = lazy(() => import("./pages/admin/Industries"));
const AdminAuditLog = lazy(() => import("./pages/admin/AuditLog"));
const AdminMail = lazy(() => import("./pages/admin/Mail"));
const AdminEmailSetup = lazy(() => import("./pages/admin/EmailSetup"));
const WorkflowOptimization = lazy(() => import("./pages/services/WorkflowOptimization"));
const ServiceDetail = lazy(() => import("./pages/services/ServiceDetail"));
const EmailSetupPage = lazy(() => import("./pages/services/BusinessEmail"));
const EmailSetupStart = lazy(() => import("./pages/services/BusinessEmailStart"));
const EmailSetupStatus = lazy(() => import("./pages/services/BusinessEmailStatus"));
const AdminLocalImporter = lazy(() => import("./pages/admin/LocalImporter"));
const AdminDailyBrief = lazy(() => import("./pages/admin/reports/DailyBrief"));
const AdminDailyBriefSettings = lazy(() => import("./pages/admin/settings/DailyBriefSettings"));
const TheDotIndex = lazy(() => import("./pages/thedot/Index"));
const TheDotIssue = lazy(() => import("./pages/thedot/Issue"));
const TheDotUnsubscribe = lazy(() => import("./pages/thedot/Unsubscribe"));
const AdminTheDot = lazy(() => import("./pages/admin/TheDot"));
const AdminTheDotEditor = lazy(() => import("./pages/admin/TheDotEditor"));
import CustomRequest from "./pages/CustomRequest";
import BusinessTools from "./pages/orders/tools/Index";
import OrdersPricing from "./pages/orders/Pricing";
const SitesThemes = lazy(() => import("./pages/sites/Themes"));
const SitesDesignPreview = lazy(() => import("./pages/sites/DesignPreview"));
import OrdersCompare from "./pages/orders/Compare";
import FoodPricingCalculator from "./pages/orders/tools/FoodPricingCalculator";
import LocalIndex from "./pages/orders/local/Index";
import LocalJoin from "./pages/orders/local/Join";
import LocalBusinessPage from "./pages/orders/local/Business";
import { OrdersTerms, OrdersPrivacy } from "./pages/orders/Legal";


import Work from "./pages/Work";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import SignIn from "./pages/SignIn";
import SignOut from "./pages/SignOut";
import ResetPassword from "./pages/ResetPassword";
const Admin = lazy(() => import("./pages/Admin"));
const AdminHelpDesk = lazy(() => import("./pages/admin/support/HelpDesk"));
const AdminMerchantSupport = lazy(() => import("./pages/admin/support/MerchantSupport"));
const AdminSupportTeam = lazy(() => import("./pages/admin/support/SupportTeam"));
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import ScrollToTop from "./components/ScrollToTop";
import BackToTop from "./components/BackToTop";

const customerSlug = typeof window !== "undefined" ? slugFromHost(window.location.hostname) : null;
const queryClient = new QueryClient();

// When the signed-in account changes, drop cached Orders data so a "no store"
// result from before sign-in (or another account's data) is never reused.
let lastAuthUserId: string | null | undefined;
supabase.auth.onAuthStateChange((_event, session) => {
  const userId = session?.user?.id ?? null;
  if (lastAuthUserId !== undefined && userId !== lastAuthUserId) {
    void queryClient.resetQueries({ queryKey: ["orders"] });
  }
  lastAuthUserId = userId;
});

const routes = (<>
          <Route path="/" element={<Index />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/website-development" element={<ServiceDetail />} />
          <Route path="/services/custom-software" element={<ServiceDetail />} />
          <Route path="/services/ai-automation" element={<ServiceDetail />} />
          <Route path="/services/workflow-optimization" element={<WorkflowOptimization />} />
          <Route path="/services/cybersecurity" element={<ServiceDetail />} />
          <Route path="/services/domains" element={<ServiceDetail />} />
          <Route path="/services/business-email" element={<EmailSetupPage />} />
          <Route path="/services/business-email/start" element={<EmailSetupStart />} />
          <Route path="/services/business-email/status/:token" element={<EmailSetupStatus />} />
          <Route path="/how-we-work" element={<HowWeWork />} />
          <Route path="/products" element={<Products />} />
          <Route path="/sites" element={<Orders />} />
          <Route path="/spaces" element={<SpacesHome />} />
          <Route path="/spaces/specification" element={<SpacesSpec />} />
          <Route path="/spaces/library" element={<SpacesLibrary />} />
          <Route path="/spaces/guide" element={<SpacesGuide />} />
          <Route path="/spaces/pricing" element={<SpacesPricing />} />
          <Route path="/spaces/app/*" element={<SpacesDashboard />} />
          <Route path="/spaces/a/:slug" element={<SpacesRun />} />
          <Route path="/spaces/invite/:token" element={<SpacesInvite />} />
          <Route path="/sites/get-started" element={<OrdersGetStarted />} />
          <Route path="/sites/dashboard" element={<RequireMerchant><OrdersDashboard /></RequireMerchant>} />
          <Route path="/sites/dashboard/modules" element={<RequireMerchant><SitesModules /></RequireMerchant>} />
          <Route path="/sites/dashboard/addons/:key" element={<RequireMerchant><SitesAddon /></RequireMerchant>} />
          <Route path="/orders/subscribe/:slug" element={<SitesSubscribe />} />
          <Route path="/sites/unsubscribe/:token" element={<SitesUnsubscribe />} />
          <Route path="/sites/dashboard/website" element={<RequireMerchant><OrdersWebsiteBuilder /></RequireMerchant>} />
          <Route path="/orders/book/:slug" element={<OrdersBook />} />
          <Route path="/orders/store/:slug" element={<OrdersStorefront />} />
          <Route path="/orders/store/:slug/:page" element={<OrdersStorefront />} />
          <Route path="/orders/receipt/:token" element={<OrdersReceipt />} />
          <Route path="/orders/quote/:token" element={<OrdersQuoteView />} />
          <Route path="/orders/request/:token" element={<OrdersRequestStatus />} />
          <Route path="/orders/invoice/:token" element={<OrdersInvoiceView />} />
          <Route path="/sites/custom" element={<Navigate to="/custom?from=sites_home" replace />} />
          <Route path="/custom" element={<CustomRequest />} />
          <Route path="/studio/assessment" element={<StudioAssessment />} />
          <Route path="/studio" element={<Navigate to="/services" replace />} />
          <Route path="/sites/pricing" element={<OrdersPricing />} />
          <Route path="/sites/compare/:slug" element={<OrdersCompare />} />
          <Route path="/sites/tools" element={<BusinessTools />} />
          <Route path="/sites/tools/food-pricing-calculator" element={<FoodPricingCalculator />} />
          <Route path="/sites/local" element={<LocalIndex />} />
          <Route path="/sites/local/join" element={<LocalJoin />} />
          <Route path="/sites/local/:slug" element={<LocalBusinessPage />} />
          <Route path="/local" element={<Navigate to="/sites/local" replace />} />
          <Route path="/sites/themes" element={<SitesThemes />} />
          <Route path="/sites/preview/:key" element={<SitesDesignPreview />} />
          {["/orders", "/orders/get-started", "/orders/dashboard", "/orders/dashboard/*", "/orders/custom", "/orders/pricing", "/orders/compare/*", "/orders/tools", "/orders/tools/*", "/orders/local", "/orders/local/*"].map((p) => <Route key={p} path={p} element={<LegacyOrdersRedirect />} />)}
          <Route path="/orders/terms" element={<OrdersTerms />} />
          <Route path="/orders/privacy" element={<OrdersPrivacy />} />
          <Route path="/oauth/google-calendar/return" element={<CalendarOAuthReturn provider="google" />} />
          <Route path="/oauth/outlook/return" element={<CalendarOAuthReturn provider="microsoft" />} />



          <Route path="/insights" element={<Insights />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/resources/:section" element={<ResourcesSection />} />
          <Route path="/resources/:section/:slug" element={<ResourceArticle />} />
          <Route path="/the-dot" element={<TheDotIndex />} />
          <Route path="/the-dot/issue/:slug" element={<TheDotIssue />} />
          <Route path="/the-dot/unsubscribe" element={<TheDotUnsubscribe />} />


          <Route path="/work" element={<Work />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/spaces/sign-in" element={<SignIn key="spaces" portal="spaces" />} />
          <Route path="/orders/sign-in" element={<SignIn key="orders" portal="orders" />} />
          <Route path="/sign-out" element={<SignOut />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
          <Route path="/admin/overview" element={<ProtectedRoute><AdminOverview /></ProtectedRoute>} />
          <Route path="/admin/inquiries" element={<ProtectedRoute><AdminInquiries /></ProtectedRoute>} />
          <Route path="/admin/newsletter" element={<ProtectedRoute><AdminNewsletter /></ProtectedRoute>} />
          <Route path="/admin/mail" element={<ProtectedRoute><AdminMail /></ProtectedRoute>} />
          <Route path="/admin/orders" element={<ProtectedRoute><AdminOrdersPanel /></ProtectedRoute>} />
          <Route path="/admin/merchants" element={<ProtectedRoute><AdminMerchantsDirectory /></ProtectedRoute>} />
          <Route path="/admin/plans" element={<ProtectedRoute><AdminPlans /></ProtectedRoute>} />
          <Route path="/admin/sites-modules" element={<ProtectedRoute><AdminSitesModules /></ProtectedRoute>} />
          <Route path="/admin/sites-experiments" element={<ProtectedRoute><AdminSitesExperiments /></ProtectedRoute>} />
          <Route path="/admin/spaces-official" element={<ProtectedRoute><AdminSpacesOfficial /></ProtectedRoute>} />
          <Route path="/admin/spaces-operations" element={<ProtectedRoute><AdminSpacesOperations /></ProtectedRoute>} />
          <Route path="/senti" element={<SentiHome />} />
          <Route path="/senti/lab" element={<SentiLab />} />
          <Route path="/senti/research" element={<SentiResearch />} />
          <Route path="/senti/updates" element={<SentiUpdates />} />
          <Route path="/senti/studio" element={<StudioExplore />} />
          <Route path="/senti/studio/x/:id" element={<StudioWorkspace />} />
          <Route path="/senti/studio/library" element={<StudioLibrary />} />
          <Route path="/senti/studio/library/datasets" element={<StudioDatasets />} />
          <Route path="/senti/studio/library/events" element={<StudioWorldEvents />} />
          <Route path="/senti/studio/research" element={<StudioDashboard />} />
          <Route path="/senti/studio/research/experiments" element={<StudioExperiments />} />
          <Route path="/senti/studio/research/models" element={<StudioLearning />} />
          <Route path="/senti/studio/research/learning" element={<StudioAdaptive />} />
          <Route path="/senti/studio/research/evaluations" element={<StudioEvaluations />} />
          <Route path="/senti/studio/research/diagnostics/observations" element={<StudioObservations />} />
          <Route path="/senti/studio/research/diagnostics/memory" element={<StudioMemory />} />
          <Route path="/senti/studio/research/journal" element={<StudioJournal />} />
          {Object.entries(LEGACY_STUDIO_ROUTES).map(([k, to]) => <Route key={k} path={`/senti/studio/${k}`} element={<Navigate replace to={to} />} />)}
          <Route path="/admin/senti" element={<ProtectedRoute><AdminSenti /></ProtectedRoute>} />
          <Route path="/admin/domains" element={<ProtectedRoute><AdminDomains /></ProtectedRoute>} />
          <Route path="/admin/spaces-legal" element={<ProtectedRoute><AdminSpacesLegal /></ProtectedRoute>} />
          <Route path="/admin/promotions" element={<ProtectedRoute><AdminPromotions /></ProtectedRoute>} />
          <Route path="/admin/industries" element={<ProtectedRoute><AdminIndustries /></ProtectedRoute>} />
          <Route path="/admin/custom-projects" element={<ProtectedRoute><AdminCustomProjects /></ProtectedRoute>} />
          <Route path="/admin/studio/assessments" element={<ProtectedRoute><AdminStudioAssessments /></ProtectedRoute>} />
          <Route path="/admin/email-setup" element={<ProtectedRoute><AdminEmailSetup /></ProtectedRoute>} />
          <Route path="/admin/local-importer" element={<ProtectedRoute><AdminLocalImporter /></ProtectedRoute>} />
          <Route path="/admin/the-dot" element={<ProtectedRoute><AdminTheDot /></ProtectedRoute>} />
          <Route path="/admin/the-dot/:id" element={<ProtectedRoute><AdminTheDotEditor /></ProtectedRoute>} />
          <Route path="/admin/audit-log" element={<ProtectedRoute><AdminAuditLog /></ProtectedRoute>} />
          <Route path="/admin/support" element={<ProtectedRoute supportLevel={1}><AdminHelpDesk /></ProtectedRoute>} />
          <Route path="/admin/support/merchant/:id" element={<ProtectedRoute supportLevel={1}><AdminMerchantSupport /></ProtectedRoute>} />
          <Route path="/admin/support/:id" element={<ProtectedRoute supportLevel={1}><AdminHelpDesk /></ProtectedRoute>} />
          <Route path="/admin/support-team" element={<ProtectedRoute supportLevel={1}><AdminSupportTeam /></ProtectedRoute>} />
          <Route path="/admin/reports/daily-brief" element={<ProtectedRoute><AdminDailyBrief /></ProtectedRoute>} />
          <Route path="/admin/settings/daily-brief" element={<ProtectedRoute><AdminDailyBriefSettings /></ProtectedRoute>} />

          <Route path="/admin/hero" element={<ProtectedRoute><AdminHeroShowcase /></ProtectedRoute>} />
          <Route path="/admin/knowledge" element={<ProtectedRoute><AdminKnowledgeCenter /></ProtectedRoute>} />
          <Route path="/admin/knowledge/:id" element={<ProtectedRoute><AdminArticleEditor /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </>);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <ConsentAndTracking />
        <Suspense fallback={null}>
        {customerSlug ? <CustomerSite slug={customerSlug}>{routes}</CustomerSite> : <Routes>{routes}</Routes>}
        </Suspense>
        <BackToTop />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
