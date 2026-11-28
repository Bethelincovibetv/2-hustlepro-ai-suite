import { ReactNode, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Shield, Users, Store, Image as ImageIcon, Megaphone, Globe, Bell,
  Settings, ArrowLeft, LogOut, ChevronRight, MessageCircle,
  LayoutDashboard, Zap, Target, Bot,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { playNotifySound } from "@/lib/sounds";
import { toast } from "sonner";
import { Icon3D, MenuButton3D } from "@/components/brand/Icon3D";
import type { Icon3DTone } from "@/lib/iconThemes";

export const ADMIN_TABS: Array<{ key: string; label: string; icon: any; desc: string; tone: Icon3DTone }> = [
  { key: "overview", label: "Overview", icon: LayoutDashboard, desc: "Analytics & quick actions", tone: "primary" },
  { key: "users", label: "Users & Wallets", icon: Users, desc: "Credits, vendor upgrades", tone: "blue" },
  { key: "credits", label: "Credit Management", icon: Zap, desc: "Tool pricing & transaction log", tone: "amber" },
  { key: "goals", label: "Goals", icon: Target, desc: "User goals & progress", tone: "orange" },
  { key: "executor", label: "AI Executor", icon: Bot, desc: "Pricing, duration & subscribers", tone: "indigo" },
  { key: "aiops", label: "AI Ops", icon: Bot, desc: "Tool registry & AI providers", tone: "purple" },
  { key: "settings", label: "Platform Settings", icon: Settings, desc: "AdSense & platform config", tone: "slate" },
  { key: "store", label: "App Store", icon: Store, desc: "Products & access links", tone: "pink" },
  { key: "sliders", label: "Sliders", icon: ImageIcon, desc: "Dashboard hero slides", tone: "cyan" },
  { key: "ads", label: "Ad Campaigns", icon: Megaphone, desc: "Approve & price ads", tone: "orange" },
  { key: "network", label: "GGD Network", icon: Globe, desc: "Ad network settings", tone: "emerald" },
  { key: "notifs", label: "Notifications", icon: Bell, desc: "In-app & push messaging", tone: "amber" },
  { key: "chat", label: "Support Chat", icon: MessageCircle, desc: "User conversations", tone: "emerald" },
  { key: "toggles", label: "Feature Flags", icon: Settings, desc: "Turn features on/off", tone: "purple" },
];

function SideNav({
  active, onSelect, onClose,
}: { active: string; onSelect: (k: string) => void; onClose?: () => void }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    onClose?.();
    await signOut();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-4 h-16 border-b border-sidebar-border/80 flex items-center gap-3">
        <Icon3D icon={Shield} tone="amber" size="md" active />
        <div className="leading-tight">
          <p className="font-display font-bold text-sm text-white">Admin Portal</p>
          <p className="text-[11px] text-sidebar-foreground/60">Control Center</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {ADMIN_TABS.map((t) => {
          const isActive = t.key === active;
          return (
            <button
              key={t.key}
              onClick={() => { onSelect(t.key); onClose?.(); }}
              className={`group w-full text-left flex min-h-[44px] items-center gap-3 rounded-xl px-2.5 py-2 transition-all active:scale-[0.98] ${
                isActive
                  ? "bg-white/10 text-white border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_4px_12px_rgba(0,0,0,0.22)]"
                  : "text-sidebar-foreground/85 hover:bg-sidebar-accent/80 hover:text-white border border-transparent"
              }`}
            >
              <Icon3D icon={t.icon} tone={t.tone} size="sm" active={isActive} className="group-hover:scale-105" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-tight truncate">{t.label}</p>
                <p className="text-[10px] opacity-65 truncate">{t.desc}</p>
              </div>
              {isActive && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
            </button>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border/80 p-3 space-y-1.5">
        <Link to="/" onClick={onClose}>
          <Button variant="ghost" size="sm" className="w-full h-10 justify-start gap-2.5 text-sidebar-foreground/85 hover:text-white hover:bg-sidebar-accent rounded-xl px-2.5">
            <Icon3D icon={ArrowLeft} tone="blue" size="xs" />
            <span>Back to App</span>
          </Button>
        </Link>
        <Button variant="ghost" size="sm" onClick={handleSignOut} className="w-full h-10 justify-start gap-2.5 text-sidebar-foreground/85 hover:text-white hover:bg-sidebar-accent rounded-xl px-2.5">
          <Icon3D icon={LogOut} tone="slate" size="xs" />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  );
}

export default function AdminLayout({
  active, onSelect, children,
}: { active: string; onSelect: (k: string) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const current = ADMIN_TABS.find((t) => t.key === active) ?? ADMIN_TABS[0];

  // Realtime: notify admin of incoming chat messages
  useEffect(() => {
    if (!user || !isSupabaseConfigured()) return;
    const ch = supabase.channel(`admin-incoming-${user.id}-${Math.random().toString(36).slice(2, 7)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `receiver_id=eq.${user.id}` }, (p: any) => {
        const m = p.new;
        if (m.sender_id === user.id) return;
        playNotifySound();
        toast.message("New support message", { description: m.message?.slice(0, 80) || "Tap Support Chat to reply" });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden lg:flex w-72 shrink-0 border-r border-sidebar-border sticky top-0 h-screen">
        <SideNav active={active} onSelect={onSelect} />
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 h-16 border-b border-border/80 bg-background/90 backdrop-blur-xl shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08)]">
          <div className="flex h-full items-center gap-3 px-3 sm:px-5">
            <div className="lg:hidden">
              <MenuButton3D onClick={() => setOpen(true)} ariaLabel="Open admin menu" tone="amber" />
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon3D icon={current.icon} tone={current.tone} size="sm" active />
              <h1 className="font-display font-bold text-sm sm:text-base truncate">{current.label}</h1>
            </div>
            <div className="flex-1" />
            <Link to="/" className="hidden lg:block">
              <Button size="sm" variant="outline" className="rounded-xl">View App</Button>
            </Link>
          </div>
        </header>
        <main className="flex-1 px-4 sm:px-6 py-5 max-w-5xl w-full mx-auto">{children}</main>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          className="p-0 w-72 bg-sidebar border-sidebar-border text-sidebar-foreground [&>button]:text-white/85 [&>button:hover]:text-white [&>button]:bg-white/10 [&>button]:rounded-lg [&>button]:p-1"
        >
          <SheetHeader className="sr-only"><SheetTitle>Admin Menu</SheetTitle></SheetHeader>
          <SideNav active={active} onSelect={onSelect} onClose={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
