import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MessageSquare, Sparkles, X, ChevronUp, ChevronDown,
  ArrowRight, Bot, Zap, Play, Send
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import execAvatar from "@/assets/executive-ai.png";

export default function ExecutiveCompanionWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [quickInput, setQuickInput] = useState("");
  const navigate = useNavigate();

  const handleLaunchToExecutive = (prefill?: string) => {
    const text = prefill || quickInput;
    if (text.trim()) {
      sessionStorage.setItem("executive_prefill_prompt", text.trim());
    }
    navigate("/ai");
    setIsOpen(false);
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <div className="fixed bottom-20 right-4 z-40 hidden sm:block md:bottom-6 md:right-6">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen((prev) => !prev)}
          className="relative flex items-center gap-2.5 rounded-full border-2 border-primary/50 bg-gradient-to-r from-card via-card to-primary/10 px-4 py-2.5 shadow-[0_8px_30px_rgb(0,0,0,0.25)] backdrop-blur-xl ring-1 ring-white/10 hover:border-primary transition-all group"
          aria-label="Open Executive AI Companion"
        >
          <div className="relative">
            <img
              src={execAvatar}
              alt="Executive AI"
              className="h-8 w-8 rounded-full border border-primary/40 object-cover shadow-sm"
            />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-background">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            </span>
          </div>

          <div className="text-left hidden lg:block">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-primary">
              AI Executive
            </span>
            <span className="block text-xs font-semibold text-foreground">
              Chat & Execute
            </span>
          </div>

          <div className="ml-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary">
            {isOpen ? <X className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          </div>
        </motion.button>
      </div>

      {/* Floating Drawer / Mini Command Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-36 right-4 z-50 w-84 sm:w-96 rounded-2xl border-2 border-primary/30 bg-card/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.35)] backdrop-blur-2xl ring-1 ring-white/10"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <img
                  src={execAvatar}
                  alt="Executive AI"
                  className="h-9 w-9 rounded-xl border border-primary/40 object-cover"
                />
                <div>
                  <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    Executive AI Partner
                    <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Friendly advisor • Deliberate task executor
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Context Prompt */}
            <p className="my-3 text-xs text-muted-foreground leading-relaxed">
              Chat freely with your executive co-founder. I will converse like a partner, formulate an actionable plan, and execute when confirmed.
            </p>

            {/* Quick action buttons */}
            <div className="space-y-1.5 mb-3">
              <button
                onClick={() => handleLaunchToExecutive("Give me today's money-making plan for my business")}
                className="w-full text-left text-xs p-2 rounded-xl bg-muted/50 hover:bg-primary/10 hover:border-primary/40 border border-transparent transition-all flex items-center justify-between group"
              >
                <span className="font-medium text-foreground">💡 Today's money-making plan</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => handleLaunchToExecutive("Build a high-converting sales funnel with WarriorPlus style & Pexels flyers")}
                className="w-full text-left text-xs p-2 rounded-xl bg-muted/50 hover:bg-primary/10 hover:border-primary/40 border border-transparent transition-all flex items-center justify-between group"
              >
                <span className="font-medium text-foreground">🚀 Launch complete offer package</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>

            {/* Mini Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLaunchToExecutive();
              }}
              className="flex items-center gap-2 pt-2 border-t border-border"
            >
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Ask advice or give a task..."
                className="flex-1 rounded-xl bg-muted/60 px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Button
                type="submit"
                size="sm"
                className="h-8 px-3 text-xs font-bold gap-1 bg-primary hover:bg-primary/90 text-white"
              >
                <Send className="h-3 w-3" />
              </Button>
            </form>

            <div className="mt-2 text-center">
              <Link
                to="/ai"
                onClick={() => setIsOpen(false)}
                className="text-[11px] text-primary hover:underline font-semibold"
              >
                Open Full Executive Command Center →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
