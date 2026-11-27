import { useState } from "react";
import { Link } from "react-router-dom";
import { ExecutionResult } from "@/lib/executiveAgentEngine";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProductPromoFlyerCard from "@/components/flyer/ProductPromoFlyerCard";
import {
  CheckCircle2,
  ExternalLink,
  Wrench,
  Sparkles,
  Eye,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";

interface ExecutionResultCardProps {
  result: ExecutionResult;
}

export default function ExecutionResultCard({ result }: ExecutionResultCardProps) {
  const [copied, setCopied] = useState(false);
  const [activeFlyerTab, setActiveFlyerTab] = useState<"square" | "story" | "landscape">("square");

  const fullUrl = `${window.location.origin}${result.liveSalesPageUrl}`;

  const copyUrl = () => {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    toast.success("Live Sales Page URL copied to clipboard!");
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="mt-3 w-full rounded-2xl border border-emerald-500/40 bg-card p-3.5 shadow-sm sm:mt-4 sm:p-5">
      {/* Success Header */}
      <div className="flex flex-col gap-2 border-b border-border/80 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Plan Executed
              </span>
              <span aria-hidden="true" className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">Live in store</span>
            </div>
            <h4 className="text-sm font-bold text-foreground break-words">
              {result.productTitle}
            </h4>
          </div>
        </div>

        <div className="text-xs font-semibold tabular-nums text-muted-foreground">
          ${result.priceUsd} / ₦{result.priceNgn.toLocaleString()}
        </div>
      </div>

      <p className="my-3 text-xs leading-relaxed text-muted-foreground">
        {result.summary}
      </p>

      {/* Primary Action Buttons */}
      <div className="my-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Button
          size="sm"
          variant="default"
          asChild
          className="h-11 gap-1.5 bg-emerald-600 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 sm:h-10"
        >
          <Link to={result.liveSalesPageUrl} target="_blank" rel="noopener noreferrer">
            <Eye className="h-4 w-4" />
            <span>View Live Sales Page</span>
            <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-80" />
          </Link>
        </Button>

        <Button
          size="sm"
          variant="outline"
          asChild
          className="h-11 gap-1.5 border-border text-xs font-semibold hover:border-primary/50 sm:h-10"
        >
          <Link to={result.builderUrl}>
            <Wrench className="h-4 w-4 text-primary" />
            <span>Customize in Funnel Builder</span>
          </Link>
        </Button>
      </div>

      {/* URL Share Bar */}
      <div className="my-3 flex items-center gap-2 rounded-xl border border-border bg-muted/60 p-2">
        <span className="min-w-0 flex-1 truncate pl-1 font-mono text-[11px] text-muted-foreground">
          {fullUrl}
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={copyUrl}
          className="h-9 shrink-0 gap-1 px-3 text-xs font-semibold"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>

      {/* Embedded Pexels Multi-Format Promotional Flyers */}
      {result.flyerPack && (
        <div className="mt-4 border-t border-border pt-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Promotional Flyers (3 Formats)
            </p>
          </div>

          <Tabs
            value={activeFlyerTab}
            onValueChange={(v) => setActiveFlyerTab(v as any)}
            className="w-full"
          >
            <TabsList className="mb-3 grid h-10 grid-cols-3 rounded-xl bg-muted/70 p-1">
              <TabsTrigger value="square" className="py-1.5 text-[11px] font-semibold">
                Square 1:1
              </TabsTrigger>
              <TabsTrigger value="story" className="py-1.5 text-[11px] font-semibold">
                Story 9:16
              </TabsTrigger>
              <TabsTrigger value="landscape" className="py-1.5 text-[11px] font-semibold">
                Wide 16:9
              </TabsTrigger>
            </TabsList>

            <TabsContent value="square" className="mt-0">
              <ProductPromoFlyerCard flyer={result.flyerPack.square} />
            </TabsContent>
            <TabsContent value="story" className="mt-0">
              <ProductPromoFlyerCard flyer={result.flyerPack.story} />
            </TabsContent>
            <TabsContent value="landscape" className="mt-0">
              <ProductPromoFlyerCard flyer={result.flyerPack.landscape} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
}
