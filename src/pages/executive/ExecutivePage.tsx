import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/layout/AppLayout";
import ExecutiveChat from "@/components/executive/ExecutiveChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Plus, MessageSquare, Trash2, History, Search, Sparkles } from "lucide-react";
import executiveAvatar from "@/assets/executive-ai.png";
import { Icon3D } from "@/components/brand/Icon3D";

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

function formatThreadTime(iso?: string): string {
  if (!iso) return "";
  try {
    const date = new Date(iso);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

export default function ExecutivePage() {
  const { user } = useAuth();
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [messages, setMessages] = useState<any[] | null>(null);
  const [mobileThreadsOpen, setMobileThreadsOpen] = useState(false);
  const [threadSearch, setThreadSearch] = useState("");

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

    if (combined.length === 0 && user && local.length === 0) {
      try {
        const { data, error } = await supabase
          .from("executive_threads")
          .insert({ user_id: user.id, title: "New conversation" })
          .select("id, title, updated_at")
          .single();
        if (!error && data) combined = [data as Thread];
      } catch (err) {
        console.warn("Could not create the first cloud conversation:", err);
      }
    }

    if (combined.length === 0) {
      combined = local;
    }

    if (combined.length === 0) {
      const defaultThread: Thread = {
        id: "th-" + Math.random().toString(36).substring(2, 9),
        title: "New conversation",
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
      title: "New conversation",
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
          setMobileThreadsOpen(false);
          navigate(`/ai/${cloudThread.id}`);
          return;
        }
      } catch (err) {
        console.warn("Supabase createThread warning, using local thread:", err);
      }
    }

    const currentLocal = getLocalThreads();
    const updated = [newThread, ...currentLocal.filter((t) => t.id !== newThread.id)];
    saveLocalThreads(updated);
    setThreads(updated);
    setMobileThreadsOpen(false);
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

    let initialMsgs: any[] = [];
    try {
      const cached = localStorage.getItem(`hp_exec_msgs_${threadId}`);
      if (cached) {
        initialMsgs = JSON.parse(cached);
      }
    } catch {}

    if (user && !threadId.startsWith("th-")) {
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

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => t.title.toLowerCase().includes(q));
  }, [threads, threadSearch]);

  const activeThreadTitle =
    threads.find((thread) => thread.id === threadId)?.title ?? "New conversation";

  const renderThreadList = (onSelectClose?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground">
          Conversations ({threads.length})
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={createThread}
          className="h-9 gap-1.5 px-3 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" /> New
        </Button>
      </div>

      {threads.length > 3 && (
        <div className="border-b border-border px-3 py-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              placeholder="Search chats..."
              className="h-9 pl-8 text-sm md:text-xs"
            />
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 px-2 py-2">
        {filteredThreads.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground">
            No matching conversations.
          </p>
        ) : (
          filteredThreads.map((t) => {
            const active = t.id === threadId;
            return (
              <div
                key={t.id}
                className="group mb-1 flex items-center gap-1 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => {
                    navigate(`/ai/${t.id}`);
                    onSelectClose?.();
                  }}
                  className={`flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    active
                      ? "bg-primary/10 font-semibold text-primary"
                      : "text-foreground hover:bg-muted/70"
                  }`}
                >
                  <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-xs sm:text-xs">{t.title}</span>
                    {t.updated_at && (
                      <span className="block text-[10px] text-muted-foreground">
                        {formatThreadTime(t.updated_at)}
                      </span>
                    )}
                  </div>
                </button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Delete conversation"
                  title="Delete conversation"
                  className="h-10 w-10 shrink-0 text-muted-foreground opacity-80 transition-opacity hover:text-destructive focus-visible:opacity-100 md:h-8 md:w-8 md:opacity-0 md:group-hover:opacity-100"
                  onClick={() => deleteThread(t.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })
        )}
      </ScrollArea>
    </div>
  );

  return (
    <AppLayout>
      <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-7xl overflow-hidden bg-background md:border-x md:border-border">
        {/* Desktop Conversations Sidebar */}
        <aside className="hidden w-68 shrink-0 flex-col border-r border-border bg-muted/20 md:flex">
          {renderThreadList()}
        </aside>

        {/* Main Chat Area */}
        <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-card">
          {/* Mobile Chat Sub-Header (thumb-friendly 44px hitboxes) */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-background/95 px-2.5 py-2 backdrop-blur-md md:hidden">
            <button
              type="button"
              onClick={() => setMobileThreadsOpen(true)}
              aria-label="Open chat history"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl active:translate-y-0.5 transition-transform"
            >
              <Icon3D icon={History} tone="purple" size="md" active />
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <img
                src={executiveAvatar}
                alt="Executive AI"
                className="h-9 w-9 shrink-0 rounded-xl border border-primary/30 object-cover shadow-sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-foreground">
                  Executive AI
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {activeThreadTitle}
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={createThread}
              className="h-10 shrink-0 gap-1 rounded-2xl px-3 text-xs font-semibold shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>New</span>
            </Button>
          </div>

          {/* Desktop Chat Header */}
          <div className="hidden items-center justify-between gap-3 border-b border-border px-5 py-3 md:flex">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={executiveAvatar}
                alt="Executive AI"
                className="h-9 w-9 shrink-0 rounded-lg border border-border object-cover"
              />
              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold text-foreground">Executive AI</h1>
                <p className="truncate text-xs text-muted-foreground">{activeThreadTitle}</p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={createThread}
              className="h-8 gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> New chat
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
            <div className="flex h-full items-center justify-center p-6 text-center">
              <div className="max-w-sm space-y-3">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground">Preparing Executive Partner...</h3>
                <p className="text-xs text-muted-foreground">
                  Initializing conversation workspace and loading your strategy tools.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Mobile Conversation History Sheet */}
      <Sheet open={mobileThreadsOpen} onOpenChange={setMobileThreadsOpen}>
        <SheetContent side="left" className="w-[86vw] max-w-xs p-0 bg-background">
          <SheetHeader className="sr-only">
            <SheetTitle>Executive AI Conversations</SheetTitle>
          </SheetHeader>
          {renderThreadList(() => setMobileThreadsOpen(false))}
        </SheetContent>
      </Sheet>
    </AppLayout>
  );
}
