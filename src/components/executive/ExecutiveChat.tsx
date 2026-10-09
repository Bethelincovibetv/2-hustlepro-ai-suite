import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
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
import { Tool, ToolHeader, ToolContent, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import AssetPack from "./AssetPack";
import EmailToolResult from "./EmailToolResult";
import { Button } from "@/components/ui/button";
import { logActivity } from "@/lib/activity";
import execAvatar from "@/assets/executive-ai.png";
import {
  Mic,
  MicOff,
  Square,
  Sparkles,
  Send,
  Volume2,
  TrendingUp,
  Target,
  Rocket,
  Flame,
  Radio,
  X,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const SUGGESTIONS = [
  { label: "Give me today's money-making plan", icon: Flame },
  { label: "Email my prospects a winning pitch", icon: Send },
  { label: "Promote my service and prepare high-converting ad copy", icon: Rocket },
  { label: "Help me land and close a $1,500 client", icon: Target },
];

function ImageResult({ url, brief }: { url: string; brief?: string }) {
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-border shadow-md">
      <img src={url} alt={brief || "AI generated branded graphic"} loading="lazy" className="w-full" />
      <div className="flex gap-2 border-t border-border bg-muted/40 p-3">
        <Button size="sm" variant="secondary" asChild>
          <a href={url} download="hustlepro-design.png">Download</a>
        </Button>
        <Button size="sm" variant="ghost" asChild>
          <a href={url} target="_blank" rel="noreferrer">Open</a>
        </Button>
      </div>
    </div>
  );
}

function ToolPart({ part }: { part: any }) {
  const name = String(part.type).replace(/^tool-/, "");
  const output = part.output as any;

  if (name === "prepare_campaign" && output?.assets) {
    return <AssetPack subject={output.subject || "Your campaign"} assets={output.assets} />;
  }
  if (name === "design_graphic" && output?.imageUrl) {
    return <ImageResult url={output.imageUrl} brief={output.brief} />;
  }
  if ((name === "send_email" || name === "draft_email" || name === "prepare_email") && output) {
    return (
      <EmailToolResult
        to={output.to || ""}
        subject={output.subject || ""}
        body={output.body || ""}
        purpose={output.purpose || "AI Email Dispatch"}
      />
    );
  }

  const labels: Record<string, string> = {
    prepare_campaign: "Preparing your campaign assets",
    send_email: "Dispatching your email",
    draft_email: "Drafting your email campaign",
    design_graphic: "Designing your graphic",
    generate_video: "Preparing your video",
    create_mission: "Creating your mission",
    remember_fact: "Saving to memory",
    list_tools: "Checking available tools",
  };

  return (
    <Tool defaultOpen={false} className="mt-3">
      <ToolHeader type={part.type} state={part.state} title={labels[name] || name} />
      <ToolContent>
        <ToolInput input={part.input} />
        <ToolOutput output={part.output} errorText={part.errorText} />
      </ToolContent>
    </Tool>
  );
}

export default function ExecutiveChat({
  threadId,
  initialMessages,
  onFirstMessage,
}: {
  threadId: string;
  initialMessages: UIMessage[];
  onFirstMessage?: (text: string) => void;
}) {
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingTranscript, setRecordingTranscript] = useState("");
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/executive-ai`,
        headers: async () => {
          const { data } = await supabase.auth.getSession();
          return {
            Authorization: `Bearer ${data.session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          };
        },
        body: { threadId },
      }),
    [threadId],
  );

  const { messages, sendMessage, status, error } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
    onError: (e) => toast.error(e.message || "Your AI Executive could not respond. Try again."),
  });

  const busy = status === "submitted" || status === "streaming";

  const focusInput = useCallback(() => {
    requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  useEffect(() => { focusInput(); }, [threadId, focusInput]);
  useEffect(() => { if (status === "ready") focusInput(); }, [status, focusInput]);

  // Voice Recording & Speech Recognition Handler
  const startVoiceRecording = async () => {
    // Check SpeechRecognition support
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    try {
      // Request mic permission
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

      // Start elapsed timer
      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
          let fullTranscript = "";
          for (let i = 0; i < event.results.length; i++) {
            fullTranscript += event.results[i][0].transcript + " ";
          }
          const cleaned = fullTranscript.trim();
          setRecordingTranscript(cleaned);
          setInput((prev) => {
            // Append or replace smoothly
            return cleaned;
          });
        };

        recognition.onerror = (event: any) => {
          console.warn("[VoiceRecorder] Speech recognition notice:", event.error);
        };

        recognition.start();
        recognitionRef.current = recognition;
      } else {
        toast.info("Recording voice audio. Speak your prompt clearly.");
      }
    } catch (err: any) {
      console.error("[VoiceRecorder] Mic access error:", err);
      toast.error("Microphone access denied or unavailable. Please grant microphone permission in your browser.");
      setIsRecording(false);
    }
  };

  const stopVoiceRecording = (cancel: boolean = false) => {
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
  };

  const submit = async (text: string) => {
    const value = text.trim();
    if (!value || busy) return;
    if (isRecording) {
      stopVoiceRecording(false);
    }
    if (messages.length === 0) onFirstMessage?.(value);
    setInput("");
    await sendMessage({ text: value });
    logActivity(user?.id, "ai_conversation", value.slice(0, 120), { threadId });
    focusInput();
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background/50">
      <Conversation className="flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={
                <div className="relative">
                  <img
                    src={execAvatar}
                    alt="HustlePro Executive AI"
                    className="h-16 w-16 rounded-2xl border-2 border-primary/40 shadow-xl"
                  />
                  <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-500 ring-2 ring-background">
                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                  </span>
                </div>
              }
              title="AI Executive Business Command"
              description="Tell me what you want to sell, promote or execute. I prepare real deliverables, ad copy, and sales funnels — you just review and launch."
            >
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-lg mx-auto">
                {SUGGESTIONS.map((s) => {
                  const Icon = s.icon;
                  return (
                    <Button
                      key={s.label}
                      size="sm"
                      variant="outline"
                      onClick={() => submit(s.label)}
                      className="justify-start text-xs h-auto py-2.5 px-3 border-border hover:border-primary/50 hover:bg-primary/5 text-left gap-2 shadow-sm font-medium"
                    >
                      <Icon className="h-4 w-4 text-accent shrink-0" />
                      <span className="line-clamp-2">{s.label}</span>
                    </Button>
                  );
                })}
              </div>
            </ConversationEmptyState>
          ) : (
            messages.map((message) => (
              <Message key={message.id} from={message.role}>
                <MessageContent>
                  {message.parts.map((part: any, i: number) => {
                    if (part.type === "text") {
                      return <MessageResponse key={i}>{part.text}</MessageResponse>;
                    }
                    if (String(part.type).startsWith("tool-")) {
                      return <ToolPart key={i} part={part} />;
                    }
                    return null;
                  })}
                </MessageContent>
              </Message>
            ))
          )}
          {status === "submitted" && (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>Preparing execution roadmap...</Shimmer>
              </MessageContent>
            </Message>
          )}
          {error && (
            <p className="px-2 text-sm text-destructive">
              {error.message || "Something went wrong. Please try again."}
            </p>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {/* Voice Recording Overlay State */}
      <AnimatePresence>
        {isRecording && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mx-auto max-w-3xl w-full px-4 mb-2"
          >
            <div className="rounded-2xl border border-red-500/40 bg-gradient-to-r from-red-500/15 via-background to-red-500/15 p-3 backdrop-blur-md shadow-lg flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-foreground flex items-center gap-1">
                      <Radio className="h-3.5 w-3.5 text-red-500 animate-pulse" /> Live Voice Recording
                    </span>
                    <span className="font-mono text-xs font-semibold text-red-500">
                      {formatSeconds(recordingSeconds)}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate max-w-md">
                    {recordingTranscript ? `"${recordingTranscript}"` : "Listening to your voice... Speak your plan clearly."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => stopVoiceRecording(true)}
                  className="h-7 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Cancel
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
                  className="h-7 text-xs font-bold gap-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  <Check className="h-3.5 w-3.5" /> Send Voice Prompt
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Form Bar */}
      <div className="border-t border-border bg-card/80 p-3 sm:p-4 backdrop-blur-xl">
        <div className="mx-auto w-full max-w-3xl">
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
              placeholder="Ask your AI Executive (e.g. 'Draft a $2k client proposal for a fitness coach' or use Voice)..."
              className="text-sm bg-transparent"
            />
            <PromptInputFooter className="justify-between items-center gap-2 pt-1">
              {/* Voice Recorder & Audio controls */}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={isRecording ? "destructive" : "outline"}
                  onClick={isRecording ? () => stopVoiceRecording(false) : startVoiceRecording}
                  className={`h-8 text-xs font-semibold gap-1.5 transition-all shadow-sm ${
                    isRecording ? "animate-pulse bg-red-600 text-white" : "hover:border-primary/60"
                  }`}
                  title={isRecording ? "Stop voice recording" : "Record voice prompt"}
                >
                  {isRecording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-3.5 w-3.5 text-accent" />}
                  <span>{isRecording ? "Stop Voice" : "Voice Input"}</span>
                </Button>
              </div>

              {/* Improved 3D Action Submit Button */}
              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  size="sm"
                  variant="accent"
                  disabled={!input.trim() && !busy}
                  className="h-8 px-4 font-bold text-xs shadow-[0_4px_14px_rgba(220,38,38,0.35)] hover:shadow-[0_6px_20px_rgba(220,38,38,0.45)] transition-all active:scale-95 gap-1.5"
                >
                  <span>Execute</span>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            </PromptInputFooter>
          </PromptInput>

          <p className="mt-2 text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
            <Sparkles className="h-3 w-3 text-accent" />
            Your AI Executive generates ready-to-use business assets and connects directly to your tools.
          </p>
        </div>
      </div>
    </div>
  );
}
