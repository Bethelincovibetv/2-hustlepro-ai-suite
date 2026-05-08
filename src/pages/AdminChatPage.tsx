import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MessageCircle, Send } from "lucide-react";

interface Thread { user_id: string; display_name: string; last: string; unread: number; }
interface Msg { id: string; sender_id: string; receiver_id: string; message: string; created_at: string; read: boolean; }

export default function AdminChatPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [activeName, setActiveName] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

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
    const ch = supabase.channel(`admin-chat-${active}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (p) => {
        const m = p.new as Msg;
        if ((m.sender_id === user.id && m.receiver_id === active) || (m.sender_id === active && m.receiver_id === user.id)) {
          setMessages(prev => [...prev, m]);
          if (m.receiver_id === user.id) supabase.from("chat_messages").update({ read: true }).eq("id", m.id);
        }
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, active]);

  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!text.trim() || !user || !active) return;
    await supabase.from("chat_messages").insert({ sender_id: user.id, receiver_id: active, message: text.trim(), is_admin_message: true });
    setText("");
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
          <Card key={t.user_id} className="cursor-pointer hover:border-primary/40 transition" onClick={() => { setActive(t.user_id); setActiveName(t.display_name); }}>
            <CardContent className="flex items-center justify-between py-3">
              <div>
                <p className="font-semibold text-sm">{t.display_name}</p>
                <p className="text-xs text-muted-foreground truncate max-w-[260px]">{t.last}</p>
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
    <div className="flex flex-col" style={{ height: "calc(100vh - 9rem)" }}>
      <div className="flex items-center gap-2 pb-3 border-b border-border mb-3">
        <Button variant="ghost" size="sm" onClick={() => { setActive(null); setMessages([]); }}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <p className="font-semibold">{activeName}</p>
      </div>
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.sender_id === user?.id ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.sender_id === user?.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{m.message}</div>
          </div>
        ))}
        <div ref={scrollRef} />
      </div>
      <div className="flex gap-2 mt-3">
        <Input value={text} onChange={e => setText(e.target.value)} placeholder="Type a reply…" onKeyDown={e => e.key === "Enter" && send()} />
        <Button onClick={send} disabled={!text.trim()} size="icon"><Send className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}