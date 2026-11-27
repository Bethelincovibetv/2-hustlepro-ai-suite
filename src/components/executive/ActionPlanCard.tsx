import { useState } from "react";
import { ExecutiveActionPlan } from "@/lib/executiveAgentEngine";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  Play,
  Layers,
  LayoutTemplate,
  Image as ImageIcon,
  DollarSign,
  ShieldAlert,
  Zap,
} from "lucide-react";

interface ActionPlanCardProps {
  plan: ExecutiveActionPlan;
  onExecute: (plan: ExecutiveActionPlan) => void;
  isExecuting?: boolean;
}

const TEMPLATES: Array<{ id: "warriorplus" | "modern" | "elegant" | "minimal"; label: string }> = [
  { id: "warriorplus", label: "WarriorPlus" },
  { id: "modern", label: "Modern" },
  { id: "elegant", label: "Elegant" },
  { id: "minimal", label: "Minimal" },
];

export default function ActionPlanCard({
  plan,
  onExecute,
  isExecuting = false,
}: ActionPlanCardProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<
    "warriorplus" | "modern" | "elegant" | "minimal"
  >(plan.funnelTemplate || "warriorplus");

  return (
    <div className="mt-3 w-full rounded-2xl border border-primary/30 bg-card p-3.5 shadow-sm sm:mt-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-col gap-2.5 border-b border-border/80 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Zap className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-primary">Executive Action Roadmap</span>
              <span aria-hidden="true" className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">Awaiting confirmation</span>
            </div>
            <p className="mt-0.5 text-sm font-semibold leading-snug text-foreground break-words">
              {plan.objective}
            </p>
          </div>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
          <DollarSign className="h-3.5 w-3.5" />
          <span>
            ${plan.targetPriceUsd} / ₦{plan.targetPriceNgn.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Target Spec Summary */}
      <div className="my-3.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 sm:gap-2.5">
        <div className="rounded-xl border border-border bg-muted/40 p-2.5">
          <span className="block text-[11px] font-medium text-muted-foreground">Target Niche</span>
          <span className="mt-0.5 block truncate font-semibold text-foreground">{plan.niche}</span>
        </div>
        <div className="rounded-xl border border-border bg-muted/40 p-2.5">
          <span className="block text-[11px] font-medium text-muted-foreground">Funnel Style</span>
          <span className="mt-0.5 flex items-center gap-1 font-semibold capitalize text-primary">
            <LayoutTemplate className="h-3.5 w-3.5 shrink-0" /> {selectedTemplate}
          </span>
        </div>
        <div className="rounded-xl border border-border bg-muted/40 p-2.5">
          <span className="block text-[11px] font-medium text-muted-foreground">Deliverables</span>
          <span className="mt-0.5 flex items-center gap-1 font-semibold text-foreground">
            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" /> 3 Multi-Format Flyers
          </span>
        </div>
      </div>

      {/* Interactive Funnel Template Picker */}
      <div className="my-3 space-y-1.5">
        <p className="text-[11px] font-semibold text-muted-foreground">Choose Sales Page Style</p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {TEMPLATES.map((tpl) => {
            const active = selectedTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={isExecuting}
                onClick={() => setSelectedTemplate(tpl.id)}
                className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "border-primary bg-primary/10 text-primary font-semibold"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {tpl.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Structured Execution Steps */}
      <div className="my-4 space-y-2">
        <p className="text-[11px] font-semibold text-muted-foreground">
          Phased Execution Steps ({plan.steps.length})
        </p>
        <div className="space-y-2">
          {plan.steps.map((step, idx) => (
            <div
              key={step.id}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition-all ${
                step.status === "completed"
                  ? "border-emerald-500/30 bg-emerald-500/10"
                  : step.status === "running"
                  ? "border-primary/40 bg-primary/10"
                  : "border-border/70 bg-background/80"
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {step.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : step.status === "running" ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground tabular-nums">
                    {idx + 1}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground">{step.title}</p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Deliverables summary */}
      <div className="mb-4 rounded-xl border border-primary/15 bg-primary/5 p-3">
        <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-primary">
          <Layers className="h-3.5 w-3.5" /> What Will Be Produced
        </p>
        <ul className="grid grid-cols-1 gap-1.5 text-[11px] text-muted-foreground sm:grid-cols-2">
          {plan.deliverablesSummary.map((item, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span className="leading-snug break-words">{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive Action Control */}
      <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span>Tap Execute to build and publish directly to your store.</span>
        </p>

        <Button
          size="sm"
          variant="default"
          disabled={isExecuting}
          onClick={() => onExecute({ ...plan, funnelTemplate: selectedTemplate })}
          className="h-11 w-full gap-2 bg-primary px-5 text-xs font-bold text-white shadow-md hover:bg-primary/90 active:scale-[0.98] sm:h-10 sm:w-auto"
        >
          {isExecuting ? (
            <>
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Executing Plan...</span>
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
  );
}
