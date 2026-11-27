import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, X, ArrowRight, Send } from "lucide-react";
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
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setIsOpen((prev) => !prev)}
          className="relative flex min-h-[44px] items-center gap-2.5 rounded-full border border-primary/40 bg-card/95 px-3.5 py-2 shadow-lg backdrop-blur-xl transition-colors hover:border-primary"
          aria-label="Open Executive AI Companion"
        >
          <img
            src={execAvatar}
            alt="Executive AI"
            className="h-8 w-8 rounded-full border border-primary/30 object-cover"
          />

          <div className="hidden text-left lg:block">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-primary">
              AI Executive
            </span>
            <span className="block text-xs font-semibold text-foreground">
              Chat & Execute
            </span>
          </div>

          <div className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary">
            {isOpen ? <X className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          </div>
        </motion.button>
      </div>

      {/* Floating Drawer / Mini Command Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-36 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-primary/30 bg-card/95 p-4 shadow-2xl backdrop-blur-xl md:bottom-20 md:right-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={execAvatar}
                  alt="Executive AI"
                  className="h-9 w-9 rounded-xl border border-primary/30 object-cover"
                />
                <div>
                  <h4 className="text-sm font-bold text-foreground">Executive AI Partner</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Strategy advisor · Task executor
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close companion panel"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="my-3 text-xs leading-relaxed text-muted-foreground">
              Chat freely with your executive co-founder, prepare a plan, and launch offers directly.
            </p>

            {/* Quick action buttons */}
            <div className="mb-3 space-y-1.5">
              <button
                onClick={() =>
                  handleLaunchToExecutive("Give me today's money-making plan for my business")
                }
                className="group flex min-h-[40px] w-full items-center justify-between rounded-xl border border-transparent bg-muted/50 px-3 py-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-primary/10"
              >
                <span className="font-medium text-foreground">Today&apos;s money-making plan</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </button>

              <button
                onClick={() =>
                  handleLaunchToExecutive(
                    "Build a high-converting sales funnel with WarriorPlus style & Pexels flyers"
                  )
                }
                className="group flex min-h-[40px] w-full items-center justify-between rounded-xl border border-transparent bg-muted/50 px-3 py-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-primary/10"
              >
                <span className="font-medium text-foreground">Launch complete offer package</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </button>
            </div>

            {/* Mini Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLaunchToExecutive();
              }}
              className="flex items-center gap-2 border-t border-border pt-2.5"
            >
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Ask advice or give a task..."
                className="h-10 flex-1 rounded-xl bg-muted/60 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary sm:text-xs"
              />
              <Button
                type="submit"
                size="sm"
                className="h-10 w-10 shrink-0 bg-primary p-0 text-white hover:bg-primary/90"
                aria-label="Send to Executive AI"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>

            <div className="mt-2.5 text-center">
              <Link
                to="/ai"
                onClick={() => setIsOpen(false)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Open Full Executive Chat →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
