import AppLayout from "@/components/layout/AppLayout";
import GGDAdBanner from "@/components/ads/GGDAdBanner";
import { Link } from "react-router-dom";
import {
  Megaphone, FileText, Mail, MessageSquare, Target,
  Calculator, Lightbulb, ShoppingBag, ArrowRight, Link as LinkIcon, Video, DollarSign, Palette, Receipt
} from "lucide-react";
import { Icon3D } from "@/components/brand/Icon3D";
import type { Icon3DTone } from "@/lib/iconThemes";

const tools: Array<{ icon: any; name: string; desc: string; to: string; tone: Icon3DTone; credits: number }> = [
  { icon: Megaphone, name: "Ad Copy Generator", desc: "Create high-converting ad copy for any platform", to: "/tools/ad-copy", tone: "primary", credits: 1 },
  { icon: Palette, name: "Graphic Design Creator", desc: "AI designs your post + caption + ranking hashtags", to: "/tools/graphic-design", tone: "pink", credits: 1 },
  { icon: FileText, name: "Proposal Writer", desc: "Professional client proposals in seconds", to: "/tools/proposal", tone: "blue", credits: 1 },
  { icon: Mail, name: "Email Marketing", desc: "Generate email campaigns that convert", to: "/tools/email", tone: "emerald", credits: 1 },
  { icon: MessageSquare, name: "Social Captions", desc: "Engaging captions for every platform", to: "/tools/captions", tone: "purple", credits: 1 },
  { icon: Target, name: "Strategy Planner", desc: "Complete marketing strategies", to: "/tools/strategy", tone: "orange", credits: 1 },
  { icon: Calculator, name: "Pricing Calculator", desc: "Know your worth", to: "/tools/pricing", tone: "amber", credits: 0 },
  { icon: Lightbulb, name: "Business Ideas", desc: "AI-powered business idea generator", to: "/tools/business-ideas", tone: "amber", credits: 1 },
  { icon: ShoppingBag, name: "Sales Page Builder", desc: "High-converting sales pages", to: "/tools/sales-page", tone: "pink", credits: 1 },
  { icon: Video, name: "Video Script Generator", desc: "Scene-by-scene scripts for AI video tools", to: "/tools/video-script", tone: "primary", credits: 1 },
  { icon: DollarSign, name: "Online Money Guide", desc: "Discover how to monetize any skill or idea", to: "/tools/money-guide", tone: "emerald", credits: 1 },
  { icon: Receipt, name: "Invoice Generator", desc: "Bill clients, track payments, chase overdue invoices", to: "/tools/invoice", tone: "emerald", credits: 1 },
  { icon: LinkIcon, name: "Link Tree Creator", desc: "Build your link-in-bio page with templates", to: "/tools/linktree", tone: "cyan", credits: 0 },
];

export default function ToolsPage() {
  return (
    <AppLayout>
      <div className="container max-w-6xl py-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-display font-bold mb-1">All Tools</h1>
          <p className="text-sm text-muted-foreground">Choose a tool to start creating</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tools.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.99]"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <Icon3D icon={tool.icon} tone={tool.tone} size="lg" active className="group-hover:scale-105" />
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      tool.credits === 0
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {tool.credits === 0 ? "FREE" : `${tool.credits} credit`}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg mb-1 group-hover:text-primary transition-colors flex items-center gap-2">
                  <span>{tool.name}</span>
                  <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{tool.desc}</p>
              </div>
            </Link>
          ))}
        </div>
        <GGDAdBanner className="mt-6" />
      </div>
    </AppLayout>
  );
}
