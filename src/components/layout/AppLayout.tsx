import { ReactNode, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Wrench, Users, User, Zap, LogOut, Shield, Globe, Store,
  ShoppingBag, BookOpen, Megaphone, ChevronRight, MessageCircle, LayoutTemplate, Handshake, Receipt, BarChart3, Bot,
  Sparkles, Target, GraduationCap, ShieldCheck, FileText, Bell,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import NotificationBell from "./NotificationBell";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useFeatureToggles } from "@/hooks/useFeatureToggles";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import ExecutiveCompanionWidget from "@/components/executive/ExecutiveCompanionWidget";
import { HustleProLogo } from "@/components/brand/HustleProLogo";
import { Icon3D, MenuButton3D } from "@/components/brand/Icon3D";
import { getToneForRoute, type Icon3DTone } from "@/lib/iconThemes";

type NavItem = { to: string; icon: any; label: string; group?: string; feature?: string; tone?: Icon3DTone };

const NAV: NavItem[] = [
  { to: "/", icon: Home, label: "Dashboard", group: "Main", tone: "primary" },
  { to: "/ai", icon: Sparkles, label: "AI Executive", group: "Main", tone: "purple" },
  { to: "/executor", icon: Bot, label: "AI Executor", group: "Main", feature: "executor", tone: "indigo" },
  { to: "/missions", icon: Target, label: "Missions", group: "Main", tone: "orange" },
  { to: "/academy", icon: GraduationCap, label: "Academy", group: "Main", tone: "blue" },
  { to: "/analytics", icon: BarChart3, label: "Analytics", group: "Main", tone: "cyan" },
  { to: "/tools", icon: Wrench, label: "AI Tools", group: "Main", tone: "amber" },
  { to: "/community", icon: Globe, label: "Community", group: "Main", feature: "community", tone: "emerald" },
  { to: "/collabs", icon: Handshake, label: "B2B Collabs", group: "Discover", feature: "business_collab", tone: "indigo" },
  { to: "/store", icon: Store, label: "App Store", group: "Discover", feature: "app_store", tone: "pink" },
  { to: "/vendors", icon: Users, label: "Credit Vendors", group: "Discover", feature: "vendors", tone: "cyan" },
  { to: "/ads", icon: Megaphone, label: "My Ads", group: "Earn", feature: "ad_network", tone: "orange" },
  { to: "/profile/sales-pages", icon: ShoppingBag, label: "My Sales Pages", group: "Earn", feature: "sales_page", tone: "pink" },
  { to: "/my-website", icon: LayoutTemplate, label: "My Website", group: "Earn", tone: "blue" },
  { to: "/tools/invoice", icon: Receipt, label: "Invoices", group: "Earn", feature: "invoice_generator", tone: "emerald" },
  { to: "/notifications", icon: Bell, label: "Notifications", group: "Account", tone: "amber" },
  { to: "/docs", icon: BookOpen, label: "Documentation", group: "Account", tone: "cyan" },
  { to: "/profile", icon: User, label: "Profile & Settings", group: "Account", tone: "purple" },
  { to: "/chat?support=1", icon: MessageCircle, label: "Contact Support", group: "Account", feature: "chat", tone: "emerald" },
  { to: "/privacy", icon: ShieldCheck, label: "Privacy Policy", group: "Legal", feature: "legal_pages", tone: "slate" },
  { to: "/terms", icon: FileText, label: "Terms of Service", group: "Legal", feature: "legal_pages", tone: "slate" },
];

const BOTTOM_NAV: NavItem[] = [
  { to: "/", icon: Home, label: "Home", tone: "primary" },
  { to: "/tools", icon: Wrench, label: "Tools", tone: "amber" },
  { to: "/store", icon: Store, label: "Market", tone: "pink" },
  { to: "/ai", icon: Sparkles, label: "Executive", tone: "purple" },
  { to: "/academy", icon: GraduationCap, label: "Academy", tone: "blue" },
  { to: "/profile", icon: User, label: "Profile", tone: "emerald" },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { isAdmin, user } = useAuth();
  const { isEnabled } = useFeatureToggles();
  const [isVendor, setIsVendor] = useState(false);

  useEffect(() => {
    if (!user || !isSupabaseConfigured()) { setIsVendor(false); return; }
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
            <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sidebar-foreground/55">
              {g}
            </p>
            <div className="space-y-1">
              {groupItems.map((item) => {
                const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
                const tone = item.tone ?? getToneForRoute(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={`group flex min-h-[42px] items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-medium transition-all duration-150 active:scale-[0.98] ${
                      active
                        ? "bg-white/10 text-white font-semibold border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_4px_12px_rgba(0,0,0,0.22)]"
                        : "text-sidebar-foreground/85 hover:bg-sidebar-accent/80 hover:text-white border border-transparent"
                    }`}
                  >
                    <Icon3D
                      icon={item.icon}
                      tone={tone}
                      size="sm"
                      active={active}
                      className="group-hover:scale-105"
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 text-white/80 shrink-0" />}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}

      {isAdmin && (
        <div className="pt-2 border-t border-sidebar-border/60">
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sidebar-foreground/55">Admin</p>
          <Link
            to="/admin"
            onClick={onNavigate}
            className={`group flex min-h-[42px] items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-all active:scale-[0.98] ${
              pathname.startsWith("/admin")
                ? "bg-amber-500/20 text-amber-200 border border-amber-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_4px_12px_rgba(0,0,0,0.2)]"
                : "bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 border border-amber-500/20"
            }`}
          >
            <Icon3D icon={Shield} tone="amber" size="sm" active />
            <span className="flex-1 truncate">Admin Portal</span>
            <ChevronRight className="h-3.5 w-3.5 opacity-80 shrink-0" />
          </Link>
        </div>
      )}

      {isVendor && (
        <div className="pt-2">
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sidebar-foreground/55">Vendor</p>
          <Link
            to="/vendor-portal"
            onClick={onNavigate}
            className={`group flex min-h-[42px] items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-all active:scale-[0.98] ${
              pathname === "/vendor-portal"
                ? "bg-white/10 text-white border border-white/15 shadow-sm"
                : "bg-pink-500/10 text-pink-200 hover:bg-pink-500/20 border border-pink-500/20"
            }`}
          >
            <Icon3D icon={Store} tone="pink" size="sm" active={pathname === "/vendor-portal"} />
            <span className="flex-1 truncate">Vendor Portal</span>
          </Link>
        </div>
      )}
    </nav>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    onNavigate?.();
    await signOut();
    navigate("/auth?mode=signup", { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center px-4 h-16 border-b border-sidebar-border/80 shrink-0">
        <Link to="/" onClick={onNavigate} className="flex items-center">
          <HustleProLogo size="md" darkText />
        </Link>
      </div>
      <NavList onNavigate={onNavigate} />
      <div className="border-t border-sidebar-border/80 p-3 shrink-0">
        {user ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="w-full h-11 justify-start gap-2.5 text-sidebar-foreground/85 hover:text-white hover:bg-sidebar-accent rounded-xl px-2.5"
          >
            <Icon3D icon={LogOut} tone="slate" size="xs" />
            <span className="font-medium">Sign Out</span>
          </Button>
        ) : (
          <Link to="/auth" onClick={onNavigate}>
            <Button variant="hero" size="sm" className="w-full h-10 rounded-xl">Sign In</Button>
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
  const isExecutiveRoute = pathname === "/ai" || pathname.startsWith("/ai/");

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-sidebar-border sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile-App Header */}
        <header className="sticky top-0 z-40 h-16 border-b border-border/80 bg-background/90 backdrop-blur-xl shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08)]">
          <div className="flex h-full items-center gap-2.5 px-3 sm:px-5">
            <div className="lg:hidden">
              <MenuButton3D onClick={() => setDrawerOpen(true)} ariaLabel="Open navigation menu" />
            </div>
            <Link to="/" className="lg:hidden flex items-center min-w-0">
              <HustleProLogo size="sm" compactText />
            </Link>
            <div className="flex-1" />

            {/* 3D Notification Bell */}
            <NotificationBell />

            {/* 3D Credit Wallet Badge */}
            <Link
              to="/credits"
              className="flex h-10 items-center gap-1.5 rounded-2xl bg-gradient-to-b from-amber-400/25 to-orange-500/15 hover:from-amber-400/35 hover:to-orange-500/25 border border-amber-400/40 px-3 text-xs font-extrabold text-amber-700 dark:text-amber-300 transition-all cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_3px_0_0_rgba(217,119,6,0.22),0_6px_12px_-4px_rgba(245,158,11,0.3)] active:translate-y-0.5 active:shadow-none whitespace-nowrap"
              title="Open Credit Wallet & Management"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1.5px_0_0_rgb(180,83,9)]">
                <Zap className="h-3 w-3 fill-current" />
              </span>
              <span>{user ? credits : 0}</span>
              <span className="hidden sm:inline font-semibold text-[11px]">Credits</span>
            </Link>

            {!user && (
              <Link to="/auth">
                <Button size="sm" variant="hero" className="h-10 px-4 rounded-2xl font-semibold shadow-[0_3px_0_0_hsl(0_77%_32%)]">Sign In</Button>
              </Link>
            )}
          </div>
        </header>

        {/* Native App Workspace (No website footer for logged-in experience) */}
        <main className={isExecutiveRoute ? "flex-1 min-h-0 flex flex-col" : "flex-1 pb-24 lg:pb-8"}>{children}</main>
      </div>

      {/* Mobile slide-out drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="left"
          className="p-0 w-72 bg-sidebar border-sidebar-border text-sidebar-foreground [&>button]:text-white/85 [&>button:hover]:text-white [&>button]:bg-white/10 [&>button]:rounded-lg [&>button]:p-1"
        >
          <SheetHeader className="sr-only"><SheetTitle>Menu</SheetTitle></SheetHeader>
          <SidebarContent onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Floating 3D Mobile App Dock (hidden in Executive AI chat so keyboard & composer stay unobstructed) */}
      {!isExecutiveRoute && (
        <nav
          aria-label="Bottom Navigation"
          className="fixed bottom-2.5 left-2.5 right-2.5 z-40 lg:hidden"
        >
          <div className="mx-auto max-w-md rounded-[22px] border border-border/80 bg-background/95 dark:bg-card/95 backdrop-blur-xl shadow-[0_12px_32px_-6px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.4)] p-1.5">
            <div className="grid grid-cols-6 gap-0.5 items-center">
              {bottomItems.map((item) => {
                const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
                const tone = item.tone ?? getToneForRoute(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl py-1 px-0.5 transition-all duration-150 active:scale-95"
                  >
                    <Icon3D
                      icon={item.icon}
                      tone={tone}
                      size="xs"
                      active={active}
                      className={active ? "-translate-y-0.5 scale-110" : "group-hover:scale-105"}
                    />
                    <span
                      className={`text-[10px] leading-none tracking-tight whitespace-nowrap truncate max-w-full ${
                        active ? "text-foreground font-bold" : "text-foreground/70 font-medium"
                      }`}
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      )}

      {/* Persistent Executive AI Floating Companion Widget */}
      {!isExecutiveRoute && <ExecutiveCompanionWidget />}
    </div>
  );
}
