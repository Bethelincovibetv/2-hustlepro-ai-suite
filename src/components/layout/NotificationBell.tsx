import { useState, useEffect } from "react";
import { Bell, CheckCheck, ArrowRight, Sparkles, Zap, Store, Megaphone, Handshake, Globe, MessageCircle } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { useAuth } from "@/contexts/AuthContext";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  created_at: string;
  image_url?: string | null;
  link_url?: string | null;
}

function formatShortTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
}

function getIconForType(type: string) {
  switch (type?.toLowerCase()) {
    case "credit":
    case "credits":
      return <Zap className="h-3.5 w-3.5 text-amber-500" />;
    case "order":
    case "store":
    case "product":
      return <Store className="h-3.5 w-3.5 text-emerald-500" />;
    case "ai":
    case "executive":
    case "executor":
      return <Sparkles className="h-3.5 w-3.5 text-purple-500" />;
    case "ad":
    case "ads":
      return <Megaphone className="h-3.5 w-3.5 text-blue-500" />;
    case "collab":
    case "collabs":
      return <Handshake className="h-3.5 w-3.5 text-indigo-500" />;
    case "community":
      return <Globe className="h-3.5 w-3.5 text-teal-500" />;
    case "chat":
    case "support":
      return <MessageCircle className="h-3.5 w-3.5 text-cyan-500" />;
    default:
      return <Bell className="h-3.5 w-3.5 text-primary" />;
  }
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  const fetchNotifications = async () => {
    if (!user || !isSupabaseConfigured()) return;
    try {
      const [notiRes, readRes] = await Promise.all([
        supabase
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("user_notification_reads")
          .select("notification_id")
          .eq("user_id", user.id),
      ]);
      if (notiRes.data) setNotifications(notiRes.data as Notification[]);
      if (readRes.data) setReadIds(new Set(readRes.data.map((r: any) => r.notification_id)));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    fetchNotifications();

    // Subscribe to incoming notifications
    const channelName = `bell-notifications-${user?.id || "guest"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload: any) => {
          const item = payload.new as Notification;
          setNotifications((prev) => [item, ...prev.filter((x) => x.id !== item.id)]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  const openNotification = async (n: Notification) => {
    if (user && !readIds.has(n.id)) {
      await supabase
        .from("user_notification_reads")
        .insert({ user_id: user.id, notification_id: n.id } as any);
      setReadIds((prev) => new Set([...prev, n.id]));
    }
    setOpen(false);
    const target = n.link_url || defaultLinkForType(n.type);
    if (!target) return;
    if (/^https?:\/\//i.test(target)) {
      window.open(target, "_blank", "noopener");
    } else {
      navigate(target);
    }
  };

  const markAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    const unread = notifications.filter((n) => !readIds.has(n.id));
    if (unread.length === 0) return;
    const inserts = unread.map((n) => ({ user_id: user.id, notification_id: n.id }));
    await supabase.from("user_notification_reads").insert(inserts as any);
    setReadIds(new Set(notifications.map((n) => n.id)));
  };

  if (!user) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-border/90 bg-gradient-to-b from-card to-muted/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.7),0_3px_0_0_rgba(148,163,184,0.35),0_6px_12px_-4px_rgba(0,0,0,0.12)] hover:border-primary/40 active:translate-y-0.5 active:shadow-none transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/30"
          aria-label="View notifications"
          title="Notifications & Updates"
        >
          <Bell className={`h-5 w-5 transition-transform duration-200 ${unreadCount > 0 ? "text-primary" : "text-foreground/75"}`} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-gradient-to-b from-rose-500 to-red-600 text-[10px] font-black text-white shadow-[0_2px_6px_rgba(220,38,38,0.5)] ring-2 ring-background">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-84 sm:w-96 p-0 shadow-2xl border-border/90 rounded-2xl overflow-hidden" align="end">
        {/* Popover Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border bg-card">
          <div className="flex items-center gap-2">
            <h4 className="font-display font-bold text-sm text-foreground">Notifications</h4>
            {unreadCount > 0 ? (
              <Badge variant="default" className="text-[10px] h-5 px-2 font-bold bg-primary text-primary-foreground">
                {unreadCount} new
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px] h-5 px-1.5 font-normal text-muted-foreground">
                All caught up
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 px-2 text-primary hover:text-primary hover:bg-primary/10 font-semibold"
              onClick={markAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        {/* Scrollable list */}
        <ScrollArea className="max-h-80 divide-y divide-border">
          {notifications.length === 0 ? (
            <div className="py-10 text-center px-4 space-y-2">
              <div className="h-10 w-10 mx-auto rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
                <Bell className="h-5 w-5 opacity-40" />
              </div>
              <p className="text-xs font-medium text-foreground">No notifications yet</p>
              <p className="text-[11px] text-muted-foreground">
                Important platform alerts and system activity will appear here.
              </p>
            </div>
          ) : (
            notifications.map((n) => {
              const isRead = readIds.has(n.id);
              return (
                <button
                  key={n.id}
                  className={`w-full text-left px-4 py-3 border-b border-border/50 last:border-0 hover:bg-muted/60 transition-colors flex items-start gap-3 ${
                    !isRead ? "bg-primary/5" : "bg-card/40"
                  }`}
                  onClick={() => openNotification(n)}
                >
                  <div className="mt-0.5 h-7 w-7 rounded-lg bg-background border border-border/80 flex items-center justify-center shrink-0 shadow-xs">
                    {getIconForType(n.type)}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className={`text-xs font-semibold truncate ${!isRead ? "text-foreground font-bold" : "text-foreground/80"}`}>
                        {n.title}
                      </p>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {formatShortTime(n.created_at)}
                      </span>
                    </div>

                    <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                      {n.message}
                    </p>

                    {n.image_url && (
                      <img
                        src={n.image_url}
                        alt=""
                        className="mt-1.5 rounded-lg w-full max-h-24 object-cover border border-border/60"
                      />
                    )}
                  </div>

                  {!isRead && (
                    <span className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0 shadow-xs shadow-primary" />
                  )}
                </button>
              );
            })
          )}
        </ScrollArea>

        {/* Popover Footer link */}
        <div className="p-2.5 border-t border-border bg-muted/30">
          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl bg-card border border-border/80 hover:bg-primary hover:text-primary-foreground hover:border-primary text-xs font-semibold text-foreground transition-all duration-200 shadow-sm"
          >
            <span>Open Notification Center</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function defaultLinkForType(type: string): string | null {
  switch (type?.toLowerCase()) {
    case "credit":
    case "credits":
      return "/credits";
    case "order":
    case "store":
    case "product":
      return "/store";
    case "ai":
    case "executive":
    case "executor":
      return "/ai";
    case "ad":
    case "ads":
      return "/ads";
    case "collab":
    case "collabs":
      return "/collabs";
    case "community":
      return "/community";
    case "chat":
    case "support":
      return "/chat?support=1";
    default:
      return "/notifications";
  }
}
