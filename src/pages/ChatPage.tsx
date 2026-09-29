import { useState, useEffect, useRef } from "react";
import AppLayout from "@/components/layout/AppLayout";
import {
  MessageCircle,
  Send,
  ArrowLeft,
  Banknote,
  Copy,
  Check,
  ImagePlus,
  Loader2,
  Volume2,
  VolumeX,
  X,
  Download,
  ExternalLink,
  Sparkles,
  Maximize2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams, Link } from "react-router-dom";
import { toast } from "sonner";
import { playNotifySound } from "@/lib/sounds";

interface ChatThread {
  user_id: string;
  display_name: string;
  last_message: string;
  unread: number;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  message: string;
  created_at: string;
  read: boolean;
}

export default function ChatPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const toUserIdParam = searchParams.get("to");
  const supportMode = searchParams.get("support");
  const [toUserId, setToUserId] = useState<string | null>(toUserIdParam);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(toUserIdParam);
  const [activeName, setActiveName] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [otherVendor, setOtherVendor] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const imgInputRef = useRef<HTMLInputElement>(null);

  // In-app image preview modal (never navigates away to raw supabase url)
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Load vendor details of the other party
  useEffect(() => {
    setOtherVendor(null);
    if (!activeChat) return;
    supabase
      .from("credit_vendors")
      .select("vendor_name, price_per_credit, currency, bank_name, bank_account_name, bank_account_number, credit_stock")
      .eq("user_id", activeChat)
      .eq("approved", true)
      .maybeSingle()
      .then(({ data }) => setOtherVendor(data));
  }, [activeChat]);

  const copyAcct = () => {
    if (!otherVendor?.bank_account_number) return;
    navigator.clipboard.writeText(otherVendor.bank_account_number);
    setCopied(true);
    toast.success("Account number copied");
    setTimeout(() => setCopied(false), 2000);
  };

  // Resolve support admin id when ?support=1
  useEffect(() => {
    if (!supportMode || toUserId) return;
    (async () => {
      const { data } = await supabase.rpc("get_support_admin_id" as any);
      if (data) {
        setToUserId(data as string);
        setActiveChat(data as string);
        setActiveName("HustlePro Support Desk");
      }
    })();
  }, [supportMode, toUserId]);

  // Fetch conversation threads
  useEffect(() => {
    if (!user) return;
    const fetchThreads = async () => {
      const { data: msgs } = await supabase
        .from("chat_messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (!msgs) return;
      const threadMap = new Map<string, { last: string; unread: number }>();
      msgs.forEach((m) => {
        const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
        if (!threadMap.has(otherId)) {
          threadMap.set(otherId, { last: m.message, unread: 0 });
        }
        if (m.receiver_id === user.id && !m.read) {
          const t = threadMap.get(otherId)!;
          t.unread++;
        }
      });

      const userIds = Array.from(threadMap.keys());
      if (toUserId && !threadMap.has(toUserId)) userIds.push(toUserId);

      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", userIds);

      const nameMap = new Map<string, string>();
      profiles?.forEach((p) => nameMap.set(p.user_id, p.display_name || "User"));

      const t: ChatThread[] = userIds.map((uid) => ({
        user_id: uid,
        display_name: nameMap.get(uid) || "User",
        last_message: threadMap.get(uid)?.last || "Start a conversation",
        unread: threadMap.get(uid)?.unread || 0,
      }));
      setThreads(t);

      if (toUserId) {
        setActiveName(nameMap.get(toUserId) || "User");
      }
    };
    fetchThreads();
  }, [user, toUserId]);

  // Fetch messages for active chat + Realtime with sound
  useEffect(() => {
    if (!user || !activeChat) return;
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${activeChat}),and(sender_id.eq.${activeChat},receiver_id.eq.${user.id})`)
        .order("created_at", { ascending: true });
      if (data) setMessages(data);

      await supabase
        .from("chat_messages")
        .update({ read: true })
        .eq("receiver_id", user.id)
        .eq("sender_id", activeChat);
    };
    fetchMessages();

    // Real-time listener with sound effect
    const channelName = `chat-room-${activeChat}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          const msg = payload.new as Message;
          if (
            (msg.sender_id === user.id && msg.receiver_id === activeChat) ||
            (msg.sender_id === activeChat && msg.receiver_id === user.id)
          ) {
            setMessages((prev) => [...prev, msg]);
            if (msg.receiver_id === user.id) {
              if (soundEnabled) {
                playNotifySound();
              }
              supabase.from("chat_messages").update({ read: true }).eq("id", msg.id);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, activeChat, soundEnabled]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMsg.trim() || !user || !activeChat || sending) return;
    setSending(true);
    try {
      await supabase.from("chat_messages").insert({
        sender_id: user.id,
        receiver_id: activeChat,
        message: newMsg.trim(),
      });
      setNewMsg("");
    } catch (err: any) {
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !activeChat) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Max image size is 8MB");
      return;
    }

    setUploadingImg(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `chat/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
      if (error) throw error;

      const url = supabase.storage.from("app-uploads").getPublicUrl(path).data.publicUrl;

      await supabase.from("chat_messages").insert({
        sender_id: user.id,
        receiver_id: activeChat,
        message: `[img]${url}`,
      });
      toast.success("Image shared in chat ✓");
    } catch (err: any) {
      toast.error("Failed to upload image");
    } finally {
      setUploadingImg(false);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  };

  if (!user) {
    return (
      <AppLayout>
        <div className="container py-8 max-w-2xl">
          <Card className="rounded-2xl border shadow-sm">
            <CardContent className="py-12 text-center text-muted-foreground space-y-3">
              <MessageCircle className="h-12 w-12 mx-auto text-primary opacity-40" />
              <p className="font-semibold text-foreground">Sign in to start conversations</p>
              <p className="text-xs">Connect directly with verified vendors, buyers, and platform support.</p>
              <Link to="/auth">
                <Button variant="hero" className="mt-2 rounded-xl font-bold">Sign In</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container py-4 max-w-3xl" style={{ height: "calc(100vh - 8rem)" }}>
        {!activeChat ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl font-display font-bold text-foreground">Direct Messages</h1>
                  <p className="text-xs text-muted-foreground">Vendor negotiations, buyer fulfillment, and support chat</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {threads.length === 0 ? (
                <Card className="rounded-2xl border border-dashed">
                  <CardContent className="py-12 text-center text-muted-foreground space-y-2">
                    <p className="font-semibold text-foreground">No active conversations yet</p>
                    <p className="text-xs">Browse vendors or click Contact Support to initiate a thread.</p>
                    <Link to="/vendors">
                      <Button variant="outline" size="sm" className="mt-3 text-xs rounded-xl">
                        Find Credit Vendors
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                threads.map((t) => (
                  <Card
                    key={t.user_id}
                    className="rounded-2xl border border-border/80 hover:border-primary/40 bg-card hover:bg-muted/30 cursor-pointer transition-all shadow-xs"
                    onClick={() => {
                      setActiveChat(t.user_id);
                      setActiveName(t.display_name);
                    }}
                  >
                    <CardContent className="flex items-center justify-between py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 border border-border flex items-center justify-center font-bold text-sm text-foreground shrink-0">
                          {t.display_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-foreground truncate">{t.display_name}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[280px]">
                            {t.last_message.startsWith("[img]") ? "📷 Photo attachment" : t.last_message}
                          </p>
                        </div>
                      </div>
                      {t.unread > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground font-black shadow-xs">
                          {t.unread}
                        </span>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full bg-card rounded-2xl border border-border/80 shadow-md overflow-hidden">
            {/* Active Chat Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/80 backdrop-blur-sm shrink-0">
              <div className="flex items-center gap-2.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveChat(null)}
                  className="h-8 w-8 p-0 rounded-lg hover:bg-muted"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <p className="font-bold text-sm text-foreground flex items-center gap-1.5">
                    <span>{activeName}</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  </p>
                  <p className="text-[10px] text-muted-foreground">Active in-app secure channel</p>
                </div>
              </div>

              {/* Sound Toggle */}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                  title={soundEnabled ? "Mute notification chime" : "Enable notification chime"}
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-primary" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>

            {/* Vendor Payment Box if present */}
            {otherVendor && (otherVendor.bank_account_number || otherVendor.price_per_credit) && (
              <div className="m-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5 shrink-0 text-xs space-y-1.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <Banknote className="h-4 w-4 text-primary" />
                    <span>Vendor Payment Coordinates</span>
                  </div>
                  {otherVendor.price_per_credit != null && (
                    <span className="font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full text-[11px]">
                      {otherVendor.currency === "USD" ? "$" : otherVendor.currency === "GHS" ? "₵" : "₦"}
                      {Number(otherVendor.price_per_credit).toLocaleString()} / Credit
                    </span>
                  )}
                </div>

                {otherVendor.bank_account_number && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-[10px] text-muted-foreground">Bank Name:</span>
                      <p className="font-semibold text-foreground">{otherVendor.bank_name || "—"}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground">Account Name:</span>
                      <p className="font-semibold text-foreground">{otherVendor.bank_account_name || "—"}</p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between bg-background/80 p-2 rounded-lg border border-border">
                      <div>
                        <span className="text-[10px] text-muted-foreground">Account Number:</span>
                        <p className="font-mono font-bold text-sm text-foreground">{otherVendor.bank_account_number}</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={copyAcct} className="h-7 text-xs font-semibold">
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                        {copied ? "Copied" : "Copy"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => {
                const isMe = m.sender_id === user.id;
                const isImage = m.message.startsWith("[img]");
                const imageUrl = isImage ? m.message.slice(5) : "";

                return (
                  <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    {isImage ? (
                      <div
                        onClick={() => setPreviewImage(imageUrl)}
                        className={`group relative max-w-[70%] sm:max-w-[50%] rounded-2xl overflow-hidden border border-border/80 shadow-sm cursor-pointer transition-transform hover:scale-[1.01] ${
                          isMe ? "bg-primary/10 ring-2 ring-primary/30" : "bg-muted/50"
                        }`}
                      >
                        <img
                          src={imageUrl}
                          alt="Attachment"
                          className="w-full h-auto max-h-72 object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                          <Maximize2 className="h-4 w-4" />
                          <span>View Photo</span>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words shadow-xs ${
                          isMe
                            ? "bg-primary text-primary-foreground font-medium rounded-br-xs"
                            : "bg-muted/70 text-foreground rounded-bl-xs border border-border/60"
                        }`}
                      >
                        {m.message}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={scrollRef} />
            </div>

            {/* Input Bar */}
            <div className="p-3 border-t border-border bg-card flex items-center gap-2 shrink-0">
              <input
                ref={imgInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImage}
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => imgInputRef.current?.click()}
                disabled={uploadingImg}
                className="h-10 w-10 rounded-xl shrink-0"
                title="Send photo"
              >
                {uploadingImg ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <ImagePlus className="h-4 w-4 text-muted-foreground" />}
              </Button>

              <Input
                value={newMsg}
                onChange={(e) => setNewMsg(e.target.value)}
                placeholder="Type your message..."
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                className="h-10 rounded-xl text-xs sm:text-sm bg-muted/30"
              />

              <Button
                onClick={handleSend}
                disabled={sending || !newMsg.trim()}
                variant="hero"
                size="icon"
                className="h-10 w-10 rounded-xl shrink-0 font-bold"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* In-App Image Lightbox Modal - NEVER takes the user away to external supabase url */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-card/95 border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>Shared In-App Attachment</span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewImage}
                  download="chat_photo.jpg"
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-semibold"
                >
                  <Download className="h-3.5 w-3.5" /> Save
                </a>
                <button
                  onClick={() => setPreviewImage(null)}
                  className="h-7 w-7 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-foreground font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Image Body */}
            <div className="p-2 flex items-center justify-center bg-black/40 overflow-auto max-h-[80vh]">
              <img
                src={previewImage}
                alt="Enlarged shared"
                className="max-h-[75vh] w-auto max-w-full object-contain rounded-lg shadow-md"
              />
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
