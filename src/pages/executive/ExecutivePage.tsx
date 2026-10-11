import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/layout/AppLayout";
import ExecutiveChat from "@/components/executive/ExecutiveChat";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, MessageSquare, Trash2, Bot, Sparkles } from "lucide-react";
import { toast } from "sonner";

export type Thread = { id: string; title: string; updated_at: string };

const LOCAL_THREADS_KEY = "hp_executive_local_threads";

function getLocalThreads(): Thread[] {
  try {
    const raw = localStorage.getItem(LOCAL_THREADS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalThreads(threads: Thread[]) {
  try {
    localStorage.setItem(LOCAL_THREADS_KEY, JSON.stringify(threads));
  } catch (err) {
    console.warn("Could not save local threads:", err);
  }
}

export default function ExecutivePage() {
  const { user } = useAuth();
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [messages, setMessages] = useState<any[] | null>(null);

  // Load threads from Supabase or localStorage
  const loadThreads = useCallback(async (): Promise<Thread[]> => {
    let combined: Thread[] = [];
    const local = getLocalThreads();

    if (user) {
      try {
        const { data, error } = await supabase
          .from("executive_threads")
          .select("id, title, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false });

        if (!error && data && data.length > 0) {
          combined = data as Thread[];
        }
      } catch (err) {
        console.warn("Supabase executive_threads load warning, using local threads:", err);
      }
    }

    if (combined.length === 0) {
      combined = local;
    }

    if (combined.length === 0) {
      // Create a default initial thread so user is never stuck
      const defaultThread: Thread = {
        id: "th-" + Math.random().toString(36).substring(2, 9),
        title: "Executive Strategy & Plans",
        updated_at: new Date().toISOString(),
      };
      combined = [defaultThread];
      saveLocalThreads(combined);
    }

    setThreads(combined);
    return combined;
  }, [user]);

  // Create a new thread with graceful cloud & local fallback
  const createThread = useCallback(async () => {
    const fallbackId = "th-" + Math.random().toString(36).substring(2, 9);
    const newThread: Thread = {
      id: fallbackId,
      title: "New Executive Conversation",
      updated_at: new Date().toISOString(),
    };

    if (user) {
      try {
        const { data, error } = await supabase
          .from("executive_threads")
          .insert({ user_id: user.id, title: "New conversation" })
          .select("id, title, updated_at")
          .single();

        if (!error && data) {
          const cloudThread = data as Thread;
          setThreads((prev) => [cloudThread, ...prev]);
          navigate(`/ai/${cloudThread.id}`);
          return;
        }
      } catch (err) {
        console.warn("Supabase createThread warning, using local thread:", err);
      }
    }

    // Local fallback
    const currentLocal = getLocalThreads();
    const updated = [newThread, ...currentLocal.filter((t) => t.id !== newThread.id)];
    saveLocalThreads(updated);
    setThreads(updated);
    navigate(`/ai/${newThread.id}`);
  }, [user, navigate]);

  // Bootstrap initial navigation
  useEffect(() => {
    let isMounted = true;
    (async () => {
      const list = await loadThreads();
      if (!isMounted) return;
      if (!threadId) {
        if (list.length > 0) {
          navigate(`/ai/${list[0].id}`, { replace: true });
        } else {
          await createThread();
        }
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [threadId, loadThreads, createThread, navigate]);

  // Load messages for current thread
  useEffect(() => {
    if (!threadId) return;

    let isMounted = true;

    // First load from local storage
    let initialMsgs: any[] = [];
    try {
      const cached = localStorage.getItem(`hp_exec_msgs_${threadId}`);
      if (cached) {
        initialMsgs = JSON.parse(cached);
      }
    } catch {}

    if (user && !threadId.startsWith("th-")) {
      // Try to load from Supabase for cloud threads
      (async () => {
        try {
          const { data, error } = await supabase
            .from("executive_messages")
            .select("id, role, parts, content, created_at")
            .eq("thread_id", threadId)
            .order("created_at", { ascending: true });

          if (!error && data && data.length > 0) {
            const restored = data.map((row: any) => ({
              id: row.id,
              role: row.role,
              content: row.content || row.parts?.[0]?.text || "",
              createdAt: row.created_at || new Date().toISOString(),
            }));
            if (isMounted) {
              setMessages(restored);
              try {
                localStorage.setItem(`hp_exec_msgs_${threadId}`, JSON.stringify(restored));
              } catch {}
              return;
            }
          }
        } catch (err) {
          console.warn("Supabase executive_messages fetch fallback:", err);
        }

        if (isMounted) {
          setMessages(initialMsgs);
        }
      })();
    } else {
      setMessages(initialMsgs);
    }

    return () => {
      isMounted = false;
    };
  }, [user, threadId]);

  const deleteThread = async (id: string) => {
    if (user && !id.startsWith("th-")) {
      try {
        await supabase.from("executive_threads").delete().eq("id", id);
      } catch {}
    }

    const currentLocal = getLocalThreads();
    const updatedLocal = currentLocal.filter((t) => t.id !== id);
    saveLocalThreads(updatedLocal);

    try {
      localStorage.removeItem(`hp_exec_msgs_${id}`);
    } catch {}

    const rest = threads.filter((t) => t.id !== id);
    setThreads(rest);

    if (id === threadId) {
      if (rest.length > 0) {
        navigate(`/ai/${rest[0].id}`, { replace: true });
      } else {
        await createThread();
      }
    }
  };

  const renameFromFirstMessage = async (text: string) => {
    if (!threadId) return;
    const title = text.slice(0, 48);

    if (user && !threadId.startsWith("th-")) {
      try {
        await supabase.from("executive_threads").update({ title }).eq("id", threadId);
      } catch {}
    }

    const currentLocal = getLocalThreads();
    const updatedLocal = currentLocal.map((t) => (t.id === threadId ? { ...t, title } : t));
    saveLocalThreads(updatedLocal);

    setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, title } : t)));
  };

  return (
    <AppLayout>
      <div className="flex h-[calc(100dvh-8rem)] gap-4 md:h-[calc(100dvh-6rem)]">
        {/* Sidebar for Conversations */}
        <aside className="hidden w-64 shrink-0 flex-col rounded-2xl border bg-card md:flex">
          <div className="p-3">
            <Button className="w-full gap-2 shadow-sm font-semibold" onClick={createThread}>
              <Plus className="h-4 w-4" /> New Conversation
            </Button>
          </div>
          <ScrollArea className="flex-1 px-2 pb-3">
            {threads.map((t) => (
              <div
                key={t.id}
                className={`group mb-1 flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm transition-all ${
                  t.id === threadId ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-foreground"
                }`}
              >
                <button
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  onClick={() => navigate(`/ai/${t.id}`)}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  <span className="truncate">{t.title}</span>
                </button>
                <button
                  aria-label="Delete conversation"
                  className="opacity-0 transition group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded"
                  onClick={() => deleteThread(t.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                </button>
              </div>
            ))}
          </ScrollArea>
        </aside>

        {/* Main Conversation Area */}
        <section className="min-w-0 flex-1 overflow-hidden rounded-2xl border bg-card flex flex-col">
          <div className="flex items-center justify-between border-b px-4 py-3 md:hidden">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold">AI Executive Partner</p>
            </div>
            <Button size="sm" variant="outline" onClick={createThread} className="gap-1 text-xs">
              <Plus className="h-3.5 w-3.5" /> New
            </Button>
          </div>

          {threadId ? (
            <ExecutiveChat
              key={threadId}
              threadId={threadId}
              initialMessages={messages || []}
              onFirstMessage={renameFromFirstMessage}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-8 text-center">
              <div className="space-y-3 max-w-sm">
                <div className="h-10 w-10 mx-auto rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Bot className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground">Preparing Executive Partner...</h3>
                <p className="text-xs text-muted-foreground">Initializing conversation channels and connecting autonomous tools.</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
