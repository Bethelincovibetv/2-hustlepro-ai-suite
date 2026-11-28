import { useEffect, useRef, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Sparkles, Send } from "lucide-react";
import { toast } from "sonner";
import { Helmet } from "react-helmet-async";

type Msg = { role: "assistant" | "user"; content: string };

export default function OnboardingPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hey! I'm your AI coach. I'll ask a few quick questions so I can build a money-making plan tailored to you. Ready? First — what's your #1 goal right now: get clients, sell a product, promote a business, or test an idea?" },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [done, setDone] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // Skip if already completed
  useEffect(() => {
    if (!user) return;
    if (!isSupabaseConfigured()) {
      if (localStorage.getItem(`hp_onboarding_done_${user.id}`) === "true") {
        navigate("/", { replace: true });
      }
      return;
    }
    supabase.from("profiles").select("onboarding_completed").eq("user_id", user.id).single().then(({ data }) => {
      if (data?.onboarding_completed) navigate("/", { replace: true });
    });
  }, [user, navigate]);

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const send = async () => {
    if (!input.trim() || sending) return;
    const userMsg: Msg = { role: "user", content: input.trim() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/ai/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) throw new Error(data?.error || "Onboarding request failed");
      const reply: string = data.content || "Got it.";
      setMessages((m) => [...m, { role: "assistant", content: reply.replace(/ONBOARDING_COMPLETE/gi, "").trim() || "Got it." }]);
      if (/ONBOARDING_COMPLETE/i.test(reply)) {
        await finalize(next);
      }
    } catch (e: any) {
      toast.error(e.message || "Something went wrong");
    } finally {
      setSending(false);
    }
  };

  const finalize = async (history: Msg[]) => {
    setFinalizing(true);
    try {
      const response = await fetch("/api/ai/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, finalize: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) throw new Error(data?.error || "Could not finalize onboarding");
      const raw = data?.content ?? "{}";
      const json = JSON.parse((raw.match(/\{[\s\S]*\}/) || ["{}"])[0]);
      const today = new Date().toISOString().slice(0, 10);

      if (!isSupabaseConfigured()) {
        localStorage.setItem(`hp_onboarding_done_${user.id}`, "true");
        if (json.goal_type) {
          localStorage.setItem(
            `hp_exec_goal_${user.id}`,
            JSON.stringify({
              id: `local-goal-${Date.now()}`,
              goal_type: json.goal_type,
              business_type: json.business_type || null,
              preferred_platform: json.preferred_platform || null,
              budget: parseInt(json.budget) || 0,
            })
          );
        }
        if (Array.isArray(json.first_actions)) {
          localStorage.setItem(
            `hp_exec_tasks_${user.id}`,
            JSON.stringify({
              date: today,
              items: json.first_actions.slice(0, 5).map((t: string, idx: number) => ({
                id: `local-onb-task-${Date.now()}-${idx}`,
                title: t,
                description: null,
                cta_label: "Open Tools",
                cta_link: "/tools",
                source: "onboarding",
                status: "pending",
                snooze_until: null,
              })),
            })
          );
        }
      } else {
        await supabase.from("profiles").update({
          onboarding_completed: true,
          onboarding_data: json,
        } as any).eq("user_id", user.id);

        if (json.goal_type) {
          await supabase.from("user_goals").insert({
            user_id: user.id,
            goal_type: json.goal_type,
            business_type: json.business_type || null,
            preferred_platform: json.preferred_platform || null,
            budget: parseInt(json.budget) || 0,
            is_active: true,
          } as any);
        }

        if (Array.isArray(json.first_actions)) {
          await supabase.from("daily_tasks").insert(
            json.first_actions.slice(0, 5).map((t: string) => ({
              user_id: user.id, title: t, task_date: today, source: "onboarding", status: "pending",
            })) as any
          );
        }
      }

      setDone(true);
      toast.success("Plan ready! Let's start earning.");
      setTimeout(() => navigate("/", { replace: true }), 1200);
    } catch (e: any) {
      toast.error(e?.message || "Could not save plan, retrying may help");
      setFinalizing(false);
    }
  };

  const skip = async () => {
    if (!isSupabaseConfigured()) {
      localStorage.setItem(`hp_onboarding_done_${user.id}`, "true");
    } else {
      await supabase.from("profiles").update({ onboarding_completed: true } as any).eq("user_id", user.id);
    }
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-3 sm:p-6">
      <Helmet>
        <title>AI Onboarding · HustlePro AI</title>
        <meta name="description" content="Personalized AI coaching to set up your money-making plan in minutes." />
      </Helmet>
      <Card className="w-full max-w-xl flex flex-col h-[85vh] overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-border flex items-center gap-3 bg-gradient-to-r from-primary/10 to-accent/10">
          <div className="h-10 w-10 rounded-full bg-primary/15 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="font-display font-bold text-sm">AI Coach Onboarding</p>
            <p className="text-[11px] text-muted-foreground">Let me learn about you to build your plan</p>
          </div>
          <button onClick={skip} className="text-xs text-muted-foreground hover:underline">Skip</button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-muted/30">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                m.role === "user"
                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                  : "bg-card border border-border rounded-tl-sm"
              }`}>{m.content}</div>
            </div>
          ))}
          {(sending || finalizing) && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground px-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> {finalizing ? "Building your plan…" : "Thinking…"}
            </div>
          )}
          {done && <p className="text-center text-sm font-semibold text-primary">Plan ready ✨ Redirecting…</p>}
          <div ref={endRef} />
        </div>

        <div className="border-t border-border p-3 flex gap-2 bg-card">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
            placeholder="Type your answer…"
            disabled={sending || finalizing || done}
            className="flex-1"
          />
          <Button onClick={send} disabled={sending || finalizing || done || !input.trim()} variant="hero">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
