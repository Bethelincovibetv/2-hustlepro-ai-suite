import { useState, useEffect, useRef } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { MessageCircle, Send, ArrowLeft, Banknote, Copy, Check, ImagePlus, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams, Link } from "react-router-dom";
import { toast } from "sonner";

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

  // Load vendor details of the other party (bank + price) so buyers see them without vendor resending
  useEffect(() => {
    setOtherVendor(null);
    if (!activeChat) return;
    supabase.from("credit_vendors").select("vendor_name, price_per_credit, currency, bank_name, bank_account_name, bank_account_number, credit_stock")
      .eq("user_id", activeChat).eq("approved", true).maybeSingle()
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
        setActiveName("Support");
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
      msgs.forEach(m => {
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
      profiles?.forEach(p => nameMap.set(p.user_id, p.display_name || "User"));

      const t: ChatThread[] = userIds.map(uid => ({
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

  // Fetch messages for active chat
  useEffect(() => {
    if (!user || !activeChat) return;
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${activeChat}),and(sender_id.eq.${activeChat},receiver_id.eq.${user.id})`)
        .order("created_at", { ascending: true });
      if (data) setMessages(data);

      // Mark as read
      await supabase.from("chat_messages").update({ read: true })
        .eq("receiver_id", user.id).eq("sender_id", activeChat);
    };
    fetchMessages();

    // Real-time
    const channel = supabase.channel(`chat-${activeChat}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => {
        const msg = payload.new as Message;
        if ((msg.sender_id === user.id && msg.receiver_id === activeChat) ||
            (msg.sender_id === activeChat && msg.receiver_id === user.id)) {
          setMessages(prev => [...prev, msg]);
          if (msg.receiver_id === user.id) {
            supabase.from("chat_messages").update({ read: true }).eq("id", msg.id);
          }
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, activeChat]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMsg.trim() || !user || !activeChat || sending) return;
    setSending(true);
    await supabase.from("chat_messages").insert({
      sender_id: user.id,
      receiver_id: activeChat,
      message: newMsg.trim(),
    });
    setNewMsg("");
    setSending(false);
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !activeChat) return;
    if (!file.type.startsWith("image/")) { toast.error("Images only"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Max 5MB"); return; }
    setUploadingImg(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `chat/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("app-uploads").upload(path, file);
      if (error) { toast.error("Upload failed"); return; }
      const url = supabase.storage.from("app-uploads").getPublicUrl(path).data.publicUrl;
      // Send as [img]<url> — the image file lives in Storage, only the URL passes through chat.
      await supabase.from("chat_messages").insert({
        sender_id: user.id,
        receiver_id: activeChat,
        message: `[img]${url}`,
      });
    } finally {
      setUploadingImg(false);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  };

  if (!user) {
    return (
      <AppLayout>
        <div className="container py-8 max-w-2xl">
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p>Sign in to chat with vendors</p>
            <Link to="/auth"><Button variant="hero" className="mt-4">Sign In</Button></Link>
          </CardContent></Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container py-4 max-w-2xl" style={{ height: "calc(100vh - 8rem)" }}>
        {!activeChat ? (
          <>
            <div className="flex items-center gap-3 mb-4">
              <MessageCircle className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-display font-bold">Messages</h1>
            </div>
            <div className="space-y-2">
              {threads.length === 0 ? (
                <Card><CardContent className="py-8 text-center text-muted-foreground">
                  <p>No conversations yet</p>
                  <p className="text-xs mt-1">Visit vendors to start a chat</p>
                </CardContent></Card>
              ) : threads.map(t => (
                <Card key={t.user_id} className="card-hover cursor-pointer" onClick={() => { setActiveChat(t.user_id); setActiveName(t.display_name); }}>
                  <CardContent className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-semibold text-sm">{t.display_name}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-[200px]">{t.last_message}</p>
                    </div>
                    {t.unread > 0 && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground font-bold">{t.unread}</span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col h-full">
            <div className="flex items-center gap-3 mb-3 pb-3 border-b border-border">
              <Button variant="ghost" size="sm" onClick={() => setActiveChat(null)}><ArrowLeft className="h-4 w-4" /></Button>
              <p className="font-semibold">{activeName}</p>
            </div>
            {otherVendor && (otherVendor.bank_account_number || otherVendor.price_per_credit) && (
              <div className="mb-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <Banknote className="h-4 w-4 text-primary" />
                  <p className="text-xs font-semibold">Vendor payment details</p>
                </div>
                {otherVendor.price_per_credit != null && (
                  <p className="text-xs text-muted-foreground mb-1">
                    Rate: <span className="font-semibold text-foreground">
                      {otherVendor.currency === "USD" ? "$" : otherVendor.currency === "GHS" ? "₵" : "₦"}{Number(otherVendor.price_per_credit).toLocaleString()}
                    </span> per credit · {otherVendor.credit_stock ?? 0} in stock
                  </p>
                )}
                {otherVendor.bank_account_number ? (
                  <div className="space-y-0.5 text-xs">
                    <p><span className="text-muted-foreground">Bank:</span> <span className="font-semibold">{otherVendor.bank_name || "—"}</span></p>
                    <p><span className="text-muted-foreground">Name:</span> <span className="font-semibold">{otherVendor.bank_account_name || "—"}</span></p>
                    <div className="flex items-center gap-2">
                      <p><span className="text-muted-foreground">Acct:</span> <span className="font-mono font-semibold">{otherVendor.bank_account_number}</span></p>
                      <Button size="sm" variant="ghost" onClick={copyAcct} className="h-6 px-2 text-[10px]">
                        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">Vendor hasn't added bank details yet.</p>
                )}
              </div>
            )}
            <div className="flex-1 overflow-y-auto space-y-2 mb-3">
              {messages.map(m => (
                <div key={m.id} className={`flex ${m.sender_id === user.id ? "justify-end" : "justify-start"}`}>
                  {m.message.startsWith("[img]") ? (
                    <a href={m.message.slice(5)} target="_blank" rel="noreferrer" className="max-w-[75%] block">
                      <img src={m.message.slice(5)} alt="shared" className="rounded-lg border border-border max-h-64 object-cover" />
                    </a>
                  ) : (
                    <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap break-words ${
                      m.sender_id === user.id ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>
                      {m.message}
                    </div>
                  )}
                </div>
              ))}
              <div ref={scrollRef} />
            </div>
            <div className="flex gap-2">
              <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
              <Button variant="outline" size="icon" onClick={() => imgInputRef.current?.click()} disabled={uploadingImg} title="Send image">
                {uploadingImg ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              </Button>
              <Input
                value={newMsg}
                onChange={e => setNewMsg(e.target.value)}
                placeholder="Type a message..."
                onKeyDown={e => e.key === "Enter" && handleSend()}
              />
              <Button onClick={handleSend} disabled={sending || !newMsg.trim()} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
