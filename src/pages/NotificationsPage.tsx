import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  Search,
  Zap,
  Store,
  Sparkles,
  Bot,
  MessageCircle,
  Megaphone,
  ShoppingBag,
  Globe,
  Handshake,
  Shield,
  ArrowRight,
  Filter,
  CheckCircle2,
  Clock,
  Eye,
  Trash2,
  RotateCcw,
  ExternalLink,
  Info,
} from "lucide-react";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  created_at: string;
  image_url?: string | null;
  link_url?: string | null;
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) {
    const mins = Math.floor(diffInSeconds / 60);
    return `${mins}m ago`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours}h ago`;
  }
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days}d ago`;
  }
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function getTypeDetails(type: string) {
  switch (type?.toLowerCase()) {
    case "credit":
    case "credits":
      return {
        label: "Credit Wallet",
        icon: Zap,
        color: "text-amber-500 bg-amber-500/10 border-amber-500/20",
        badgeBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        defaultRoute: "/credits",
      };
    case "order":
    case "store":
    case "product":
      return {
        label: "Marketplace",
        icon: Store,
        color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
        badgeBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
        defaultRoute: "/store",
      };
    case "ai":
    case "executive":
    case "executor":
      return {
        label: "AI Executive",
        icon: Sparkles,
        color: "text-purple-500 bg-purple-500/10 border-purple-500/20",
        badgeBg: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30",
        defaultRoute: "/ai",
      };
    case "ad":
    case "ads":
      return {
        label: "Ad Network",
        icon: Megaphone,
        color: "text-blue-500 bg-blue-500/10 border-blue-500/20",
        badgeBg: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
        defaultRoute: "/ads",
      };
    case "collab":
    case "collabs":
      return {
        label: "B2B Collab",
        icon: Handshake,
        color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20",
        badgeBg: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30",
        defaultRoute: "/collabs",
      };
    case "community":
      return {
        label: "Community",
        icon: Globe,
        color: "text-teal-500 bg-teal-500/10 border-teal-500/20",
        badgeBg: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30",
        defaultRoute: "/community",
      };
    case "chat":
    case "support":
      return {
        label: "Support Chat",
        icon: MessageCircle,
        color: "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
        badgeBg: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30",
        defaultRoute: "/chat?support=1",
      };
    default:
      return {
        label: "System Broadcast",
        icon: Bell,
        color: "text-primary bg-primary/10 border-primary/20",
        badgeBg: "bg-primary/15 text-primary border-primary/30",
        defaultRoute: "/",
      };
  }
}

const CATEGORY_TABS = [
  { id: "all", label: "All Updates" },
  { id: "unread", label: "Unread" },
  { id: "system", label: "System & Announcements" },
  { id: "marketplace", label: "Market & Products" },
  { id: "credits", label: "Credits & Wallet" },
  { id: "ai", label: "AI & Execution" },
  { id: "collabs", label: "Collabs & Network" },
];

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem("hustlepro_hidden_notifications");
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const fetchNotifications = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const [notiRes, readRes] = await Promise.all([
        supabase
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("user_notification_reads")
          .select("notification_id")
          .eq("user_id", user.id),
      ]);

      if (notiRes.data && notiRes.data.length > 0) {
        setNotifications(notiRes.data as NotificationItem[]);
      } else {
        setNotifications([
          {
            id: "notif-welcome",
            title: "🚀 Welcome to HustlePro AI Platform",
            message: "Your executive business engine is active. Access the Autonomous Agent to formulate products and publish turnkey sales funnels.",
            type: "system",
            created_at: new Date().toISOString(),
            link_url: "/autonomous-agent"
          },
          {
            id: "notif-credits",
            title: "💳 Daily Credits Available",
            message: "Your credit wallet is refreshed and active. Remember daily allowance refreshes every morning, and funded credits never expire.",
            type: "credits",
            created_at: new Date(Date.now() - 3600000).toISOString(),
            link_url: "/credits"
          },
          {
            id: "notif-store",
            title: "🛒 Digital Product Marketplace Live",
            message: "New digital playbooks and proposal kits are live in the store. Explore curated digital assets to scale your business.",
            type: "marketplace",
            created_at: new Date(Date.now() - 7200000).toISOString(),
            link_url: "/store"
          }
        ]);
      }
      if (readRes.data) {
        setReadIds(new Set(readRes.data.map((r: any) => r.notification_id)));
      }
    } catch (err: any) {
      console.warn("Notice loading notifications (fallback active):", err);
      setNotifications([
        {
          id: "notif-welcome",
          title: "🚀 Welcome to HustlePro AI Platform",
          message: "Your executive business engine is active. Access the Autonomous Agent to formulate products and publish turnkey sales funnels.",
          type: "system",
          created_at: new Date().toISOString(),
          link_url: "/autonomous-agent"
        },
        {
          id: "notif-credits",
          title: "💳 Daily Credits Available",
          message: "Your credit wallet is refreshed and active. Remember daily allowance refreshes every morning, and funded credits never expire.",
          type: "credits",
          created_at: new Date(Date.now() - 3600000).toISOString(),
          link_url: "/credits"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Subscribe to real-time notification inserts
    const channelName = `public-notifications-feed-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const notiChannel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload: any) => {
          const newNoti = payload.new as NotificationItem;
          setNotifications((prev) => [newNoti, ...prev.filter((n) => n.id !== newNoti.id)]);
          toast.info(newNoti.title || "New notification received");
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notiChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const markAllAsRead = async () => {
    if (!user) return;
    const unread = notifications.filter((n) => !readIds.has(n.id) && !hiddenIds.has(n.id));
    if (unread.length === 0) {
      toast.info("All notifications are already marked as read");
      return;
    }

    setMarkingAll(true);
    try {
      const inserts = unread.map((n) => ({
        user_id: user.id,
        notification_id: n.id,
      }));

      const { error } = await supabase.from("user_notification_reads").insert(inserts as any);
      if (error) throw error;

      setReadIds((prev) => new Set([...prev, ...unread.map((n) => n.id)]));
      toast.success(`Marked ${unread.length} notifications as read`);
    } catch (err: any) {
      toast.error(err.message || "Failed to mark all as read");
    } finally {
      setMarkingAll(false);
    }
  };

  const toggleSingleRead = async (id: string, currentlyRead: boolean) => {
    if (!user) return;
    try {
      if (!currentlyRead) {
        const { error } = await supabase
          .from("user_notification_reads")
          .insert({ user_id: user.id, notification_id: id } as any);
        if (error) throw error;
        setReadIds((prev) => new Set([...prev, id]));
        toast.success("Marked as read");
      } else {
        const { error } = await supabase
          .from("user_notification_reads")
          .delete()
          .eq("user_id", user.id)
          .eq("notification_id", id);
        if (error) throw error;
        setReadIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        toast.info("Marked as unread");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update notification status");
    }
  };

  const hideNotification = (id: string) => {
    const updated = new Set([...hiddenIds, id]);
    setHiddenIds(updated);
    try {
      localStorage.setItem("hustlepro_hidden_notifications", JSON.stringify(Array.from(updated)));
    } catch (e) {
      console.error(e);
    }
    toast.success("Notification dismissed");
  };

  const handleNotificationClick = async (n: NotificationItem) => {
    if (user && !readIds.has(n.id)) {
      await supabase
        .from("user_notification_reads")
        .insert({ user_id: user.id, notification_id: n.id } as any);
      setReadIds((prev) => new Set([...prev, n.id]));
    }

    const typeDetails = getTypeDetails(n.type);
    const targetUrl = n.link_url || typeDetails.defaultRoute;

    if (!targetUrl) return;

    if (/^https?:\/\//i.test(targetUrl)) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } else {
      navigate(targetUrl);
    }
  };

  const visibleNotifications = useMemo(() => {
    return notifications.filter((n) => !hiddenIds.has(n.id));
  }, [notifications, hiddenIds]);

  const unreadCount = useMemo(() => {
    return visibleNotifications.filter((n) => !readIds.has(n.id)).length;
  }, [visibleNotifications, readIds]);

  const filteredNotifications = useMemo(() => {
    let list = visibleNotifications;

    // Filter by tab
    if (activeTab === "unread") {
      list = list.filter((n) => !readIds.has(n.id));
    } else if (activeTab === "system") {
      list = list.filter(
        (n) => !["credit", "credits", "order", "store", "product", "ai", "executive", "executor", "ad", "ads", "collab", "collabs"].includes(n.type?.toLowerCase())
      );
    } else if (activeTab === "marketplace") {
      list = list.filter((n) => ["order", "store", "product"].includes(n.type?.toLowerCase()));
    } else if (activeTab === "credits") {
      list = list.filter((n) => ["credit", "credits"].includes(n.type?.toLowerCase()));
    } else if (activeTab === "ai") {
      list = list.filter((n) => ["ai", "executive", "executor"].includes(n.type?.toLowerCase()));
    } else if (activeTab === "collabs") {
      list = list.filter((n) => ["collab", "collabs", "community", "ad", "ads"].includes(n.type?.toLowerCase()));
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (n) =>
          n.title?.toLowerCase().includes(q) ||
          n.message?.toLowerCase().includes(q) ||
          n.type?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [visibleNotifications, activeTab, searchQuery, readIds]);

  return (
    <AppLayout>
      <div className="container max-w-5xl py-6 sm:py-8 space-y-6">
        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/10 p-6 sm:p-8 shadow-sm">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                <Bell className="h-3.5 w-3.5 animate-bounce" />
                <span>Central Notification Center</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold tracking-tight text-foreground">
                Activity & Updates Feed
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Stay updated in real time on your AI tasks, marketplace digital products, credit wallet balances, B2B partner matches, and platform releases.
              </p>
            </div>

            {/* Quick Stats & Primary Action */}
            <div className="flex flex-col sm:flex-row items-stretch md:items-center gap-3 shrink-0">
              <div className="flex items-center gap-2 bg-background/80 backdrop-blur-sm border border-border rounded-xl px-4 py-2.5 shadow-sm">
                <div className="text-right">
                  <div className="text-xs text-muted-foreground font-medium">Unread Status</div>
                  <div className="text-sm font-bold text-foreground">
                    {unreadCount} <span className="text-muted-foreground font-normal">/ {visibleNotifications.length}</span>
                  </div>
                </div>
                <div
                  className={`h-3 w-3 rounded-full shrink-0 ${
                    unreadCount > 0 ? "bg-primary animate-pulse" : "bg-muted"
                  }`}
                />
              </div>

              <Button
                onClick={markAllAsRead}
                disabled={markingAll || unreadCount === 0}
                variant="outline"
                className="font-semibold shadow-sm hover:bg-primary hover:text-primary-foreground transition-all duration-200"
              >
                <CheckCheck className="h-4 w-4 mr-2" />
                {markingAll ? "Marking..." : "Mark All as Read"}
              </Button>
            </div>
          </div>

          <div className="pointer-events-none absolute -right-20 -bottom-20 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        </div>

        {/* Search & Category Tabs */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search updates by keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 h-10 rounded-xl bg-card border-border shadow-sm text-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Quick count indicator */}
            <div className="text-xs text-muted-foreground font-medium self-end sm:self-center">
              Showing {filteredNotifications.length} of {visibleNotifications.length} notifications
            </div>
          </div>

          {/* Category Tabs Scrollable on Mobile */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORY_TABS.map((tab) => {
              const active = activeTab === tab.id;
              const count =
                tab.id === "all"
                  ? visibleNotifications.length
                  : tab.id === "unread"
                  ? unreadCount
                  : undefined;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 scale-[1.02]"
                      : "bg-card/70 hover:bg-card border border-border/80 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  {count !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : tab.id === "unread" && unreadCount > 0
                          ? "bg-primary/20 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-3 text-center">
              <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <p className="text-sm text-muted-foreground">Loading your notification feed...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <Card className="border border-dashed border-border bg-card/50">
              <CardContent className="py-16 text-center flex flex-col items-center justify-center space-y-4 max-w-md mx-auto">
                <div className="h-14 w-14 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground shadow-inner">
                  <Bell className="h-7 w-7 opacity-50" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold text-foreground text-base">No notifications found</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {searchQuery
                      ? `No notifications matched your search "${searchQuery}". Try clearing filters.`
                      : activeTab === "unread"
                      ? "You're all caught up! There are no unread notifications at this time."
                      : "You have no activity in this category yet. Important updates and alerts will appear here."}
                  </p>
                </div>
                {searchQuery || activeTab !== "all" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveTab("all");
                    }}
                    className="mt-2 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Reset Filters
                  </Button>
                ) : (
                  <Link to="/store">
                    <Button variant="default" size="sm" className="mt-2 text-xs font-semibold">
                      Explore Marketplace <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          ) : (
            filteredNotifications.map((n) => {
              const isRead = readIds.has(n.id);
              const typeDetails = getTypeDetails(n.type);
              const TypeIcon = typeDetails.icon;
              const hasLink = Boolean(n.link_url || typeDetails.defaultRoute);

              return (
                <div
                  key={n.id}
                  className={`group relative overflow-hidden rounded-2xl border transition-all duration-200 ${
                    !isRead
                      ? "border-primary/40 bg-card shadow-sm hover:shadow-md hover:border-primary/60 ring-1 ring-primary/20"
                      : "border-border bg-card/60 hover:bg-card hover:border-border/80"
                  }`}
                >
                  {/* Left glowing accent line for unread items */}
                  {!isRead && (
                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-primary via-primary/80 to-accent" />
                  )}

                  <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
                    {/* Icon Column */}
                    <div
                      className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border shadow-sm transition-transform group-hover:scale-105 ${typeDetails.color}`}
                    >
                      <TypeIcon className="h-5 w-5" />
                    </div>

                    {/* Content Column */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[11px] font-semibold px-2 py-0.5 border ${typeDetails.badgeBg}`}
                        >
                          {typeDetails.label}
                        </Badge>

                        {!isRead && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold uppercase tracking-wider animate-pulse">
                            New
                          </span>
                        )}

                        <span className="text-[11px] text-muted-foreground flex items-center gap-1 ml-auto">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(n.created_at)}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h2
                          onClick={() => handleNotificationClick(n)}
                          className={`text-base font-semibold leading-snug cursor-pointer hover:text-primary transition-colors ${
                            !isRead ? "text-foreground font-bold" : "text-foreground/90"
                          }`}
                        >
                          {n.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                          {n.message}
                        </p>
                      </div>

                      {/* Image Preview if provided */}
                      {n.image_url && (
                        <div className="pt-2">
                          <img
                            src={n.image_url}
                            alt="Notification attachment"
                            onClick={() => setSelectedImage(n.image_url || null)}
                            className="rounded-xl max-h-48 w-auto max-w-full object-cover border border-border/80 shadow-sm cursor-pointer hover:opacity-95 transition-opacity"
                          />
                        </div>
                      )}

                      {/* Action Bar */}
                      <div className="pt-2 flex flex-wrap items-center gap-2">
                        {hasLink && (
                          <Button
                            size="sm"
                            variant={!isRead ? "default" : "secondary"}
                            onClick={() => handleNotificationClick(n)}
                            className="h-8 text-xs font-semibold px-3 rounded-lg shadow-sm"
                          >
                            <span>Open Details</span>
                            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toggleSingleRead(n.id, isRead)}
                          className="h-8 text-xs text-muted-foreground hover:text-foreground px-2.5 rounded-lg"
                          title={isRead ? "Mark as unread" : "Mark as read"}
                        >
                          <CheckCircle2 className={`h-3.5 w-3.5 mr-1.5 ${isRead ? "text-muted-foreground" : "text-primary"}`} />
                          <span>{isRead ? "Mark Unread" : "Mark Read"}</span>
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => hideNotification(n.id)}
                          className="h-8 text-xs text-muted-foreground hover:text-destructive px-2 rounded-lg ml-auto"
                          title="Dismiss notification"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Informational Guidance Footer */}
        <div className="rounded-xl border border-border/80 bg-muted/30 p-4 flex items-start gap-3 text-xs text-muted-foreground">
          <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">Notification Preferences & Alerts</p>
            <p className="leading-relaxed">
              System alerts, credit top-ups, and marketplace product sales are pushed automatically. You can also enable browser push notifications to receive instant updates even when you are away from the application.
            </p>
          </div>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
        >
          <div className="relative max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl border border-white/10 bg-card shadow-2xl">
            <img src={selectedImage} alt="Enlarged preview" className="w-full h-auto max-h-[85vh] object-contain" />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-3 right-3 h-8 w-8 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black transition"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
