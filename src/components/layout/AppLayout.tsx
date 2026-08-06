import { ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home, Wrench, Users, User, Zap, LogOut, Shield, Globe, Building2, Store,
  ShoppingBag, BookOpen, Megaphone, Menu, X, ChevronRight, MessageCircle, LayoutTemplate, Handshake, Receipt, BarChart3, Bot,
  Sparkles, Target, GraduationCap,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import NotificationBell from "./NotificationBell";
import { PushOptInBanner } from "@/components/PushOptInBanner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.jpg";
import { useFeatureToggles } from "@/hooks/useFeatureToggles";
import { supabase } from "@/integrations/supabase/client";

type NavItem = { to: string; icon: any; label: string; group?: string; feature?: string };

const NAV: NavItem[] = [
  { to: "/", icon: Home, label: "Dashboard", group: "Main" },
  { to: "/ai", icon: Sparkles, label: "AI Executive", group: "Main" },
  { to: "/executor", icon: Bot, label: "AI Executor", group: "Main", feature: "executor" },
  { to: "/missions", icon: Target, label: "Missions", group: "Main" },
  { to: "/academy", icon: GraduationCap, label: "Academy", group: "Main" },
  { to: "/analytics", icon: BarChart3, label: "Analytics", group: "Main" },
  { to: "/tools", icon: Wrench, label: "AI Tools", group: "Main" },
  { to: "/community", icon: Globe, label: "Community", group: "Main", feature: "community" },
  { to: "/businesses", icon: Building2, label: "Directory", group: "Discover", feature: "business_listings" },
  { to: "/collabs", icon: Handshake, label: "B2B Collabs", group: "Discover", feature: "business_collab" },
  { to: "/store", icon: Store, label: "App Store", group: "Discover", feature: "app_store" },
  { to: "/vendors", icon: Users, label: "Credit Vendors", group: "Discover", feature: "vendors" },
  { to: "/ads", icon: Megaphone, label: "My Ads", group: "Earn", feature: "ad_network" },
  { to: "/profile/sales-pages", icon: ShoppingBag, label: "My Sales Pages", group: "Earn", feature: "sales_page" },
  { to: "/my-website", icon: LayoutTemplate, label: "My Website", group: "Earn" },
  { to: "/tools/invoice", icon: Receipt, label: "Invoices", group: "Earn", feature: "invoice_generator" },
  { to: "/docs", icon: BookOpen, label: "Docs", group: "Account" },
  { to: "/profile", icon: User, label: "Profile", group: "Account" },
  { to: "/chat?support=1", icon: MessageCircle, label: "Contact Support", group: "Account", feature: "chat" },
];

const BOTTOM_NAV: NavItem[] = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/tools", icon: Wrench, label: "Tools" },
  { to: "/community", icon: Globe, label: "Community", feature: "community" },
  { to: "/businesses", icon: Building2, label: "Directory", feature: "business_listings" },
  { to: "/profile", icon: User, label: "Profile" },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { isAdmin, user } = useAuth();
  const { isEnabled } = useFeatureToggles();
  const [isVendor, setIsVendor] = useState(false);
  useEffect(() => {
    if (!user) { setIsVendor(false); return; }
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "vendor").maybeSingle()
      .then(({ data }) => setIsVendor(!!data));
  }, [user]);
  const items = NAV.filter((n) => !n.feature || isEnabled(n.feature));
  const groups = Array.from(new Set(items.map((n) => n.group || "Main")));
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4">
      {groups.map((g) => (
        <div key={g} className="mb-5">
          <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/60">{g}</p>
          <div className="space-y-1">
            {items.filter((n) => (n.group || "Main") === g).map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {active && <ChevronRight className="h-3.5 w-3.5" />}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      {isAdmin && (
        <div className="mb-5">
          <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/60">Admin</p>
          <Link
            to="/admin"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium bg-accent/15 text-accent hover:bg-accent/25 transition-colors"
          >
            <Shield className="h-4 w-4" />
            Admin Portal
          </Link>
        </div>
      )}
      {isVendor && (
        <div className="mb-5">
          <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/60">Vendor</p>
          <Link
            to="/vendor-portal"
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              pathname === "/vendor-portal"
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "bg-primary/10 text-primary hover:bg-primary/20"
            }`}
          >
            <Store className="h-4 w-4" />
            Vendor Portal
          </Link>
        </div>
      )}
    </nav>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-5 h-16 border-b border-sidebar-border">
        <img src={logo} alt="HustlePro AI" className="h-8 w-8 rounded" />
        <div className="leading-tight">
          <p className="font-display font-bold text-sm">HustlePro AI</p>
          <p className="text-[10px] text-sidebar-foreground/60">Make money with AI</p>
        </div>
      </div>
      <NavList onNavigate={onNavigate} />
      <div className="border-t border-sidebar-border p-3">
        {user ? (
          <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent">
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        ) : (
          <Link to="/auth" onClick={onNavigate}>
            <Button variant="hero" size="sm" className="w-full">Sign In</Button>
          </Link>
        )}
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, credits } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();
  const { isEnabled } = useFeatureToggles();
  const bottomItems = BOTTOM_NAV.filter((n) => !n.feature || isEnabled(n.feature));

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-sidebar-border sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="sticky top-0 z-40 h-14 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="flex h-full items-center gap-2 px-3 sm:px-5">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted transition"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="lg:hidden flex items-center gap-2">
              <img src={logo} alt="" className="h-7 w-7 rounded" />
              <span className="font-display font-bold text-sm">HustlePro</span>
            </Link>
            <div className="flex-1" />
            <NotificationBell />
            <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
              <Zap className="h-3.5 w-3.5 text-accent" />
              <span>{user ? credits : 0}</span>
            </div>
            {!user && (
              <Link to="/auth"><Button size="sm" variant="hero" className="h-8">Sign In</Button></Link>
            )}
          </div>
        </header>

        <main className="flex-1 pb-24 lg:pb-6">{children}</main>

        <footer className="hidden lg:block border-t border-border py-4 text-center text-xs text-muted-foreground">
          Powered by Goodgift Digital
        </footer>
        <p className="lg:hidden text-center text-[10px] text-muted-foreground py-3 pb-20">
          Powered by Goodgift Digital
        </p>
      </div>

      <PushOptInBanner />

      {/* Mobile drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="p-0 w-72 bg-sidebar border-sidebar-border">
          <SheetHeader className="sr-only"><SheetTitle>Menu</SheetTitle></SheetHeader>
          <SidebarContent onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Bottom tab nav (mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-around h-16 px-2">
          {bottomItems.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[10px] font-medium transition-colors ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <div className={`h-7 w-12 flex items-center justify-center rounded-full transition-all ${active ? "bg-primary/12" : ""}`}>
                  <item.icon className="h-5 w-5" />
                </div>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
