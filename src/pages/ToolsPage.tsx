import AppLayout from "@/components/layout/AppLayout";
import GGDAdBanner from "@/components/ads/GGDAdBanner";
import { Link } from "react-router-dom";
import {
  Megaphone, FileText, Mail, MessageSquare, Target,
  Calculator, Lightbulb, ShoppingBag, ArrowRight, Link as LinkIcon, Video, DollarSign, Palette, Receipt
} from "lucide-react";

const tools = [
  { icon: Megaphone, name: "Ad Copy Generator", desc: "Create high-converting ad copy for any platform", to: "/tools/ad-copy", color: "text-primary", credits: 1 },
  { icon: Palette, name: "Graphic Design Creator", desc: "AI designs your post + caption + ranking hashtags", to: "/tools/graphic-design", color: "text-pink-500", credits: 1 },
  { icon: FileText, name: "Proposal Writer", desc: "Professional client proposals in seconds", to: "/tools/proposal", color: "text-blue-500", credits: 1 },
  { icon: Mail, name: "Email Marketing", desc: "Generate email campaigns that convert", to: "/tools/email", color: "text-green-500", credits: 1 },
  { icon: MessageSquare, name: "Social Captions", desc: "Engaging captions for every platform", to: "/tools/captions", color: "text-purple-500", credits: 1 },
  { icon: Target, name: "Strategy Planner", desc: "Complete marketing strategies", to: "/tools/strategy", color: "text-orange-500", credits: 1 },
  { icon: Calculator, name: "Pricing Calculator", desc: "Know your worth", to: "/tools/pricing", color: "text-accent", credits: 0 },
  { icon: Lightbulb, name: "Business Ideas", desc: "AI-powered business idea generator", to: "/tools/business-ideas", color: "text-yellow-500", credits: 1 },
  { icon: ShoppingBag, name: "Sales Page Builder", desc: "High-converting sales pages", to: "/tools/sales-page", color: "text-pink-500", credits: 1 },
  { icon: Video, name: "Video Script Generator", desc: "Scene-by-scene scripts for AI video tools", to: "/tools/video-script", color: "text-red-500", credits: 1 },
  { icon: DollarSign, name: "Online Money Guide", desc: "Discover how to monetize any skill or idea", to: "/tools/money-guide", color: "text-green-600", credits: 1 },
  { icon: Receipt, name: "Invoice Generator", desc: "Bill clients, track payments, chase overdue invoices", to: "/tools/invoice", color: "text-emerald-500", credits: 1 },
  { icon: LinkIcon, name: "Link Tree Creator", desc: "Build your link-in-bio page with templates", to: "/tools/linktree", color: "text-primary", credits: 0 },
];

export default function ToolsPage() {
  return (
    <AppLayout>
      <div className="container py-8">
        <h1 className="text-3xl font-display font-bold mb-2">All Tools</h1>
        <p className="text-muted-foreground mb-8">Choose a tool to start creating</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tools.map((tool) => (
            <Link key={tool.to} to={tool.to} className="group block rounded-lg border border-border bg-card p-6 card-hover">
              <tool.icon className={`h-10 w-10 mb-4 ${tool.color}`} />
              <h3 className="font-display font-semibold text-lg mb-1 group-hover:text-primary transition-colors flex items-center gap-2">
                {tool.name} <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
              </h3>
              <p className="text-sm text-muted-foreground mb-2">{tool.desc}</p>
              <span className={`text-xs font-medium ${tool.credits === 0 ? "text-accent" : "text-muted-foreground"}`}>
                {tool.credits === 0 ? "FREE" : `${tool.credits} credit per use`}
              </span>
            </Link>
          ))}
        </div>
        <GGDAdBanner className="mt-6" />
      </div>
    </AppLayout>
  );
}
