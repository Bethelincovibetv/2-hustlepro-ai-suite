import { useState, useEffect } from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  Popover, PopoverContent, PopoverTrigger,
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

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const [notiRes, readRes] = await Promise.all([
        supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(20),
        supabase.from("user_notification_reads").select("notification_id").eq("user_id", user.id),
      ]);
      if (notiRes.data) setNotifications(notiRes.data);
      if (readRes.data) setReadIds(new Set(readRes.data.map((r: any) => r.notification_id)));
    };
    fetch();
  }, [user]);

  const unreadCount = notifications.filter(n => !readIds.has(n.id)).length;

  const openNotification = async (n: Notification) => {
    if (user && !readIds.has(n.id)) {
      await supabase.from("user_notification_reads").insert({ user_id: user.id, notification_id: n.id } as any);
      setReadIds(prev => new Set([...prev, n.id]));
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

  const markAllRead = async () => {
    if (!user) return;
    const unread = notifications.filter(n => !readIds.has(n.id));
    if (unread.length === 0) return;
    const inserts = unread.map(n => ({ user_id: user.id, notification_id: n.id }));
    await supabase.from("user_notification_reads").insert(inserts as any);
    setReadIds(new Set(notifications.map(n => n.id)));
  };

  if (!user) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative p-1.5 rounded-full hover:bg-muted transition-colors">
          <Bell className="h-5 w-5 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h4 className="font-semibold text-sm">Notifications</h4>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={markAllRead}>
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-72">
          {notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No notifications yet</p>
          ) : (
            notifications.map(n => {
              const isRead = readIds.has(n.id);
              return (
                <button
                  key={n.id}
                  className={`w-full text-left px-4 py-3 border-b border-border last:border-0 hover:bg-muted/50 transition-colors ${!isRead ? "bg-primary/5" : ""}`}
                  onClick={() => openNotification(n)}
                >
                  <div className="flex items-start gap-2">
                    {!isRead && <span className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />}
                    <div className={!isRead ? "" : "ml-4"}>
                      <p className="font-medium text-sm">{n.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                      {n.image_url && (
                        <img src={n.image_url} alt="" className="mt-2 rounded-lg w-full max-h-40 object-cover" />
                      )}
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(n.created_at).toLocaleDateString()}
                        </p>
                        {(n.link_url || defaultLinkForType(n.type)) && (
                          <span className="text-[10px] text-primary font-medium">View →</span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

// Default routes when an admin didn't set a link_url on the notification.
function defaultLinkForType(type: string): string | null {
  switch (type) {
    case "success": return "/dashboard";
    case "warning": return "/vendors";
    case "chat": return "/chat";
    case "ad": return "/ads";
    case "order": return "/my-website/orders";
    case "booking": return "/my-website/bookings";
    case "collab": return "/collabs";
    case "community": return "/community";
    default: return null;
  }
}
