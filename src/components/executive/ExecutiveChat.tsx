import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput, PromptInputTextarea, PromptInputFooter, PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Tool, ToolHeader, ToolContent, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import AssetPack from "./AssetPack";
import { Button } from "@/components/ui/button";
import { logActivity } from "@/lib/activity";
import execAvatar from "@/assets/executive-ai.png";

const SUGGESTIONS = [
  "Promote my service and prepare everything",
  "Give me today's money-making plan",
  "Help me land my first paying client",
  "Teach me Facebook Ads",
];

function ImageResult({ url, brief }: { url: string; brief?: string }) {
  return (
    <div className="mt-3 overflow-hidden rounded-xl border">
      <img src={url} alt={brief || "AI generated branded graphic"} loading="lazy" className="w-full" />
      <div className="flex gap-2 border-t bg-muted/40 p-3">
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

  const labels: Record<string, string> = {
    prepare_campaign: "Preparing your campaign assets",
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

  const submit = async (text: string) => {
    const value = text.trim();
    if (!value || busy) return;
    if (messages.length === 0) onFirstMessage?.(value);
    setInput("");
    await sendMessage({ text: value });
    logActivity(user?.id, "ai_conversation", value.slice(0, 120), { threadId });
    focusInput();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<img src={execAvatar} alt="HustlePro Executive AI" className="h-14 w-14 rounded-2xl" />}
              title="Your AI Business Executive"
              description="Tell me what you want to sell, promote or achieve. I prepare everything — you just review and publish."
            >
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <Button key={s} size="sm" variant="outline" onClick={() => submit(s)}>
                    {s}
                  </Button>
                ))}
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
                <Shimmer>Thinking...</Shimmer>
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

      <div className="border-t bg-background/80 p-3 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl">
          <PromptInput
            onSubmit={(_message, event) => {
              event?.preventDefault?.();
              submit(input);
            }}
          >
            <PromptInputTextarea
              ref={textareaRef as any}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tell your AI Executive what you want to achieve..."
            />
            <PromptInputFooter className="justify-end">
              <PromptInputSubmit status={status} disabled={!input.trim() && !busy} />
            </PromptInputFooter>
          </PromptInput>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Your AI Executive remembers your business and prepares real work, not just advice.
          </p>
        </div>
      </div>
    </div>
  );
}
