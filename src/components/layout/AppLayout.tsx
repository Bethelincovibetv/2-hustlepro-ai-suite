import { ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home, Wrench, Users, User, Zap, LogOut, Shield, Globe, Building2, Store,
  ShoppingBag, BookOpen, Megaphone, Menu, X, ChevronRight, MessageCircle, LayoutTemplate, Handshake, Receipt, BarChart3, Bot,
  Sparkles, Target, GraduationCap, ShieldCheck, FileText, Bell,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import NotificationBell from "./NotificationBell";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
const logo = "/favicon.jpg";
import { useFeatureToggles } from "@/hooks/useFeatureToggles";
import { supabase } from "@/integrations/supabase/client";
import ExecutiveCompanionWidget from "@/components/executive/ExecutiveCompanionWidget";

type NavItem = { to: string; icon: any; label: string; group?: string; feature?: string };

const NAV: NavItem[] = [
  { to: "/", icon: Home, label: "Dashboard", group: "Main" },
  { to: "/autonomous-agent", icon: Bot, label: "Autonomous Agent", group: "Main" },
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
  { to: "/notifications", icon: Bell, label: "Notifications", group: "Account" },
  { to: "/docs", icon: BookOpen, label: "Documentation", group: "Account" },
  { to: "/profile", icon: User, label: "Profile & Settings", group: "Account" },
  { to: "/chat?support=1", icon: MessageCircle, label: "Contact Support", group: "Account", feature: "chat" },
  { to: "/privacy", icon: ShieldCheck, label: "Privacy Policy", group: "Legal", feature: "legal_pages" },
  { to: "/terms", icon: FileText, label: "Terms of Service", group: "Legal", feature: "legal_pages" },
];

const BOTTOM_NAV: NavItem[] = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/tools", icon: Wrench, label: "Tools" },
  { to: "/store", icon: Store, label: "Market" },
  { to: "/ai", icon: Sparkles, label: "AI Executive" },
  { to: "/academy", icon: GraduationCap, label: "Academy" },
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
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
      {groups.map((g) => {
        const groupItems = items.filter((n) => (n.group || "Main") === g);
        if (groupItems.length === 0) return null;

        return (
          <div key={g} className="space-y-1">
            <p className="px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/60">
              {g}
            </p>
            <div className="space-y-0.5">
              {groupItems.map((item) => {
                const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 ${
                      active
                        ? "bg-sidebar-primary text-sidebar-primary-foreground font-semibold shadow-xs"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    }`}
                  >
                    <item.icon className={`h-4 w-4 shrink-0 transition-transform ${active ? "scale-110" : "group-hover:scale-105"}`} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 opacity-80" />}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}

      {isAdmin && (
        <div className="pt-2 border-t border-sidebar-border/60">
          <p className="px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/60">Admin</p>
          <Link
            to="/admin"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium bg-accent/15 text-accent hover:bg-accent/25 transition-colors shadow-xs"
          >
            <Shield className="h-4 w-4" />
            <span className="flex-1">Admin Portal</span>
            <ChevronRight className="h-3.5 w-3.5 opacity-70" />
          </Link>
        </div>
      )}

      {isVendor && (
        <div className="pt-2">
          <p className="px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/60">Vendor</p>
          <Link
            to="/vendor-portal"
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              pathname === "/vendor-portal"
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-xs"
                : "bg-primary/10 text-primary hover:bg-primary/20"
            }`}
          >
            <Store className="h-4 w-4" />
            <span className="flex-1">Vendor Portal</span>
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
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-sidebar-border shrink-0">
        <img src={logo} alt="HustlePro AI" className="h-8 w-8 rounded-lg shadow-sm ring-1 ring-border" />
        <div className="leading-tight">
          <p className="font-display font-bold text-sm tracking-tight">HustlePro AI</p>
          <p className="text-[10px] text-sidebar-foreground/60 font-medium">Production AI Business Suite</p>
        </div>
      </div>
      <NavList onNavigate={onNavigate} />
      <div className="border-t border-sidebar-border p-3 shrink-0">
        {user ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={signOut}
            className="w-full justify-start text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-xl"
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        ) : (
          <Link to="/auth" onClick={onNavigate}>
            <Button variant="hero" size="sm" className="w-full rounded-xl">Sign In</Button>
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
    <div className="min-h-screen flex bg-background text-foreground">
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
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-muted transition"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="lg:hidden flex items-center gap-2">
              <img src={logo} alt="" className="h-7 w-7 rounded-lg" />
              <span className="font-display font-bold text-sm tracking-tight">HustlePro</span>
            </Link>
            <div className="flex-1" />

            {/* Notification Bell Upgrade */}
            <NotificationBell />

            {/* Credit Wallet Badge & direct hub entry */}
            <Link
              to="/credits"
              className="flex items-center gap-1.5 rounded-xl bg-accent/15 hover:bg-accent/25 border border-accent/30 px-3 py-1.5 text-xs font-bold text-accent transition-all cursor-pointer shadow-xs active:scale-95"
              title="Open Credit Wallet & Management"
            >
              <Zap className="h-3.5 w-3.5 text-accent fill-accent" />
              <span>{user ? credits : 0}</span>
              <span className="hidden sm:inline font-semibold text-[10px] text-accent/90">Credits</span>
            </Link>

            {!user && (
              <Link to="/auth">
                <Button size="sm" variant="hero" className="h-9 px-4 rounded-xl font-semibold">Sign In</Button>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 pb-28 lg:pb-10">{children}</main>

        {/* Clean, Refined Footer without short links */}
        <footer className="border-t border-border bg-card/40 backdrop-blur-sm text-muted-foreground pb-24 lg:pb-6 pt-6">
          <div className="container max-w-6xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <img src={logo} alt="HustlePro AI" className="h-6 w-6 rounded-md shadow-xs" />
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">HustlePro AI Suite</span>
                <span className="text-border">•</span>
                <span>Production AI Goal & Execution Engine</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium text-[10px] border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live & Ready
              </span>
              <span className="text-[11px] text-muted-foreground">© {new Date().getFullYear()} Goodgift Digital</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="p-0 w-72 bg-sidebar border-sidebar-border">
          <SheetHeader className="sr-only"><SheetTitle>Menu</SheetTitle></SheetHeader>
          <SidebarContent onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Floating 3D Mobile Bottom Navigation */}
      <nav className="fixed bottom-3 left-3 right-3 z-50 lg:hidden">
        <div className="mx-auto max-w-md rounded-2xl border border-white/20 dark:border-white/10 bg-background/90 dark:bg-card/90 backdrop-blur-xl shadow-[0_10px_30px_-5px_rgba(0,0,0,0.3),0_0_15px_rgba(220,38,38,0.15)] ring-1 ring-black/5 p-1.5">
          <div className="flex items-center justify-between">
            {bottomItems.map((item) => {
              const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`group relative flex flex-1 flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-200 active:scale-95 ${
                    active
                      ? "text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <div
                    className={`relative flex h-8 w-10 items-center justify-center rounded-xl transition-all duration-300 ${
                      active
                        ? "bg-gradient-to-b from-primary/25 to-primary/10 text-primary shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_2px_8px_rgba(220,38,38,0.35)] ring-1 ring-primary/40"
                        : "group-hover:bg-muted/60"
                    }`}
                  >
                    <item.icon className={`h-4 w-4 transition-transform duration-200 ${active ? "scale-110" : "group-hover:scale-105"}`} />
                    {active && (
                      <span className="absolute -bottom-1 h-1 w-3 rounded-full bg-primary shadow-xs" />
                    )}
                  </div>
                  <span className={`text-[9.5px] mt-0.5 tracking-tight ${active ? "text-primary font-bold" : "text-muted-foreground"}`}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Persistent Executive AI Floating Companion Widget */}
      <ExecutiveCompanionWidget />
    </div>
  );
}
