import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/layout/AppLayout";
import ExecutiveChat from "@/components/executive/ExecutiveChat";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, MessageSquare, Trash2 } from "lucide-react";
import type { UIMessage } from "ai";
import { toast } from "sonner";

type Thread = { id: string; title: string; updated_at: string };

export default function ExecutivePage() {
  const { user, loading } = useAuth();
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [messages, setMessages] = useState<UIMessage[] | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate("/auth", { replace: true });
  }, [loading, user, navigate]);

  const loadThreads = async () => {
    if (!user) return [] as Thread[];
    const { data } = await supabase
      .from("executive_threads")
      .select("id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    const list = (data || []) as Thread[];
    setThreads(list);
    return list;
  };

  const createThread = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("executive_threads")
      .insert({ user_id: user.id, title: "New conversation" })
      .select("id, title, updated_at")
      .single();
    if (error || !data) { toast.error("Could not start a new conversation"); return; }
    setThreads((p) => [data as Thread, ...p]);
    navigate(`/ai/${data.id}`);
  };

  // Bootstrap: land on a real thread route.
  useEffect(() => {
    if (!user || threadId) return;
    (async () => {
      const list = await loadThreads();
      if (list.length) navigate(`/ai/${list[0].id}`, { replace: true });
      else await createThread();
    })();
  }, [user, threadId]);

  useEffect(() => { if (user) loadThreads(); }, [user]);

  // Load persisted messages for the route thread.
  useEffect(() => {
    if (!user || !threadId) return;
    setMessages(null);
    (async () => {
      const { data } = await supabase
        .from("executive_messages")
        .select("id, role, parts, content, created_at")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      const restored: UIMessage[] = (data || []).map((row: any) => ({
        id: row.id,
        role: row.role,
        parts: Array.isArray(row.parts) && row.parts.length
          ? row.parts
          : [{ type: "text", text: row.content || "" }],
      }));
      setMessages(restored);
    })();
  }, [user, threadId]);

  const deleteThread = async (id: string) => {
    await supabase.from("executive_threads").delete().eq("id", id);
    const rest = threads.filter((t) => t.id !== id);
    setThreads(rest);
    if (id === threadId) {
      if (rest.length) navigate(`/ai/${rest[0].id}`, { replace: true });
      else await createThread();
    }
  };

  const renameFromFirstMessage = async (text: string) => {
    if (!threadId) return;
    const title = text.slice(0, 48);
    await supabase.from("executive_threads").update({ title }).eq("id", threadId);
    setThreads((p) => p.map((t) => (t.id === threadId ? { ...t, title } : t)));
  };

  return (
    <AppLayout>
      <div className="flex h-[calc(100dvh-8rem)] gap-4 md:h-[calc(100dvh-6rem)]">
        <aside className="hidden w-64 shrink-0 flex-col rounded-2xl border bg-card md:flex">
          <div className="p-3">
            <Button className="w-full" onClick={createThread}>
              <Plus className="mr-2 h-4 w-4" /> New conversation
            </Button>
          </div>
          <ScrollArea className="flex-1 px-2 pb-3">
            {threads.map((t) => (
              <div
                key={t.id}
                className={`group mb-1 flex items-center gap-1 rounded-lg px-2 py-2 text-sm ${
                  t.id === threadId ? "bg-primary/10 text-primary" : "hover:bg-muted"
                }`}
              >
                <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => navigate(`/ai/${t.id}`)}>
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.title}</span>
                </button>
                <button
                  aria-label="Delete conversation"
                  className="opacity-0 transition group-hover:opacity-100"
                  onClick={() => deleteThread(t.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                </button>
              </div>
            ))}
          </ScrollArea>
        </aside>

        <section className="min-w-0 flex-1 overflow-hidden rounded-2xl border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3 md:hidden">
            <p className="text-sm font-semibold">AI Executive</p>
            <Button size="sm" variant="outline" onClick={createThread}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> New
            </Button>
          </div>
          {threadId && messages ? (
            <ExecutiveChat
              key={threadId}
              threadId={threadId}
              initialMessages={messages}
              onFirstMessage={renameFromFirstMessage}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
