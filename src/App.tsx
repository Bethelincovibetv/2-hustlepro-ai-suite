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
import AdminLoginPage from "./pages/AdminLoginPage";
import { AdminRoute, ProtectedRoute, PublicOnlyAuthRoute } from "./components/auth/ProtectedRoute";
import VendorPortalPage from "./pages/VendorPortalPage";
import SalesPageView from "./pages/SalesPageView";
import MySalesPagesPage from "./pages/MySalesPagesPage";
import LinktreeBuilderPage from "./pages/LinktreeBuilderPage";
import LinktreeViewPage from "./pages/LinktreeViewPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsOfServicePage from "./pages/TermsOfServicePage";
import AppStorePage from "./pages/AppStorePage";
import DocumentationPage from "./pages/DocumentationPage";
import CommunityPage from "./pages/CommunityPage";
import OnboardingPage from "./pages/OnboardingPage";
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
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/auth" element={<PublicOnlyAuthRoute><AuthPage /></PublicOnlyAuthRoute>} />
              <Route path="/signup" element={<PublicOnlyAuthRoute><AuthPage /></PublicOnlyAuthRoute>} />
              <Route path="/register" element={<PublicOnlyAuthRoute><AuthPage /></PublicOnlyAuthRoute>} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
              <Route path="/tools" element={<ProtectedRoute><ToolsPage /></ProtectedRoute>} />
              <Route path="/tools/ad-copy" element={<ProtectedRoute><AdCopyPage /></ProtectedRoute>} />
              <Route path="/tools/business-ideas" element={<ProtectedRoute><BusinessIdeasPage /></ProtectedRoute>} />
              <Route path="/tools/proposal" element={<ProtectedRoute><ProposalPage /></ProtectedRoute>} />
              <Route path="/tools/email" element={<ProtectedRoute><EmailMarketingPage /></ProtectedRoute>} />
              <Route path="/tools/captions" element={<ProtectedRoute><SocialCaptionsPage /></ProtectedRoute>} />
              <Route path="/tools/strategy" element={<ProtectedRoute><StrategyPage /></ProtectedRoute>} />
              <Route path="/tools/pricing" element={<ProtectedRoute><PricingCalculatorPage /></ProtectedRoute>} />
              <Route path="/tools/sales-page" element={<ProtectedRoute><SalesPageBuilderPage /></ProtectedRoute>} />
              <Route path="/tools/video-script" element={<ProtectedRoute><VideoScriptPage /></ProtectedRoute>} />
              <Route path="/tools/money-guide" element={<ProtectedRoute><MoneyGuidePage /></ProtectedRoute>} />
              <Route path="/tools/invoice" element={<ProtectedRoute><InvoicePage /></ProtectedRoute>} />
              <Route path="/tools/graphic-design" element={<ProtectedRoute><GraphicDesignPage /></ProtectedRoute>} />
              <Route path="/tools/linktree" element={<ProtectedRoute><LinktreeBuilderPage /></ProtectedRoute>} />
              <Route path="/vendors" element={<ProtectedRoute><VendorsPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/profile/sales-pages" element={<ProtectedRoute><MySalesPagesPage /></ProtectedRoute>} />
              <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
              <Route path="/ads" element={<ProtectedRoute><MyAdsPage /></ProtectedRoute>} />
              <Route path="/ads/create" element={<ProtectedRoute><CreateAdPage /></ProtectedRoute>} />
              <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
              <Route path="/admin/chat" element={<AdminRoute><AdminChatPage /></AdminRoute>} />
              <Route path="/vendor-portal" element={<ProtectedRoute><VendorPortalPage /></ProtectedRoute>} />
              <Route path="/store" element={<ProtectedRoute><AppStorePage /></ProtectedRoute>} />
              <Route path="/store/product/:id" element={<ProtectedRoute><ProductOfferPage /></ProtectedRoute>} />
              <Route path="/store/offer/:id" element={<ProtectedRoute><ProductOfferPage /></ProtectedRoute>} />
              <Route path="/store/manage" element={<ProtectedRoute><ProductManagePage /></ProtectedRoute>} />
              <Route path="/marketplace/manage" element={<ProtectedRoute><ProductManagePage /></ProtectedRoute>} />
              <Route path="/credits" element={<ProtectedRoute><CreditManagementPage /></ProtectedRoute>} />
              <Route path="/wallet" element={<ProtectedRoute><CreditManagementPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="/collabs" element={<ProtectedRoute><CollabsPage /></ProtectedRoute>} />
              <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
              <Route path="/executor" element={<ProtectedRoute><ExecutorPage /></ProtectedRoute>} />
              <Route path="/ai" element={<ProtectedRoute><ExecutivePage /></ProtectedRoute>} />
              <Route path="/ai/:threadId" element={<ProtectedRoute><ExecutivePage /></ProtectedRoute>} />
              <Route path="/missions" element={<ProtectedRoute><MissionsPage /></ProtectedRoute>} />
              <Route path="/academy" element={<ProtectedRoute><AcademyPage /></ProtectedRoute>} />
              <Route path="/docs" element={<ProtectedRoute><DocumentationPage /></ProtectedRoute>} />
              <Route path="/community" element={<ProtectedRoute><CommunityPage /></ProtectedRoute>} />
              <Route path="/my-website" element={<ProtectedRoute><MyWebsitePage /></ProtectedRoute>} />
              <Route path="/my-website/orders" element={<ProtectedRoute><WebsiteOrdersPage /></ProtectedRoute>} />
              <Route path="/my-website/bookings" element={<ProtectedRoute><WebsiteBookingsPage /></ProtectedRoute>} />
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
