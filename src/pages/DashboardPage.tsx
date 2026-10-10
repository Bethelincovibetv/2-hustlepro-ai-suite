import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Zap, Megaphone, FileText, Mail, MessageSquare,
  Target, Calculator, Lightbulb, ShoppingBag, ArrowRight,
  MousePointerClick, TrendingUp, Building2, BookOpen, ShoppingCart, Globe,
  Users, Package, Rocket, FlaskConical, CheckCircle2, Send, DollarSign,
  Sparkles, ChevronRight, Wallet
  ,Palette
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import DashboardSlider from "@/components/dashboard/DashboardSlider";
import DailyHustleTip from "@/components/dashboard/DailyHustleTip";
import GGDAdBanner from "@/components/ads/GGDAdBanner";
import ExecutionEngine from "@/components/dashboard/ExecutionEngine";
import { useState } from "react";

const goals = [
  {
    icon: Users, title: "Get Clients",
    desc: "Find and close paying customers for your service.",
    to: "/tools/proposal",
    color: "from-primary/20 to-primary/5",
    iconColor: "text-primary",
  },
  {
    icon: Package, title: "Sell a Product",
    desc: "Launch a sales page and start collecting orders.",
    to: "/tools/sales-page",
    color: "from-accent/20 to-accent/5",
    iconColor: "text-accent",
  },
  {
    icon: Rocket, title: "Promote My Business",
    desc: "Run ads and reach thousands across the network.",
    to: "/ads/create",
    color: "from-blue-500/20 to-blue-500/5",
    iconColor: "text-blue-500",
  },
  {
    icon: FlaskConical, title: "Test a Business Idea",
    desc: "Validate ideas with AI-powered market research.",
    to: "/tools/business-ideas",
    color: "from-purple-500/20 to-purple-500/5",
    iconColor: "text-purple-500",
  },
];

const supportTools = [
  { icon: Megaphone, name: "Ad Copy", to: "/tools/ad-copy", color: "bg-primary/10 text-primary" },
  { icon: Palette, name: "Graphic Design", to: "/tools/graphic-design", color: "bg-pink-500/10 text-pink-500" },
  { icon: FileText, name: "Proposal", to: "/tools/proposal", color: "bg-blue-500/10 text-blue-500" },
  { icon: Mail, name: "Email Marketing", to: "/tools/email", color: "bg-green-500/10 text-green-500" },
  { icon: ShoppingBag, name: "Sales Page", to: "/tools/sales-page", color: "bg-pink-500/10 text-pink-500" },
];

const nextActions = [
  { icon: Send, title: "Send 10 more messages", desc: "Reach out to warm leads today.", to: "/tools/email", cta: "Open Email Tool" },
  { icon: Megaphone, title: "Post your ad now", desc: "Your draft is ready to go live.", to: "/ads/create", cta: "Launch Ad" },
  { icon: DollarSign, title: "Adjust your price", desc: "Optimize your pricing for conversions.", to: "/tools/pricing", cta: "Recalculate" },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

export default function DashboardPage() {
  const { profile, credits } = useAuth();
  const [budget, setBudget] = useState("10");

  return (
    <AppLayout>
      <div className="container py-6 space-y-8">
        <DashboardSlider />

        {/* ===== HERO ===== */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-secondary via-secondary to-primary/30 p-6 sm:p-10"
        >
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent mb-4">
              <Sparkles className="h-3 w-3" /> Welcome back, {profile?.display_name || "Hustler"}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold leading-tight text-primary-foreground mb-3">
              Execute.
              <br />
              <span className="text-accent">Don't just generate.</span>
            </h1>
            <p className="text-primary-foreground/80 mb-6 text-sm sm:text-base">
              Your AI business coach gives you daily tasks, tracks real results, and tells you the next move that makes money — not more content.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/autonomous-agent">
                <Button variant="accent" size="lg" className="font-semibold gap-2 shadow-lg shadow-accent/25">
                  <Sparkles className="h-4 w-4" /> Open Autonomous AI Agent <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#goals">
                <Button variant="outline" size="lg" className="font-semibold bg-white/10 hover:bg-white/20 text-white border-white/20">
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
            <h2 className="font-display font-bold text-xl mb-1">What's your goal today?</h2>
            <p className="text-sm text-muted-foreground">Pick one and we'll guide you step-by-step.</p>
          </div>
          <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {goals.map((g) => (
              <motion.div key={g.title} variants={item}>
                <Link
                  to={g.to}
                  className={`group relative block overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${g.color} p-5 card-hover`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-card shadow-sm ${g.iconColor}`}>
                      <g.icon className="h-6 w-6" />
                    </div>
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
              { n: "1", title: "Pick a Goal", desc: "Choose what you want to achieve.", icon: Target },
              { n: "2", title: "Get a Plan", desc: "AI builds your action roadmap.", icon: Sparkles },
              { n: "3", title: "Execute & Track", desc: "Run it. Measure real results.", icon: TrendingUp },
            ].map((s) => (
              <div key={s.n} className="rounded-xl border border-border bg-card p-4 flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary font-display font-bold text-sm shrink-0">
                  {s.n}
                </div>
                <div>
                  <h4 className="font-semibold text-sm mb-0.5">{s.title}</h4>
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
              <h2 className="font-display font-bold text-xl">Live Progress</h2>
              <p className="text-sm text-muted-foreground">Your activity today</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" /> Live
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { icon: CheckCircle2, label: "Tasks Completed", value: "0", color: "text-green-500", bg: "bg-green-500/10" },
              { icon: Send, label: "Messages Sent", value: "0", color: "text-blue-500", bg: "bg-blue-500/10" },
              { icon: Megaphone, label: "Ads Running", value: "0", color: "text-accent", bg: "bg-accent/10" },
              { icon: DollarSign, label: "Revenue", value: "$0", color: "text-primary", bg: "bg-primary/10" },
            ].map((m) => (
              <Card key={m.label}>
                <CardContent className="p-4">
                  <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${m.bg} ${m.color}`}>
                    <m.icon className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-display font-bold">{m.value}</div>
                  <div className="text-xs text-muted-foreground">{m.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Credits + daily progress */}
          <Card className="mt-3">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent shrink-0">
                <Wallet className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium">Daily credits</span>
                  <span className="text-sm font-display font-bold">{credits}</span>
                </div>
                <Progress value={Math.min(100, ((credits ?? 0) / 5) * 100)} className="h-2" />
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
          <div className="space-y-2">
            {nextActions.map((a) => (
              <Link
                key={a.title}
                to={a.to}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 card-hover"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <a.icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{a.title}</div>
                  <div className="text-xs text-muted-foreground truncate">{a.desc}</div>
                </div>
                <Button size="sm" variant="ghost" className="shrink-0">
                  {a.cta} <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </Link>
            ))}
          </div>
        </section>

        {/* ===== AD NETWORK — BOOST YOUR REACH ===== */}
        <section>
          <Card className="overflow-hidden border-accent/20 bg-gradient-to-br from-accent/5 to-transparent">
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
                    className="pl-16"
                  />
                </div>
                <Link to={`/ads/create?budget=${budget}`}>
                  <Button variant="accent" className="w-full sm:w-auto">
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
          <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                  <ShoppingCart className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">Sell Your Product</span>
                  <h2 className="font-display font-bold text-lg">List your product and promote it instantly</h2>
                  <p className="text-xs text-muted-foreground">Reach buyers in the marketplace and run ads in one click.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link to="/store"><Button variant="outline" size="sm">Browse</Button></Link>
                <Link to="/businesses"><Button variant="default" size="sm">List Now <ArrowRight className="ml-1 h-3 w-3" /></Button></Link>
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
            <Link to="/tools" className="text-sm text-primary hover:underline flex items-center gap-1">
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {supportTools.map((tool) => (
              <motion.div key={tool.name} variants={item}>
                <Link to={tool.to} className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 card-hover text-center">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tool.color}`}>
                    <tool.icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-medium group-hover:text-primary transition-colors">{tool.name}</span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ===== QUICK NAV ===== */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link to="/community" className="flex items-center gap-2 rounded-xl border border-border bg-card p-3 card-hover">
            <Globe className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Community</span>
          </Link>
          <Link to="/businesses" className="flex items-center gap-2 rounded-xl border border-border bg-card p-3 card-hover">
            <Building2 className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Businesses</span>
          </Link>
          <Link to="/ads" className="flex items-center gap-2 rounded-xl border border-border bg-card p-3 card-hover">
            <MousePointerClick className="h-5 w-5 text-accent" />
            <span className="text-sm font-medium">My Ads</span>
          </Link>
          <Link to="/docs" className="flex items-center gap-2 rounded-xl border border-border bg-card p-3 card-hover">
            <BookOpen className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Guide</span>
          </Link>
        </section>
      </div>
    </AppLayout>
  );
}
