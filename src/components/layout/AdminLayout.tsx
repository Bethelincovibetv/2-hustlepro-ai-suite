import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Shield, Users, Store, Image as ImageIcon, Megaphone, Globe, Bell,
  Building2, Settings, ArrowLeft, Menu, LogOut, ChevronRight, MessageCircle,
  LayoutDashboard, Zap, Target, Bot,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { playNotifySound } from "@/lib/sounds";
import { toast } from "sonner";

export const ADMIN_TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard, desc: "Analytics & quick actions" },
  { key: "users", label: "Users & Wallets", icon: Users, desc: "Credits, vendor upgrades" },
  { key: "credits", label: "Credit Management", icon: Zap, desc: "Tool pricing & transaction log" },
  { key: "goals", label: "Goals", icon: Target, desc: "User goals & progress" },
  { key: "executor", label: "AI Executor", icon: Bot, desc: "Pricing, duration & subscribers" },
  { key: "aiops", label: "AI Ops", icon: Bot, desc: "Tool registry & AI providers" },
  { key: "settings", label: "Platform Settings", icon: Settings, desc: "AdSense & platform config" },
  { key: "store", label: "App Store", icon: Store, desc: "Products & access links" },
  { key: "sliders", label: "Sliders", icon: ImageIcon, desc: "Dashboard hero slides" },
  { key: "ads", label: "Ad Campaigns", icon: Megaphone, desc: "Approve & price ads" },
  { key: "network", label: "GGD Network", icon: Globe, desc: "Ad network settings" },
  { key: "notifs", label: "Notifications", icon: Bell, desc: "In-app & push messaging" },
  { key: "business", label: "Directory", icon: Building2, desc: "Approve listings" },
  { key: "chat", label: "Support Chat", icon: MessageCircle, desc: "User conversations" },
  { key: "toggles", label: "Feature Flags", icon: Settings, desc: "Turn features on/off" },
];

function SideNav({
  active, onSelect, onClose,
}: { active: string; onSelect: (k: string) => void; onClose?: () => void }) {
  const { signOut } = useAuth();
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-5 h-16 border-b border-sidebar-border flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        <div className="leading-tight">
          <p className="font-display font-bold text-sm">Admin Portal</p>
          <p className="text-[10px] text-sidebar-foreground/60">Manage everything</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {ADMIN_TABS.map((t) => {
          const isActive = t.key === active;
          return (
            <button
              key={t.key}
              onClick={() => { onSelect(t.key); onClose?.(); }}
              className={`w-full text-left flex items-center gap-3 rounded-lg px-3 py-2.5 transition ${
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent"
              }`}
            >
              <t.icon className="h-4 w-4 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-tight truncate">{t.label}</p>
                <p className="text-[10px] opacity-70 truncate">{t.desc}</p>
              </div>
              {isActive && <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3 space-y-2">
        <Link to="/" onClick={onClose}>
          <Button variant="ghost" size="sm" className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to App
          </Button>
        </Link>
        <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent">
          <LogOut className="h-4 w-4 mr-2" /> Sign Out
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
    if (!user) return;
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
        <header className="sticky top-0 z-40 h-14 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="flex h-full items-center gap-2 px-3 sm:px-5">
            <button onClick={() => setOpen(true)} className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <current.icon className="h-4 w-4 text-primary" />
              <h1 className="font-display font-bold text-sm sm:text-base">{current.label}</h1>
            </div>
            <div className="flex-1" />
            <Link to="/" className="hidden lg:block">
              <Button size="sm" variant="outline">View App</Button>
            </Link>
          </div>
        </header>
        <main className="flex-1 px-4 sm:px-6 py-5 max-w-5xl w-full mx-auto">{children}</main>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="p-0 w-72 bg-sidebar border-sidebar-border">
          <SheetHeader className="sr-only"><SheetTitle>Admin Menu</SheetTitle></SheetHeader>
          <SideNav active={active} onSelect={onSelect} onClose={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
