import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import ToolsPage from "./pages/ToolsPage";
import VendorsPage from "./pages/VendorsPage";
import ProfilePage from "./pages/ProfilePage";
import ChatPage from "./pages/ChatPage";
import AuthPage from "./pages/AuthPage";
import AdCopyPage from "./pages/tools/AdCopyPage";
import BusinessIdeasPage from "./pages/tools/BusinessIdeasPage";
import CreateAdPage from "./pages/ads/CreateAdPage";
import MyAdsPage from "./pages/ads/MyAdsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/tools" element={<ToolsPage />} />
            <Route path="/tools/ad-copy" element={<AdCopyPage />} />
            <Route path="/tools/business-ideas" element={<BusinessIdeasPage />} />
            <Route path="/vendors" element={<VendorsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/ads" element={<MyAdsPage />} />
            <Route path="/ads/create" element={<CreateAdPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
