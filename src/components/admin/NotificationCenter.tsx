import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Send, Bell, Search, Loader2, Trash2 } from "lucide-react";

export interface NotifUser { user_id: string; display_name: string | null; push_opted_in?: boolean }

type Audience = "all" | "push" | "selected" | "role";

export default function NotificationCenter({ users }: { users: NotifUser[] }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("general");
  const [linkUrl, setLinkUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [role, setRole] = useState("vendor");
  const [selected, setSelected] = useState<string[]>([]);
  const [userQuery, setUserQuery] = useState("");
  const [inApp, setInApp] = useState(true);
  const [push, setPush] = useState(false);
  const [sending, setSending] = useState(false);

  const [history, setHistory] = useState<any[]>([]);
  const [blasts, setBlasts] = useState<any[]>([]);
  const [reads, setReads] = useState<Record<string, number>>({});

  const loadHistory = async () => {
    const [n, b, r] = await Promise.all([
      supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("push_blasts").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.from("user_notification_reads").select("notification_id"),
    ]);
    setHistory(n.data || []);
    setBlasts(b.data || []);
    const m: Record<string, number> = {};
    (r.data || []).forEach((x: any) => { m[x.notification_id] = (m[x.notification_id] || 0) + 1; });
    setReads(m);
  };

  useEffect(() => { loadHistory(); }, []);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users.slice(0, 40);
    return users.filter(u => (u.display_name || u.user_id).toLowerCase().includes(q)).slice(0, 40);
  }, [users, userQuery]);

  const resolveTargets = async (): Promise<string[] | null> => {
    if (audience === "all") return null;
    if (audience === "push") return users.filter(u => u.push_opted_in).map(u => u.user_id);
    if (audience === "selected") return selected;
    const { data } = await supabase.from("user_roles").select("user_id").eq("role", role as any);
    return (data || []).map((r: any) => r.user_id);
  };

  const send = async () => {
    if (!title.trim() || !message.trim()) return toast.error("Title and message are required");
    if (!inApp && !push) return toast.error("Pick at least one delivery channel");
    setSending(true);
    try {
      const targets = await resolveTargets();
      if (targets && targets.length === 0) {
        setSending(false);
        return toast.error("No recipients match this audience");
      }

      if (inApp) {
        const { error } = await supabase.from("notifications").insert({
          title: title.trim(),
          message: message.trim(),
          type,
          link_url: linkUrl.trim() || null,
          image_url: imageUrl.trim() || null,
        } as any);
        if (error) throw error;
      }

      if (push) {
        if (!isSupabaseConfigured()) {
          throw new Error("Push notifications require an active Supabase backend configuration.");
        }
        const { error } = await supabase.functions.invoke("send-push", {
          body: {
            title: title.trim(),
            message: message.trim(),
            url: linkUrl.trim() || undefined,
            imageUrl: imageUrl.trim() || undefined,
            userIds: targets || undefined,
          },
        });
        if (error) throw error;
      }

      toast.success("Notification sent");
      setTitle(""); setMessage(""); setLinkUrl(""); setImageUrl(""); setSelected([]);
      loadHistory();
    } catch (e: any) {
      toast.error(e?.message || "Failed to send");
    } finally {
      setSending(false);
    }
  };

  const removeNotification = async (id: string) => {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setHistory(prev => prev.filter(n => n.id !== id));
  };

  return (
    <Tabs defaultValue="compose" className="space-y-4">
      <TabsList className="grid grid-cols-2 w-full max-w-sm">
        <TabsTrigger value="compose">Compose</TabsTrigger>
        <TabsTrigger value="history">Delivery history</TabsTrigger>
      </TabsList>

      <TabsContent value="compose" className="space-y-4 mt-0">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Message</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="text-xs">Title</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="New feature is live" />
            </div>
            <div>
              <Label className="text-xs">Message</Label>
              <Textarea rows={3} value={message} onChange={e => setMessage(e.target.value)} placeholder="Tell users what's new…" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["general", "chat", "ad", "order", "booking", "collab", "community", "credit"].map(t => (
                      <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Click-through link (optional)</Label>
                <Input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} placeholder="/tools" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Image URL (optional)</Label>
              <Input value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://…" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Audience & channels</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                ["all", "All users"], ["push", "Push subscribers"], ["selected", "Selected users"], ["role", "By role"],
              ] as [Audience, string][]).map(([key, label]) => (
                <Button key={key} size="sm" variant={audience === key ? "default" : "outline"}
                  className="h-9 text-xs" onClick={() => setAudience(key)}>{label}</Button>
              ))}
            </div>

            {audience === "role" && (
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["admin", "moderator", "vendor", "user"].map(r => (
                    <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {audience === "selected" && (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input className="pl-9" placeholder="Search users…" value={userQuery} onChange={e => setUserQuery(e.target.value)} />
                </div>
                <p className="text-[10px] text-muted-foreground">{selected.length} selected</p>
                <div className="max-h-56 overflow-y-auto rounded-xl border border-border divide-y divide-border">
                  {filteredUsers.map(u => {
                    const on = selected.includes(u.user_id);
                    return (
                      <button key={u.user_id} type="button"
                        onClick={() => setSelected(prev => on ? prev.filter(x => x !== u.user_id) : [...prev, u.user_id])}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between ${on ? "bg-primary/10" : "hover:bg-muted"}`}>
                        <span className="truncate">{u.display_name || u.user_id.slice(0, 8)}</span>
                        {on && <Badge className="text-[10px]">Selected</Badge>}
                      </button>
                    );
                  })}
                  {filteredUsers.length === 0 && <p className="text-xs text-muted-foreground p-3">No users match.</p>}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <div>
                  <p className="text-sm font-medium">In-app notification</p>
                  <p className="text-[10px] text-muted-foreground">Appears in every user's notification bell</p>
                </div>
                <Switch checked={inApp} onCheckedChange={setInApp} />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <div>
                  <p className="text-sm font-medium">Push notification</p>
                  <p className="text-[10px] text-muted-foreground">Delivered to the selected audience's devices</p>
                </div>
                <Switch checked={push} onCheckedChange={setPush} />
              </div>
            </div>

            {(title || message) && (
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">Preview</p>
                <div className="flex gap-2">
                  <Bell className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{title || "Title"}</p>
                    <p className="text-xs text-muted-foreground">{message || "Message body"}</p>
                    {imageUrl && <img src={imageUrl} alt="Notification preview" className="mt-2 rounded-lg max-h-32 object-cover" />}
                  </div>
                </div>
              </div>
            )}

            <Button className="w-full" onClick={send} disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Send className="h-4 w-4 mr-1" />}
              Send notification
            </Button>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="history" className="space-y-4 mt-0">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">In-app notifications</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {history.map(n => (
              <div key={n.id} className="flex items-start gap-2 rounded-xl border border-border p-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{n.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {new Date(n.created_at).toLocaleString()} · {reads[n.id] || 0} read
                  </p>
                </div>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeNotification(n.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            {history.length === 0 && <p className="text-xs text-muted-foreground">Nothing sent yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Push blasts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {blasts.map(b => (
              <div key={b.id} className="rounded-xl border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate">{b.title}</p>
                  <Badge variant={b.status === "sent" ? "default" : "secondary"} className="text-[10px]">{b.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{b.message}</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {new Date(b.created_at).toLocaleString()} · {b.recipients} recipients
                </p>
              </div>
            ))}
            {blasts.length === 0 && <p className="text-xs text-muted-foreground">No push blasts yet.</p>}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}