import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Copy,
  Check,
  RotateCw,
  Zap,
  Flame,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export interface HustleTip {
  id: string;
  title: string;
  tip: string;
  actionItem: string;
  category: string;
  toolUrl: string;
  toolName: string;
  impact?: string;
}

const FALLBACK_TIPS: HustleTip[] = [
  {
    id: "tip-fallback",
    title: "Sell the Transformation, Not the Hours",
    tip: "Clients don't buy your working hours; they buy the end result and the time/stress you save them. Frame every proposal around the revenue unlocked or headache eliminated.",
    actionItem: "Review your latest pitch or proposal and replace 3 instances of 'what I will do' with 'what you will achieve'.",
    category: "Sales & Closing",
    toolUrl: "/tools/proposal",
    toolName: "Proposal Generator",
    impact: "High Conversion",
  },
];

export default function DailyHustleTip() {
  const [tips, setTips] = useState<HustleTip[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(false);
  const [implementedTips, setImplementedTips] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("hustlepro_implemented_tips");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Fetch from static JSON file
  useEffect(() => {
    let isMounted = true;
    async function loadTips() {
      try {
        const response = await fetch("/data/daily-tips.json");
        if (!response.ok) {
          throw new Error(`Failed to load tips: ${response.statusText}`);
        }
        const data = await response.json();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setTips(data);

          // Calculate deterministic daily index based on day of year
          const now = new Date();
          const start = new Date(now.getFullYear(), 0, 0);
          const diff = now.getTime() - start.getTime();
          const oneDay = 1000 * 60 * 60 * 24;
          const dayOfYear = Math.floor(diff / oneDay);
          const initialDailyIndex = dayOfYear % data.length;

          setCurrentIndex(initialDailyIndex);
        }
      } catch (err) {
        console.warn("[DailyHustleTip] Loading fallback tips:", err);
        if (isMounted) {
          setTips(FALLBACK_TIPS);
          setCurrentIndex(0);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadTips();
    return () => {
      isMounted = false;
    };
  }, []);

  // Auto-rotation timer if enabled
  useEffect(() => {
    if (!isAutoRotating || tips.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % tips.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [isAutoRotating, tips.length]);

  const currentTip = tips[currentIndex] || FALLBACK_TIPS[0];
  const isImplemented = implementedTips.includes(currentTip.id);

  const handleNext = () => {
    if (tips.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % tips.length);
  };

  const handlePrev = () => {
    if (tips.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + tips.length) % tips.length);
  };

  const handleRandom = () => {
    if (tips.length <= 1) return;
    let nextIdx = Math.floor(Math.random() * tips.length);
    if (nextIdx === currentIndex) {
      nextIdx = (nextIdx + 1) % tips.length;
    }
    setCurrentIndex(nextIdx);
  };

  const handleCopy = useCallback(() => {
    if (!currentTip) return;
    const textToCopy = `💡 Daily Hustle Tip: ${currentTip.title}\n\n${currentTip.tip}\n\n🎯 Action: ${currentTip.actionItem}\n— HustlePro AI`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast.success("Tip copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }, [currentTip]);

  const toggleImplemented = () => {
    const updated = isImplemented
      ? implementedTips.filter((id) => id !== currentTip.id)
      : [...implementedTips, currentTip.id];

    setImplementedTips(updated);
    try {
      localStorage.setItem("hustlepro_implemented_tips", JSON.stringify(updated));
    } catch {
      // ignore
    }

    if (!isImplemented) {
      toast.success("Great job! Marked as completed for today.");
    }
  };

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <section className="relative">
      <Card className="overflow-hidden border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-card to-primary/5 shadow-md relative">
        {/* Ambient background glow accents */}
        <div className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-amber-500/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-primary/10 blur-2xl" />

        <CardContent className="p-4 sm:p-6 relative z-10">
          {/* Header row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-500 shadow-sm ring-1 ring-amber-500/30">
                <Flame className="h-5 w-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-base sm:text-lg flex items-center gap-1.5">
                    Daily Hustle Tip
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 inline" />
                  </h3>
                  <Badge variant="outline" className="text-[10px] uppercase font-semibold bg-background/60 border-amber-500/30 text-amber-500 hidden sm:inline-flex">
                    {todayFormatted}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">High-leverage tactic to boost your income today</p>
              </div>
            </div>

            {/* Navigation & Actions Controls */}
            <div className="flex items-center gap-1.5 ml-auto">
              {tips.length > 1 && (
                <>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleRandom}
                    title="Random Tip"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handlePrev}
                    disabled={loading}
                    title="Previous Tip"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-[11px] font-mono text-muted-foreground px-1">
                    {currentIndex + 1}/{tips.length}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleNext}
                    disabled={loading}
                    title="Next Tip"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </>
              )}

              <Button
                size="icon"
                variant="ghost"
                onClick={handleCopy}
                title="Copy Tip"
                className="h-8 w-8 text-muted-foreground hover:text-foreground ml-1"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>

          {/* Animated Tip Body */}
          <div className="pt-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTip.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-3.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="font-semibold text-xs bg-amber-500/15 text-amber-600 dark:text-amber-400 border-0">
                    {currentTip.category}
                  </Badge>
                  {currentTip.impact && (
                    <Badge variant="outline" className="text-[11px] border-primary/20 text-primary bg-primary/5">
                      <Zap className="h-3 w-3 mr-1" />
                      {currentTip.impact}
                    </Badge>
                  )}
                  {isImplemented && (
                    <Badge variant="outline" className="text-[11px] border-green-500/30 text-green-500 bg-green-500/10">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Completed Today
                    </Badge>
                  )}
                </div>

                <div>
                  <h4 className="font-display font-bold text-base sm:text-lg text-foreground mb-1.5 leading-snug">
                    "{currentTip.title}"
                  </h4>
                  <p className="text-sm text-foreground/90 leading-relaxed">
                    {currentTip.tip}
                  </p>
                </div>

                {/* Concrete Action Item Box */}
                <div className="rounded-xl border border-border/80 bg-background/80 p-3.5 shadow-sm backdrop-blur-sm">
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Lightbulb className="h-3 w-3" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                        Today's Action Step
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-foreground">
                        {currentTip.actionItem}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Button
                    variant={isImplemented ? "secondary" : "outline"}
                    size="sm"
                    onClick={toggleImplemented}
                    className="text-xs gap-1.5 h-8"
                  >
                    <CheckCircle2 className={`h-3.5 w-3.5 ${isImplemented ? "text-green-500 fill-green-500/20" : "text-muted-foreground"}`} />
                    {isImplemented ? "Completed Today" : "Mark as Done"}
                  </Button>

                  {currentTip.toolUrl && (
                    <Link to={currentTip.toolUrl}>
                      <Button size="sm" variant="default" className="text-xs gap-1.5 h-8 font-medium">
                        Execute with {currentTip.toolName}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
