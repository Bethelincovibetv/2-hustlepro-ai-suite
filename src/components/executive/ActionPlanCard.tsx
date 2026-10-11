import React, { useState } from "react";
import { ExecutiveActionPlan } from "@/lib/executiveAgentEngine";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles, CheckCircle2, Circle, ArrowRight, Play,
  Layers, ShoppingBag, LayoutTemplate, Image as ImageIcon,
  DollarSign, ShieldAlert, Zap
} from "lucide-react";

interface ActionPlanCardProps {
  plan: ExecutiveActionPlan;
  onExecute: (plan: ExecutiveActionPlan) => void;
  isExecuting?: boolean;
}

export default function ActionPlanCard({ plan, onExecute, isExecuting = false }: ActionPlanCardProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<"warriorplus" | "modern" | "elegant" | "minimal">(
    plan.funnelTemplate || "warriorplus"
  );

  return (
    <div className="mt-4 rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-card via-card to-primary/5 p-4 sm:p-5 shadow-xl backdrop-blur-md">
      {/* Header Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/80">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-primary/20 text-primary shadow-xs">
            <Zap className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Executive Action Roadmap
              </span>
              <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30">
                Awaiting Your Confirmation
              </Badge>
            </div>
            <p className="text-sm font-semibold text-foreground">{plan.objective}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
          <DollarSign className="h-3.5 w-3.5" />
          <span>${plan.targetPriceUsd} / ₦{plan.targetPriceNgn.toLocaleString()}</span>
        </div>
      </div>

      {/* Target Spec Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 my-3.5 text-xs">
        <div className="p-2.5 rounded-xl bg-muted/50 border border-border">
          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">Target Niche</span>
          <span className="font-semibold text-foreground truncate block">{plan.niche}</span>
        </div>
        <div className="p-2.5 rounded-xl bg-muted/50 border border-border">
          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">Sales Funnel Template</span>
          <span className="font-semibold text-primary capitalize flex items-center gap-1">
            <LayoutTemplate className="h-3 w-3" /> {selectedTemplate} Style
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-muted/50 border border-border">
          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">Asset Deliverables</span>
          <span className="font-semibold text-foreground flex items-center gap-1">
            <ImageIcon className="h-3 w-3 text-accent" /> 3 Multi-Format Pexels Flyers
          </span>
        </div>
      </div>

      {/* Structured Execution Steps */}
      <div className="space-y-2 my-4">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
          Phased Execution Steps ({plan.steps.length}):
        </p>
        <div className="space-y-2">
          {plan.steps.map((step, idx) => (
            <div
              key={step.id}
              className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all ${
                step.status === "completed"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : step.status === "running"
                  ? "bg-primary/10 border-primary/40 animate-pulse"
                  : "bg-background/80 border-border/70"
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {step.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : step.status === "running" ? (
                  <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                ) : (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                    {idx + 1}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground">{step.title}</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Deliverables summary */}
      <div className="mb-4 rounded-xl bg-primary/5 border border-primary/15 p-3">
        <p className="text-[11px] font-bold text-primary uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5" /> What Will Be Produced:
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-muted-foreground">
          {plan.deliverablesSummary.map((item, i) => (
            <li key={i} className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
              <span className="truncate">{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive Action Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5 text-accent" />
          Click Execute to launch all tasks simultaneously into your live store.
        </p>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="default"
            disabled={isExecuting}
            onClick={() => onExecute({ ...plan, funnelTemplate: selectedTemplate })}
            className="font-bold text-xs gap-2 px-5 py-2 shadow-[0_4px_16px_rgba(220,38,38,0.35)] hover:shadow-[0_6px_20px_rgba(220,38,38,0.5)] transition-all active:scale-95 bg-primary hover:bg-primary/90 text-white"
          >
            {isExecuting ? (
              <>
                <div className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Executing Tasks...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Execute This Plan</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
