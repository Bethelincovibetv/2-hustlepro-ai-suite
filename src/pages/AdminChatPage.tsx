import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MessageCircle, Send, ImagePlus, Loader2, Maximize2, Download, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { playNotifySound } from "@/lib/sounds";

interface Thread { user_id: string; display_name: string; last: string; unread: number; }
interface Msg { id: string; sender_id: string; receiver_id: string; message: string; created_at: string; read: boolean; }

export default function AdminChatPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [activeName, setActiveName] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const loadThreads = async () => {
    if (!user) return;
    const { data: msgs } = await supabase.from("chat_messages").select("*")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: false });
    if (!msgs) return;
    const map = new Map<string, { last: string; unread: number }>();
    msgs.forEach((m: any) => {
      const other = m.sender_id === user.id ? m.receiver_id : m.sender_id;
      if (!map.has(other)) map.set(other, { last: m.message, unread: 0 });
      if (m.receiver_id === user.id && !m.read) map.get(other)!.unread++;
    });
    const ids = Array.from(map.keys());
    const { data: profs } = await supabase.from("profiles").select("user_id, display_name").in("user_id", ids);
    const nameMap = new Map((profs || []).map((p: any) => [p.user_id, p.display_name || "User"]));
    setThreads(ids.map(id => ({ user_id: id, display_name: nameMap.get(id) || "User", last: map.get(id)!.last, unread: map.get(id)!.unread })));
  };

  useEffect(() => { loadThreads(); }, [user]);

  useEffect(() => {
    if (!user || !active) return;
    (async () => {
      const { data } = await supabase.from("chat_messages").select("*")
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${active}),and(sender_id.eq.${active},receiver_id.eq.${user.id})`)
        .order("created_at", { ascending: true });
      if (data) setMessages(data as any);
      await supabase.from("chat_messages").update({ read: true }).eq("receiver_id", user.id).eq("sender_id", active);
      loadThreads();
    })();

    const chName = `admin-chat-${active}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const ch = supabase.channel(chName)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (p) => {
        const m = p.new as Msg;
        if ((m.sender_id === user.id && m.receiver_id === active) || (m.sender_id === active && m.receiver_id === user.id)) {
          setMessages(prev => [...prev, m]);
          if (m.receiver_id === user.id) {
            if (soundEnabled) playNotifySound();
            supabase.from("chat_messages").update({ read: true }).eq("id", m.id);
          }
        }
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, active, soundEnabled]);

  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!text.trim() || !user || !active) return;
    await supabase.from("chat_messages").insert({ sender_id: user.id, receiver_id: active, message: text.trim(), is_admin_message: true });
    setText("");
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !active) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image"); return; }

    setUploadingImg(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `chat/admin/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
      if (error) throw error;
      const url = supabase.storage.from("app-uploads").getPublicUrl(path).data.publicUrl;

      await supabase.from("chat_messages").insert({
        sender_id: user.id,
        receiver_id: active,
        message: `[img]${url}`,
        is_admin_message: true,
      });
      toast.success("Image sent ✓");
    } catch (e: any) {
      toast.error(e?.message || "Image upload failed");
    } finally {
      setUploadingImg(false);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  };

  if (!active) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 mb-2">
          <MessageCircle className="h-5 w-5 text-primary" />
          <h2 className="font-display font-bold text-lg">Support Conversations</h2>
        </div>
        {threads.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No messages yet. Users can reach you via the “Contact Support” menu.</p>
          </CardContent></Card>
        ) : threads.map(t => (
          <Card key={t.user_id} className="cursor-pointer hover:border-primary/40 transition rounded-xl" onClick={() => { setActive(t.user_id); setActiveName(t.display_name); }}>
            <CardContent className="flex items-center justify-between py-3">
              <div>
                <p className="font-semibold text-sm">{t.display_name}</p>
                <p className="text-xs text-muted-foreground truncate max-w-[260px]">
                  {t.last.startsWith("[img]") ? "📷 Image attachment" : t.last}
                </p>
              </div>
              {t.unread > 0 && (
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-[11px] font-bold text-primary-foreground">{t.unread}</span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-card rounded-2xl border border-border overflow-hidden" style={{ height: "calc(100vh - 9rem)" }}>
      <div className="flex items-center justify-between p-3 border-b border-border bg-muted/20">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => { setActive(null); setMessages([]); }}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <p className="font-semibold text-sm">{activeName}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="h-8 px-2 text-xs"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4 text-primary" /> : <VolumeX className="h-4 w-4 text-muted-foreground" />}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 p-3">
        {messages.map(m => {
          const isMe = m.sender_id === user?.id;
          const isImage = m.message.startsWith("[img]");
          const imgUrl = isImage ? m.message.slice(5) : "";

          return (
            <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              {isImage ? (
                <div
                  onClick={() => setPreviewImage(imgUrl)}
                  className="max-w-[70%] sm:max-w-[45%] rounded-xl overflow-hidden border border-border shadow-xs cursor-pointer hover:opacity-95 transition"
                >
                  <img src={imgUrl} alt="" className="w-full max-h-60 object-cover" />
                </div>
              ) : (
                <div className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed ${isMe ? "bg-primary text-primary-foreground font-medium" : "bg-muted text-foreground"}`}>
                  {m.message}
                </div>
              )}
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      <div className="p-2.5 border-t border-border bg-card flex gap-2">
        <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
        <Button variant="outline" size="icon" onClick={() => imgInputRef.current?.click()} disabled={uploadingImg} className="h-9 w-9 rounded-xl">
          {uploadingImg ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        </Button>
        <Input value={text} onChange={e => setText(e.target.value)} placeholder="Type a reply…" onKeyDown={e => e.key === "Enter" && send()} className="h-9 rounded-xl text-xs sm:text-sm" />
        <Button onClick={send} disabled={!text.trim()} size="icon" className="h-9 w-9 rounded-xl"><Send className="h-4 w-4" /></Button>
      </div>

      {previewImage && (
        <div onClick={() => setPreviewImage(null)} className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div onClick={e => e.stopPropagation()} className="relative max-w-3xl max-h-[85vh] bg-card rounded-2xl p-2">
            <img src={previewImage} alt="" className="max-h-[75vh] w-auto object-contain rounded-xl" />
            <button onClick={() => setPreviewImage(null)} className="absolute top-4 right-4 h-7 w-7 rounded-full bg-black/80 text-white flex items-center justify-center">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}
