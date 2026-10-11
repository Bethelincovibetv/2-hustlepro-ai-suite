import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ExecutionResult } from "@/lib/executiveAgentEngine";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProductPromoFlyerCard from "@/components/flyer/ProductPromoFlyerCard";
import {
  CheckCircle2, ExternalLink, Wrench, Sparkles, Layers,
  ShoppingBag, Eye, Download, Share2, Copy, Check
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
    <div className="mt-4 rounded-2xl border-2 border-emerald-500/40 bg-gradient-to-br from-card via-card to-emerald-500/5 p-4 sm:p-5 shadow-2xl backdrop-blur-md">
      {/* Success Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/80">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-500 shadow-xs">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                Plan Executed Successfully
              </span>
              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-500 border-emerald-500/30">
                Live & In Store
              </Badge>
            </div>
            <h4 className="text-sm font-bold text-foreground">{result.productTitle}</h4>
          </div>
        </div>

        <div className="text-xs font-semibold text-muted-foreground">
          ${result.priceUsd} / ₦{result.priceNgn.toLocaleString()}
        </div>
      </div>

      <p className="my-3 text-xs text-muted-foreground leading-relaxed">
        {result.summary}
      </p>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-3">
        <Button
          size="sm"
          variant="default"
          asChild
          className="font-bold text-xs gap-1.5 shadow-md bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <Link to={result.liveSalesPageUrl} target="_blank" rel="noopener noreferrer">
            <Eye className="h-4 w-4" />
            <span>View Live Sales Page</span>
            <ExternalLink className="h-3 w-3 ml-auto opacity-70" />
          </Link>
        </Button>

        <Button
          size="sm"
          variant="outline"
          asChild
          className="font-semibold text-xs gap-1.5 border-border hover:border-primary/50"
        >
          <Link to={result.builderUrl}>
            <Wrench className="h-4 w-4 text-primary" />
            <span>Customize in Funnel Builder</span>
          </Link>
        </Button>
      </div>

      {/* URL Share Bar */}
      <div className="flex items-center gap-2 p-2 rounded-xl bg-muted/60 border border-border my-3">
        <span className="text-[11px] font-mono text-muted-foreground truncate flex-1 pl-1">
          {fullUrl}
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={copyUrl}
          className="h-7 px-2.5 text-xs font-semibold shrink-0 gap-1"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "Copied" : "Copy Link"}</span>
        </Button>
      </div>

      {/* Embedded Pexels Multi-Format Promotional Flyers */}
      {result.flyerPack && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Generated Pexels Commercial Promotional Flyers
            </p>
            <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
              3 Formats Ready
            </Badge>
          </div>

          <Tabs
            value={activeFlyerTab}
            onValueChange={(v) => setActiveFlyerTab(v as any)}
            className="w-full"
          >
            <TabsList className="grid grid-cols-3 h-8 bg-muted/70 p-0.5 rounded-lg mb-3">
              <TabsTrigger value="square" className="text-[11px] py-1 font-semibold">
                Square (1:1)
              </TabsTrigger>
              <TabsTrigger value="story" className="text-[11px] py-1 font-semibold">
                Story (9:16)
              </TabsTrigger>
              <TabsTrigger value="landscape" className="text-[11px] py-1 font-semibold">
                Landscape (16:9)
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
