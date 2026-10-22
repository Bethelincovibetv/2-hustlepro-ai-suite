import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import DashboardPage from "./pages/DashboardPage";
import ToolsPage from "./pages/ToolsPage";
import VendorsPage from "./pages/VendorsPage";
import ProfilePage from "./pages/ProfilePage";
import ChatPage from "./pages/ChatPage";
import AuthPage from "./pages/AuthPage";
import AdminChatPage from "./pages/AdminChatPage";
import AdCopyPage from "./pages/tools/AdCopyPage";
import BusinessIdeasPage from "./pages/tools/BusinessIdeasPage";
import ProposalPage from "./pages/tools/ProposalPage";
import EmailMarketingPage from "./pages/tools/EmailMarketingPage";
import SocialCaptionsPage from "./pages/tools/SocialCaptionsPage";
import StrategyPage from "./pages/tools/StrategyPage";
import PricingCalculatorPage from "./pages/tools/PricingCalculatorPage";
import SalesPageBuilderPage from "./pages/tools/SalesPageBuilderPage";
import VideoScriptPage from "./pages/tools/VideoScriptPage";
import MoneyGuidePage from "./pages/tools/MoneyGuidePage";
import InvoicePage from "./pages/tools/InvoicePage";
import GraphicDesignPage from "./pages/tools/GraphicDesignPage";
import CreateAdPage from "./pages/ads/CreateAdPage";
import MyAdsPage from "./pages/ads/MyAdsPage";
import AdminPage from "./pages/AdminPage";
import VendorPortalPage from "./pages/VendorPortalPage";
import SalesPageView from "./pages/SalesPageView";
import MySalesPagesPage from "./pages/MySalesPagesPage";
import LinktreeBuilderPage from "./pages/LinktreeBuilderPage";
import LinktreeViewPage from "./pages/LinktreeViewPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsOfServicePage from "./pages/TermsOfServicePage";
import AppStorePage from "./pages/AppStorePage";
import BusinessListingsPage from "./pages/BusinessListingsPage";
import DocumentationPage from "./pages/DocumentationPage";
import CommunityPage from "./pages/CommunityPage";
import OnboardingPage from "./pages/OnboardingPage";
import BusinessDetailPage from "./pages/BusinessDetailPage";
import CollabsPage from "./pages/CollabsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ExecutorPage from "./pages/ExecutorPage";
import ExecutivePage from "./pages/executive/ExecutivePage";
import MissionsPage from "./pages/missions/MissionsPage";
import AcademyPage from "./pages/academy/AcademyPage";
import CreditManagementPage from "./pages/CreditManagementPage";
import ProductManagePage from "./pages/ProductManagePage";
import ProductOfferPage from "./pages/ProductOfferPage";
import NotificationsPage from "./pages/NotificationsPage";
import MyWebsitePage from "./pages/MyWebsitePage";
import WebsiteOrdersPage from "./pages/WebsiteOrdersPage";
import WebsiteBookingsPage from "./pages/WebsiteBookingsPage";
import WebsiteViewPage from "./pages/WebsiteViewPage";
import WebsiteOrderFormPage from "./pages/WebsiteOrderFormPage";
import WebsiteBookingFormPage from "./pages/WebsiteBookingFormPage";
import AutonomousAgentPage from "./pages/AutonomousAgentPage";
import ErrorBoundary from "./components/ErrorBoundary";
import { HelmetProvider } from "react-helmet-async";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
     <HelmetProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/autonomous-agent" element={<AutonomousAgentPage />} />
              <Route path="/agent" element={<AutonomousAgentPage />} />
              <Route path="/tools" element={<ToolsPage />} />
            <Route path="/tools/ad-copy" element={<AdCopyPage />} />
            <Route path="/tools/business-ideas" element={<BusinessIdeasPage />} />
            <Route path="/tools/proposal" element={<ProposalPage />} />
            <Route path="/tools/email" element={<EmailMarketingPage />} />
            <Route path="/tools/captions" element={<SocialCaptionsPage />} />
            <Route path="/tools/strategy" element={<StrategyPage />} />
            <Route path="/tools/pricing" element={<PricingCalculatorPage />} />
            <Route path="/tools/sales-page" element={<SalesPageBuilderPage />} />
            <Route path="/tools/video-script" element={<VideoScriptPage />} />
            <Route path="/tools/money-guide" element={<MoneyGuidePage />} />
            <Route path="/tools/invoice" element={<InvoicePage />} />
            <Route path="/tools/graphic-design" element={<GraphicDesignPage />} />
            <Route path="/tools/linktree" element={<LinktreeBuilderPage />} />
            <Route path="/vendors" element={<VendorsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/sales-pages" element={<MySalesPagesPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/ads" element={<MyAdsPage />} />
            <Route path="/ads/create" element={<CreateAdPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/chat" element={<AdminChatPage />} />
            <Route path="/vendor-portal" element={<VendorPortalPage />} />
            <Route path="/store" element={<AppStorePage />} />
            <Route path="/store/product/:id" element={<ProductOfferPage />} />
            <Route path="/store/offer/:id" element={<ProductOfferPage />} />
            <Route path="/store/manage" element={<ProductManagePage />} />
            <Route path="/marketplace/manage" element={<ProductManagePage />} />
            <Route path="/credits" element={<CreditManagementPage />} />
            <Route path="/wallet" element={<CreditManagementPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/businesses" element={<BusinessListingsPage />} />
            <Route path="/businesses/:slug" element={<BusinessDetailPage />} />
            <Route path="/collabs" element={<CollabsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/executor" element={<ExecutorPage />} />
            <Route path="/ai" element={<ExecutivePage />} />
            <Route path="/ai/:threadId" element={<ExecutivePage />} />
            <Route path="/missions" element={<MissionsPage />} />
            <Route path="/academy" element={<AcademyPage />} />
            <Route path="/docs" element={<DocumentationPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/my-website" element={<MyWebsitePage />} />
            <Route path="/my-website/orders" element={<WebsiteOrdersPage />} />
            <Route path="/my-website/bookings" element={<WebsiteBookingsPage />} />
            <Route path="/w/:slug" element={<WebsiteViewPage />} />
            <Route path="/w/:slug/order/:productId" element={<WebsiteOrderFormPage />} />
            <Route path="/w/:slug/book/:serviceId" element={<WebsiteBookingFormPage />} />
            <Route path="/s/:slug" element={<SalesPageView />} />
            <Route path="/sales/:slug" element={<SalesPageView />} />
            <Route path="/l/:slug" element={<LinktreeViewPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsOfServicePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
   </HelmetProvider>
  </QueryClientProvider>
 </ErrorBoundary>
);

export default App;
