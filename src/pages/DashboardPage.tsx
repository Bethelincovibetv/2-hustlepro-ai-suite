import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Megaphone, FileText, Mail,
  TrendingUp, BookOpen, ShoppingCart, Globe,
  Users, Package, Rocket, FlaskConical, CheckCircle2, Send, DollarSign,
  Sparkles, ChevronRight, Wallet, Palette, ShoppingBag, MousePointerClick, ArrowRight, Target
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import DashboardSlider from "@/components/dashboard/DashboardSlider";
import DailyHustleTip from "@/components/dashboard/DailyHustleTip";
import GGDAdBanner from "@/components/ads/GGDAdBanner";
import ExecutionEngine from "@/components/dashboard/ExecutionEngine";
import { Icon3D } from "@/components/brand/Icon3D";
import type { Icon3DTone } from "@/lib/iconThemes";
import { useState } from "react";

const goals: Array<{
  icon: any;
  title: string;
  desc: string;
  to: string;
  color: string;
  tone: Icon3DTone;
}> = [
  {
    icon: Users,
    title: "Get Clients",
    desc: "Find and close paying customers for your service.",
    to: "/tools/proposal",
    color: "from-rose-500/12 via-card to-card border-rose-500/20",
    tone: "primary",
  },
  {
    icon: Package,
    title: "Sell a Product",
    desc: "Launch a sales page and start collecting orders.",
    to: "/tools/sales-page",
    color: "from-amber-500/12 via-card to-card border-amber-500/20",
    tone: "amber",
  },
  {
    icon: Rocket,
    title: "Promote My Business",
    desc: "Run ads and reach thousands across the network.",
    to: "/ads/create",
    color: "from-blue-500/12 via-card to-card border-blue-500/20",
    tone: "blue",
  },
  {
    icon: FlaskConical,
    title: "Test a Business Idea",
    desc: "Validate ideas with AI-powered market research.",
    to: "/tools/business-ideas",
    color: "from-purple-500/12 via-card to-card border-purple-500/20",
    tone: "purple",
  },
];

const supportTools: Array<{ icon: any; name: string; to: string; tone: Icon3DTone }> = [
  { icon: Megaphone, name: "Ad Copy", to: "/tools/ad-copy", tone: "primary" },
  { icon: Palette, name: "Graphic Design", to: "/tools/graphic-design", tone: "pink" },
  { icon: FileText, name: "Proposal", to: "/tools/proposal", tone: "blue" },
  { icon: Mail, name: "Email Marketing", to: "/tools/email", tone: "emerald" },
  { icon: ShoppingBag, name: "Sales Page", to: "/tools/sales-page", tone: "orange" },
];

const nextActions: Array<{
  icon: any;
  title: string;
  desc: string;
  to: string;
  cta: string;
  tone: Icon3DTone;
}> = [
  { icon: Send, title: "Send 10 more messages", desc: "Reach out to warm leads today.", to: "/tools/email", cta: "Open Email", tone: "emerald" },
  { icon: Megaphone, title: "Post your ad now", desc: "Your draft is ready to go live.", to: "/ads/create", cta: "Launch Ad", tone: "orange" },
  { icon: DollarSign, title: "Adjust your price", desc: "Optimize your pricing for conversions.", to: "/tools/pricing", cta: "Recalculate", tone: "amber" },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export default function DashboardPage() {
  const { profile, credits } = useAuth();
  const [budget, setBudget] = useState("10");

  return (
    <AppLayout>
      <div className="container max-w-6xl py-5 sm:py-6 space-y-7">
        <DashboardSlider />

        {/* ===== HERO ===== */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-secondary via-secondary to-primary/35 p-6 sm:p-9 shadow-[0_16px_40px_-14px_rgba(15,23,42,0.45)]"
        >
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-400/25 px-3 py-1 text-xs font-semibold text-amber-300 mb-4">
              <Sparkles className="h-3.5 w-3.5" /> Welcome back, {profile?.display_name || "Hustler"}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold leading-tight text-primary-foreground mb-3">
              Execute.
              <br />
              <span className="text-accent">Don&apos;t just generate.</span>
            </h1>
            <p className="text-primary-foreground/80 mb-6 text-sm sm:text-base max-w-xl">
              Your AI business coach gives you daily tasks, tracks real results, and tells you the next move that makes money — not more content.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/ai">
                <Button variant="accent" size="lg" className="font-bold gap-2 rounded-2xl shadow-[0_4px_0_0_rgb(180,83,9),0_10px_24px_-4px_rgba(245,158,11,0.4)] active:translate-y-0.5 active:shadow-none transition-all">
                  <Sparkles className="h-4 w-4" /> Open AI Executive <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#goals">
                <Button variant="outline" size="lg" className="font-semibold rounded-2xl bg-white/10 hover:bg-white/20 text-white border-white/20">
                  Explore Goals
                </Button>
              </a>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/30 blur-3xl" />
        </motion.section>

        {/* ===== DAILY HUSTLE TIP ===== */}
        <DailyHustleTip />

        {/* ===== EXECUTION ENGINE — Today's Tasks + Result Tracker + AI Feedback ===== */}
        <section id="today">
          <ExecutionEngine />
        </section>

        {/* ===== GOAL SELECTION ===== */}
        <section id="goals">
          <div className="mb-4">
            <h2 className="font-display font-bold text-xl mb-1">What&apos;s your goal today?</h2>
            <p className="text-sm text-muted-foreground">Pick one and we&apos;ll guide you step-by-step.</p>
          </div>
          <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {goals.map((g) => (
              <motion.div key={g.title} variants={item}>
                <Link
                  to={g.to}
                  className={`group relative block overflow-hidden rounded-2xl border bg-gradient-to-br ${g.color} p-5 shadow-[0_6px_20px_-8px_rgba(0,0,0,0.12)] hover:shadow-[0_14px_28px_-10px_rgba(0,0,0,0.2)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99]`}
                >
                  <div className="flex items-start justify-between mb-3.5">
                    <Icon3D icon={g.icon} tone={g.tone} size="lg" active className="group-hover:scale-105" />
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 group-hover:text-primary transition-all" />
                  </div>
                  <h3 className="font-display font-bold text-base mb-1">{g.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{g.desc}</p>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { n: "1", title: "Pick a Goal", desc: "Choose what you want to achieve.", icon: Target, tone: "primary" as Icon3DTone },
              { n: "2", title: "Get a Plan", desc: "AI builds your action roadmap.", icon: Sparkles, tone: "purple" as Icon3DTone },
              { n: "3", title: "Execute & Track", desc: "Run it. Measure real results.", icon: TrendingUp, tone: "emerald" as Icon3DTone },
            ].map((s) => (
              <div key={s.n} className="rounded-2xl border border-border bg-card p-4 flex items-start gap-3 shadow-xs">
                <Icon3D icon={s.icon} tone={s.tone} size="md" active />
                <div>
                  <h4 className="font-semibold text-sm mb-0.5">{s.n}. {s.title}</h4>
                  <p className="text-xs text-muted-foreground">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ===== LIVE PROGRESS DASHBOARD ===== */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-xl">Today&apos;s Progress</h2>
              <p className="text-sm text-muted-foreground">Your activity overview</p>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { icon: CheckCircle2, label: "Tasks Completed", value: "0", tone: "emerald" as Icon3DTone },
              { icon: Send, label: "Messages Sent", value: "0", tone: "blue" as Icon3DTone },
              { icon: Megaphone, label: "Ads Running", value: "0", tone: "amber" as Icon3DTone },
              { icon: DollarSign, label: "Revenue", value: "$0", tone: "primary" as Icon3DTone },
            ].map((m) => (
              <Card key={m.label} className="rounded-2xl shadow-xs">
                <CardContent className="p-4">
                  <div className="mb-3">
                    <Icon3D icon={m.icon} tone={m.tone} size="md" active />
                  </div>
                  <div className="text-2xl font-display font-bold">{m.value}</div>
                  <div className="text-xs text-muted-foreground">{m.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Credits + daily progress */}
          <Card className="mt-3 rounded-2xl shadow-xs">
            <CardContent className="p-4 flex items-center gap-4">
              <Icon3D icon={Wallet} tone="amber" size="lg" active />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium">Available credits</span>
                  <span className="text-sm font-display font-bold">{credits}</span>
                </div>
                <Progress value={Math.min(100, ((credits ?? 0) / 5) * 100)} className="h-2.5" />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* ===== ACTION CENTER ===== */}
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="font-display font-bold text-xl">Action Center</h2>
              <p className="text-sm text-muted-foreground">Your next best moves</p>
            </div>
          </div>
          <div className="space-y-2.5">
            {nextActions.map((a) => (
              <Link
                key={a.title}
                to={a.to}
                className="group flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3.5 shadow-xs hover:shadow-md transition-all active:scale-[0.99]"
              >
                <Icon3D icon={a.icon} tone={a.tone} size="md" active className="group-hover:scale-105" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{a.title}</div>
                  <div className="text-xs text-muted-foreground truncate">{a.desc}</div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-xl bg-muted px-3 py-1.5 text-xs font-semibold text-foreground group-hover:bg-primary group-hover:text-white transition-colors shrink-0 whitespace-nowrap">
                  {a.cta} <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ===== AD NETWORK — BOOST YOUR REACH ===== */}
        <section>
          <Card className="overflow-hidden rounded-2xl border-accent/25 bg-gradient-to-br from-accent/8 to-transparent shadow-xs">
            <CardContent className="p-5">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent mb-2">
                    <Rocket className="h-3 w-3" /> Boost Your Reach
                  </span>
                  <h2 className="font-display font-bold text-lg">Launch a campaign in seconds</h2>
                  <p className="text-xs text-muted-foreground">Set a budget, upload a banner, go live across the GGD network.</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">credits</span>
                  <Input
                    type="number"
                    min="1"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="Budget"
                    className="pl-16 h-11 rounded-xl"
                  />
                </div>
                <Link to={`/ads/create?budget=${budget}`}>
                  <Button variant="accent" className="w-full sm:w-auto h-11 rounded-xl font-bold shadow-[0_3px_0_0_rgb(180,83,9)] active:translate-y-0.5 active:shadow-none">
                    Launch Campaign <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Sponsored slot */}
        <GGDAdBanner />

        {/* ===== MARKETPLACE — SELL YOUR PRODUCT ===== */}
        <section>
          <Card className="overflow-hidden rounded-2xl border-primary/20 bg-gradient-to-br from-primary/5 to-transparent shadow-xs">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <Icon3D icon={ShoppingCart} tone="pink" size="lg" active />
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">Sell Your Product</span>
                  <h2 className="font-display font-bold text-lg">List your product and promote it instantly</h2>
                  <p className="text-xs text-muted-foreground">Reach buyers in the marketplace and run ads in one click.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link to="/store"><Button variant="outline" size="sm" className="rounded-xl h-10">Browse</Button></Link>
                <Link to="/store/manage"><Button variant="default" size="sm" className="rounded-xl h-10">Manage Offer <ArrowRight className="ml-1 h-3 w-3" /></Button></Link>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* ===== SUPPORT TOOLS ===== */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-xl">Support Tools</h2>
              <p className="text-sm text-muted-foreground">Use these to execute your goal faster</p>
            </div>
            <Link to="/tools" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1 whitespace-nowrap">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {supportTools.map((tool) => (
              <motion.div key={tool.name} variants={item}>
                <Link to={tool.to} className="group flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-card p-4 shadow-xs hover:shadow-md transition-all text-center active:scale-[0.98]">
                  <Icon3D icon={tool.icon} tone={tool.tone} size="lg" active className="group-hover:scale-105" />
                  <span className="text-sm font-semibold group-hover:text-primary transition-colors">{tool.name}</span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ===== QUICK NAV ===== */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link to="/community" className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs hover:shadow-md transition-all active:scale-[0.98]">
            <Icon3D icon={Globe} tone="emerald" size="md" active className="group-hover:scale-105" />
            <span className="text-sm font-semibold">Community</span>
          </Link>
          <Link to="/store" className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs hover:shadow-md transition-all active:scale-[0.98]">
            <Icon3D icon={ShoppingBag} tone="pink" size="md" active className="group-hover:scale-105" />
            <span className="text-sm font-semibold">Marketplace</span>
          </Link>
          <Link to="/ads" className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs hover:shadow-md transition-all active:scale-[0.98]">
            <Icon3D icon={MousePointerClick} tone="orange" size="md" active className="group-hover:scale-105" />
            <span className="text-sm font-semibold">My Ads</span>
          </Link>
          <Link to="/docs" className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs hover:shadow-md transition-all active:scale-[0.98]">
            <Icon3D icon={BookOpen} tone="cyan" size="md" active className="group-hover:scale-105" />
            <span className="text-sm font-semibold">Guide</span>
          </Link>
        </section>
      </div>
    </AppLayout>
  );
}
