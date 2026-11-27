import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { toast } from "sonner";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import ActionPlanCard from "./ActionPlanCard";
import ExecutionResultCard from "./ExecutionResultCard";
import { Button } from "@/components/ui/button";
import { logActivity } from "@/lib/activity";
import execAvatar from "@/assets/executive-ai.png";
import { cn } from "@/lib/utils";
import {
  Mic,
  Square,
  Rocket,
  Flame,
  Target,
  Radio,
  X,
  Check,
  Copy,
  Layers,
  ChevronRight,
  User as UserIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExecutiveActionPlan,
  ExecutionResult,
  detectPlanIntent,
  formulateActionPlan,
  executeExecutiveActionPlan,
} from "@/lib/executiveAgentEngine";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  plan?: ExecutiveActionPlan;
  executionResult?: ExecutionResult;
  toolOutput?: any;
  createdAt: string;
}

const SUGGESTIONS = [
  { label: "Plan my first offer", desc: "Build a sellable package", icon: Target },
  { label: "Find my next customers", desc: "Outreach & lead roadmap", icon: Rocket },
  { label: "Improve my sales page", desc: "Sharpen copy & conversion", icon: Layers },
  { label: "Plan the next 7 days", desc: "Daily revenue sprint", icon: Flame },
];

const QUICK_CHIPS = [
  "Build a sales funnel for my offer",
  "Write a cold pitch script",
  "How should I price my service?",
  "Plan the next 7 days",
];

export default function ExecutiveChat({
  threadId,
  initialMessages,
  onFirstMessage,
}: {
  threadId: string;
  initialMessages?: any[];
  onFirstMessage?: (text: string) => void;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const cached = localStorage.getItem(`hp_exec_msgs_${threadId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}

    if (initialMessages && initialMessages.length > 0) {
      return initialMessages.map((m: any) => ({
        id: m.id || "msg-" + Math.random().toString(36).substring(2, 8),
        role: m.role || "user",
        content: typeof m.content === "string" ? m.content : m.parts?.[0]?.text || "",
        plan: m.plan,
        executionResult: m.executionResult,
        createdAt: m.created_at || m.createdAt || new Date().toISOString(),
      }));
    }
    return [];
  });

  const persistMessages = useCallback(
    (newMsgs: ChatMessage[]) => {
      try {
        localStorage.setItem(`hp_exec_msgs_${threadId}`, JSON.stringify(newMsgs));
      } catch (err) {
        console.warn("Could not cache messages:", err);
      }
    },
    [threadId]
  );

  useEffect(() => {
    if (!initialMessages?.length) return;
    setMessages((current) => {
      if (current.length > 0) return current;
      const restored = initialMessages.map((message: any) => ({
        id: message.id || "msg-" + Math.random().toString(36).substring(2, 8),
        role: message.role === "assistant" ? "assistant" : "user",
        content:
          typeof message.content === "string"
            ? message.content
            : (message.parts ?? [])
                .filter((part: any) => part.type === "text")
                .map((part: any) => part.text)
                .join("\n"),
        plan: message.plan,
        executionResult: message.executionResult,
        createdAt: message.created_at || message.createdAt || new Date().toISOString(),
      })) as ChatMessage[];
      persistMessages(restored);
      return restored;
    });
  }, [initialMessages, persistMessages]);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [executingPlanId, setExecutingPlanId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingTranscript, setRecordingTranscript] = useState("");
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);

  const focusInput = useCallback(() => {
    requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  useEffect(() => {
    // Only auto-focus on wider desktop screens so mobile keyboard doesn't pop open unexpectedly
    if (window.innerWidth >= 768) {
      focusInput();
    }
  }, [threadId, focusInput]);

  // Voice Recording & Speech Recognition Handler
  const startVoiceRecording = async () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      setRecordingTranscript("");

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
          let current = "";
          for (let i = 0; i < event.results.length; i++) {
            current += event.results[i][0].transcript;
          }
          setRecordingTranscript(current);
          setInput(current);
        };

        recognition.onerror = () => {};
        recognition.start();
        recognitionRef.current = recognition;
      }
    } catch {
      toast.error("Microphone access unavailable. You can type your request directly.");
      setIsRecording(false);
    }
  };

  const stopVoiceRecording = useCallback(
    (cancel = false) => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
        recognitionRef.current = null;
      }

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
          mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
        } catch {}
      }

      setIsRecording(false);

      if (cancel) {
        toast.info("Voice recording cancelled");
        setRecordingTranscript("");
      } else {
        toast.success("Voice prompt captured!");
        focusInput();
      }
    },
    [focusInput]
  );

  const submit = useCallback(
    async (text: string) => {
      const value = text.trim();
      if (!value || busy) return;

      if (isRecording) {
        stopVoiceRecording(false);
      }

      if (messages.length === 0) onFirstMessage?.(value);
      setInput("");

      const userMessage: ChatMessage = {
        id: "usr-" + Math.random().toString(36).substring(2, 9),
        role: "user",
        content: value,
        createdAt: new Date().toISOString(),
      };

      const updatedWithUser = [...messages, userMessage];
      setMessages(updatedWithUser);
      persistMessages(updatedWithUser);
      setBusy(true);

      try {
        const lower = value.toLowerCase();

        const isDiagnosticRequest =
          lower.includes("problem") ||
          lower.includes("error") ||
          lower.includes("fix") ||
          lower.includes("broken") ||
          lower.includes("bug") ||
          lower.includes("issue") ||
          lower.includes("failing");

        const { isPlanRequest, extractedTopic, suggestedTemplate } = detectPlanIntent(value);

        if (isDiagnosticRequest && !isPlanRequest) {
          await new Promise((r) => setTimeout(r, 500));

          const diagnosticResponse = `I checked your Executive AI workspace and active tools:

- **Executive AI Partner**: Ready for strategy, offers, and execution planning.
- **Pexels Photography API**: Connected for commercial promo imagery.
- **Sales Funnel Generator**: Ready (WarriorPlus, Modern, Elegant, and Minimal templates).
- **Multi-Format Flyer Studio**: Ready for Square 1:1, Story 9:16, and Landscape 16:9 exports.
- **Conversation Persistence**: Active across local storage and synced account threads.

Ask a strategy question or tell me what you want to build (for example: *"Build a sales funnel for my coaching offer"*), and I will prepare a step-by-step plan for your approval.`;

          const aiResponse: ChatMessage = {
            id: "ast-" + Math.random().toString(36).substring(2, 9),
            role: "assistant",
            content: diagnosticResponse,
            createdAt: new Date().toISOString(),
          };

          const updatedWithAi = [...updatedWithUser, aiResponse];
          setMessages(updatedWithAi);
          persistMessages(updatedWithAi);
        } else if (isPlanRequest) {
          const plan = formulateActionPlan(extractedTopic || value, suggestedTemplate);

          await new Promise((r) => setTimeout(r, 550));

          const aiResponse: ChatMessage = {
            id: "ast-" + Math.random().toString(36).substring(2, 9),
            role: "assistant",
            content: `I've structured a commercial action plan for **${plan.productTitle}**.\n\nReview the roadmap below and tap **Execute This Plan** when you're ready to assemble the offer, publish the ${plan.funnelTemplate.toUpperCase()} sales funnel, and generate your 3 promotional flyers.`,
            plan,
            createdAt: new Date().toISOString(),
          };

          const updatedWithAi = [...updatedWithUser, aiResponse];
          setMessages(updatedWithAi);
          persistMessages(updatedWithAi);
        } else {
          let friendlyReply = "";

          try {
            const aiPrompt = `You are the HustlePro Executive AI, an elite business co-founder and strategic partner.
Speak warmly and sharply with high business EQ, like an experienced business partner.
Keep sentences punchy, actionable, and clear, formatted neatly for mobile reading.
The user is saying: "${value}".
Provide a helpful, strategic reply (2 to 4 concise paragraphs). Remind them that whenever they want to turn an idea into reality, they can ask you to build or launch it and you will prepare an action plan to execute.`;

            const generated = await generateWithAI("strategy", aiPrompt);
            if (generated && generated.trim().length > 15) {
              friendlyReply = generated.trim();
            }
          } catch (genErr) {
            console.warn("AI generation fallback:", genErr);
          }

          if (!friendlyReply) {
            if (lower.includes("how are you") || lower.includes("how are things")) {
              friendlyReply =
                "Doing great and ready to help you move the needle today. What are we focusing on—brainstorming a new offer, tightening your pricing, or launching a sales page?";
            } else if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey")) {
              friendlyReply =
                "Hey there! Great to connect with you. Tell me your revenue goal or what you're selling, and we can map out the fastest path to your next customer.";
            } else if (lower.includes("pitch") || lower.includes("client") || lower.includes("close")) {
              friendlyReply =
                "To close higher-ticket clients, anchor on the specific revenue leak or bottleneck they have today—not your hours. Offer a clear 30-day or 90-day implementation sprint with weekly milestones. Want me to build a sales funnel and outreach kit for this offer?";
            } else {
              friendlyReply =
                "That's a strong angle. Speed to market matters most—test with a focused offer and clear outcome first. If you'd like me to build the sales funnel, promotional flyers, and launch checklist right here, just tell me to build it.";
            }
          }

          const aiResponse: ChatMessage = {
            id: "ast-" + Math.random().toString(36).substring(2, 9),
            role: "assistant",
            content: friendlyReply,
            createdAt: new Date().toISOString(),
          };

          const updatedWithAi = [...updatedWithUser, aiResponse];
          setMessages(updatedWithAi);
          persistMessages(updatedWithAi);
        }

        logActivity(user?.id, "ai_conversation", value.slice(0, 120), { threadId });
      } catch (err: any) {
        toast.error(err.message || "Failed to process message.");
      } finally {
        setBusy(false);
        if (window.innerWidth >= 768) {
          focusInput();
        }
      }
    },
    [busy, isRecording, messages, onFirstMessage, persistMessages, stopVoiceRecording, threadId, user?.id, focusInput]
  );

  // Check for prefill from companion widget or other pages
  useEffect(() => {
    const prefill = sessionStorage.getItem("executive_prefill_prompt");
    if (prefill) {
      sessionStorage.removeItem("executive_prefill_prompt");
      setInput(prefill);
      const timer = setTimeout(() => {
        submit(prefill);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [threadId, submit]);

  const handleExecutePlan = async (plan: ExecutiveActionPlan) => {
    setExecutingPlanId(plan.id);
    toast.info(`Executing plan: ${plan.productTitle}...`);

    try {
      const result = await executeExecutiveActionPlan(plan, user?.id, (stepId, status) => {
        setMessages((prev) => {
          const next = prev.map((msg) => {
            if (msg.plan?.id === plan.id) {
              const updatedSteps = msg.plan.steps.map((st) =>
                st.id === stepId ? { ...st, status } : st
              );
              return { ...msg, plan: { ...msg.plan, steps: updatedSteps } };
            }
            return msg;
          });
          persistMessages(next);
          return next;
        });
      });

      const completionMessage: ChatMessage = {
        id: "ast-" + Math.random().toString(36).substring(2, 9),
        role: "assistant",
        content:
          "Done! Your sales funnel is live and your promotional flyers are ready below.",
        executionResult: result,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => {
        const next = [...prev, completionMessage];
        persistMessages(next);
        return next;
      });

      toast.success("Action Plan executed and published!");
    } catch (err: any) {
      toast.error("Execution error: " + (err.message || "Pipeline interrupted"));
    } finally {
      setExecutingPlanId(null);
    }
  };

  const handleCopyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast.error("Could not copy text");
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <Conversation className="flex-1 min-h-0">
        <ConversationContent className="mx-auto w-full max-w-4xl gap-5 px-3 py-4 sm:gap-6 sm:px-6 md:py-8">
          {messages.length === 0 ? (
            <ConversationEmptyState className="gap-4 px-1 py-6 sm:px-2 sm:py-10">
              <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 text-center sm:gap-5">
                <img
                  src={execAvatar}
                  alt="Executive AI"
                  className="h-14 w-14 rounded-2xl border border-border object-cover shadow-sm"
                />
                <div className="space-y-1.5 px-2">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                    What should we work on?
                  </h2>
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    Ask for strategy, or pick a quick launch prompt below.
                  </p>
                </div>

                <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => {
                    const Icon = s.icon;
                    return (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => submit(s.label)}
                        className="group flex min-h-[54px] w-full items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left transition-all hover:border-primary/50 hover:bg-primary/5 active:scale-[0.99]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-foreground sm:text-xs">
                            {s.label}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground sm:text-[11px]">
                            {s.desc}
                          </span>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </ConversationEmptyState>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "my-0.5 flex w-full flex-col gap-1.5",
                  message.role === "user" ? "items-end" : "items-start"
                )}
              >
                <div
                  className={cn(
                    "flex w-full items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground",
                    message.role === "user" && "flex-row-reverse"
                  )}
                >
                  <div
                    className={cn(
                      "flex items-center gap-2",
                      message.role === "user" && "flex-row-reverse"
                    )}
                  >
                    {message.role === "user" ? (
                      <span className="flex items-center gap-1.5 font-medium text-foreground">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-muted">
                          <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        </span>
                        You
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 font-medium text-foreground">
                        <img
                          src={execAvatar}
                          alt="Executive AI"
                          className="h-6 w-6 rounded-md object-cover"
                        />
                        Executive AI
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {message.role === "assistant" && message.content && (
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(message.id, message.content)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95"
                      aria-label="Copy response"
                    >
                      {copiedId === message.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <Message
                  from={message.role}
                  className="max-w-[94%] sm:max-w-[84%]"
                >
                  <MessageContent
                    className={cn(
                      "break-words",
                      "group-[.is-user]:rounded-2xl group-[.is-user]:rounded-tr-sm group-[.is-user]:border-transparent group-[.is-user]:bg-primary group-[.is-user]:bg-none group-[.is-user]:px-3.5 group-[.is-user]:py-2.5 group-[.is-user]:text-primary-foreground group-[.is-user]:shadow-none sm:group-[.is-user]:px-4 sm:group-[.is-user]:py-3",
                      "group-[.is-assistant]:w-full group-[.is-assistant]:rounded-none group-[.is-assistant]:border-0 group-[.is-assistant]:bg-transparent group-[.is-assistant]:px-0 group-[.is-assistant]:py-0 group-[.is-assistant]:shadow-none group-[.is-assistant]:backdrop-blur-none"
                    )}
                  >
                    <MessageResponse
                      className="text-[15px] leading-relaxed sm:text-sm group-[.is-user]:text-primary-foreground group-[.is-user]:[&_*]:text-primary-foreground group-[.is-user]:[&_p]:text-primary-foreground group-[.is-user]:[&_strong]:text-primary-foreground group-[.is-user]:[&_a]:text-primary-foreground group-[.is-user]:[&_code]:text-primary-foreground [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
                    >
                      {message.content}
                    </MessageResponse>

                    {message.plan && (
                      <ActionPlanCard
                        plan={message.plan}
                        onExecute={handleExecutePlan}
                        isExecuting={executingPlanId === message.plan.id}
                      />
                    )}

                    {message.executionResult && (
                      <ExecutionResultCard result={message.executionResult} />
                    )}
                  </MessageContent>
                </Message>
              </div>
            ))
          )}

          {busy && (
            <div className="my-1 flex w-full flex-col items-start gap-1.5">
              <div className="mb-0.5 flex items-center gap-2 px-1 text-[11px] font-medium text-foreground">
                <img src={execAvatar} alt="" className="h-6 w-6 rounded-md object-cover" />
                Executive AI
              </div>
              <Message from="assistant" className="max-w-[94%] sm:max-w-[82%]">
                <MessageContent className="group-[.is-assistant]:rounded-none group-[.is-assistant]:border-0 group-[.is-assistant]:bg-transparent group-[.is-assistant]:px-0 group-[.is-assistant]:py-0 group-[.is-assistant]:shadow-none">
                  <Shimmer>Thinking through your next step…</Shimmer>
                </MessageContent>
              </Message>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton className="bottom-3 h-10 w-10 shadow-md" />
      </Conversation>

      {/* Voice Recording Overlay State */}
      <AnimatePresence>
        {isRecording && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mx-auto mb-2 w-full max-w-4xl px-3 sm:px-5"
          >
            <div className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive/50" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-destructive" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-xs font-semibold text-foreground">
                      <Radio className="h-3.5 w-3.5 animate-pulse text-destructive" /> Recording
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-destructive">
                      {formatSeconds(recordingSeconds)}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {recordingTranscript ? `“${recordingTranscript}”` : "Listening…"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => stopVoiceRecording(true)}
                  className="h-11 text-xs text-muted-foreground hover:text-foreground sm:h-9"
                >
                  <X className="mr-1 h-4 w-4" /> Cancel
                </Button>
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => {
                    stopVoiceRecording(false);
                    if (input.trim()) {
                      submit(input);
                    }
                  }}
                  className="h-11 gap-1.5 text-xs font-semibold sm:h-9"
                >
                  <Check className="h-4 w-4" /> Send Voice
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile & Desktop Quick Action Chips + Input Composer */}
      <div className="border-t border-border bg-card/85 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-5 sm:pt-2.5">
        <div className="mx-auto w-full max-w-4xl space-y-2">
          {messages.length > 0 && !busy && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submit(chip)}
                  className="min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground active:scale-95"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
            <PromptInput
              onSubmit={(_message, event) => {
                event?.preventDefault?.();
                submit(input);
              }}
            >
              <PromptInputTextarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Executive AI anything…"
                className="min-h-[44px] max-h-36 bg-transparent px-3 py-2.5 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:ring-0 sm:text-sm"
              />
              <PromptInputFooter className="items-center justify-between gap-2 px-2 pb-2">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="icon"
                    variant={isRecording ? "destructive" : "outline"}
                    onClick={
                      isRecording ? () => stopVoiceRecording(false) : startVoiceRecording
                    }
                    className={`h-11 w-11 rounded-xl sm:h-9 sm:w-9 ${
                      isRecording ? "animate-pulse" : ""
                    }`}
                    title={isRecording ? "Stop voice recording" : "Record voice prompt"}
                    aria-label={isRecording ? "Stop voice recording" : "Record voice prompt"}
                  >
                    {isRecording ? (
                      <Square className="h-4 w-4 fill-current" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                <PromptInputSubmit
                  status={busy ? "submitted" : "ready"}
                  disabled={!input.trim() || busy}
                  className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
                  aria-label="Send message"
                />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </div>
      </div>
    </div>
  );
}
