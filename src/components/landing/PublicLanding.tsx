import PublicLayout from "@/components/layout/PublicLayout";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  ArrowRight, Zap, Megaphone, FileText, Mail, MessageSquare,
  Target, Calculator, Lightbulb, ShoppingBag, Globe, BarChart3,
  Shield, Clock, Star, Users, CheckCircle2, Sparkles, MousePointerClick,
  Compass, ListChecks, Wrench
} from "lucide-react";
import heroImg from "@/assets/hero-marketing.jpg";
import adNetworkImg from "@/assets/ad-network.jpg";
import heroPattern from "@/assets/hero-pattern.jpg";

const tools = [
  { icon: Megaphone, name: "Ad Copy Generator", desc: "Create high-converting ad copy for Facebook, Instagram, Google & more in seconds.", color: "bg-primary/10 text-primary" },
  { icon: FileText, name: "Proposal Writer", desc: "Generate professional client proposals that win contracts and close deals.", color: "bg-blue-500/10 text-blue-500" },
  { icon: Mail, name: "Email Marketing", desc: "Craft email campaigns with subject lines that boost open rates by 3x.", color: "bg-green-500/10 text-green-500" },
  { icon: MessageSquare, name: "Social Captions", desc: "Engaging captions for Instagram, Twitter, LinkedIn & TikTok.", color: "bg-purple-500/10 text-purple-500" },
  { icon: Target, name: "Strategy Planner", desc: "Complete marketing strategies with target audience analysis.", color: "bg-orange-500/10 text-orange-500" },
  { icon: Calculator, name: "Pricing Calculator", desc: "Know your worth with our free pricing calculator tool.", color: "bg-accent/10 text-accent", free: true },
  { icon: Lightbulb, name: "Business Ideas", desc: "AI-powered business idea generator tailored to your skills.", color: "bg-yellow-500/10 text-yellow-500" },
  { icon: ShoppingBag, name: "Sales Page Builder", desc: "High-converting sales pages with shareable unique links.", color: "bg-pink-500/10 text-pink-500" },
];

const stats = [
  { value: "10K+", label: "Generations" },
  { value: "2K+", label: "Active Users" },
  { value: "8", label: "AI Tools" },
  { value: "98%", label: "Satisfaction" },
];

const adBenefits = [
  { icon: Globe, title: "Global Reach", desc: "Your ad displayed across all HustlePro apps, partner sites, news blogs & WordPress sites." },
  { icon: BarChart3, title: "Real-Time Analytics", desc: "Track impressions, clicks and ROI with our built-in analytics dashboard." },
  { icon: Shield, title: "Brand Safe", desc: "All ads are reviewed by our team to ensure quality and brand safety." },
  { icon: Clock, title: "Flexible Duration", desc: "Choose from 1-day to 30-day campaigns. Pay with credits, no hidden fees." },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

export default function PublicLanding() {
  return (
    <PublicLayout>
      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden min-h-[90vh] flex items-center">
        <div className="absolute inset-0">
          <img src={heroPattern} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-secondary/95 via-secondary/80 to-secondary/40" />
        </div>
        {/* Animated particles */}
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 30 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute h-1 w-1 rounded-full bg-primary"
              style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
              animate={{ opacity: [0, 0.8, 0], scale: [0, 1.5, 0], y: [-20, -60] }}
              transition={{ duration: 3 + Math.random() * 4, repeat: Infinity, delay: Math.random() * 3 }}
            />
          ))}
        </div>

        <div className="container relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 py-20">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }} className="flex flex-col justify-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-2 text-sm text-primary-foreground/80 w-fit">
              <Zap className="h-4 w-4 text-accent" />
              Your AI Goal Coach — 5 Free Credits Daily
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold leading-tight text-primary-foreground mb-6">
              Tell Us Your Goal.
              <br />
              <span className="text-gradient-hero">We'll Build the Plan.</span>
            </h1>
            <p className="text-lg text-primary-foreground/70 mb-8 max-w-lg">
              Your AI coach turns any goal — get clients, sell a product, promote your brand — into a
              step-by-step plan and hands you the right tool at each step. No more staring at blank generators.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/auth">
                <Button variant="hero" size="lg" className="text-base shadow-lg shadow-primary/25">
                  Start My First Goal <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <a href="#tools">
                <Button variant="accent" size="lg" className="text-base">
                  Explore Tools
                </Button>
              </a>
            </div>
            {/* Stats row */}
            <div className="mt-12 grid grid-cols-4 gap-4">
              {stats.map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 + i * 0.1 }} className="text-center">
                  <div className="text-2xl font-display font-bold text-primary-foreground">{s.value}</div>
                  <div className="text-xs text-primary-foreground/50">{s.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.3 }} className="hidden lg:flex items-center justify-center">
            <div className="relative">
              <div className="absolute -inset-4 bg-primary/20 rounded-2xl blur-2xl" />
              <img src={heroImg} alt="HustlePro AI Dashboard" width={1280} height={720} className="relative rounded-2xl shadow-2xl border border-primary-foreground/10" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===== TRUSTED BY ===== */}
      <section className="py-8 border-b border-border bg-muted/30">
        <div className="container">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="flex flex-wrap items-center justify-center gap-8 text-muted-foreground">
            <span className="text-sm font-medium">Trusted by creators worldwide</span>
            <div className="flex gap-8 opacity-40">
              {["Freelancers", "Agencies", "Startups", "Side Hustlers", "Coaches"].map(t => (
                <span key={t} className="font-display font-semibold text-sm">{t}</span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="py-20 bg-muted/50">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-3">Goal → Plan → Execute</h2>
            <p className="text-muted-foreground">Your AI coach walks you from idea to income in 3 steps.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { step: "01", icon: Compass, title: "Pick Your Goal", desc: "Tell the coach what you want — clients, sales, launch, or promotion." },
              { step: "02", icon: ListChecks, title: "Get Your Plan", desc: "AI drops a daily action plan of 3-5 high-leverage tasks tied to your goal." },
              { step: "03", icon: Wrench, title: "Execute With the Right Tool", desc: "Each task opens the exact tool you need — no guessing, just doing." },
            ].map((s, i) => (
              <motion.div key={s.step} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }} className="text-center relative">
                <div className="text-6xl font-display font-bold text-primary/10 mb-2">{s.step}</div>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                  <s.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== TOOLS ===== */}
      <section id="tools" className="py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
              <Sparkles className="h-4 w-4" /> Coach-Unlocked Toolkit
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-3">Tools Your AI Coach Unlocks for You</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">You don't pick from a menu — your plan hands you the right tool at the right step. Here's what's in the kit.</p>
          </motion.div>

          <motion.div variants={container} initial="hidden" whileInView="show" viewport={{ once: true }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {tools.map((tool) => (
              <motion.div key={tool.name} variants={item} className="group relative rounded-xl border border-border bg-card p-6 card-hover cursor-pointer">
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${tool.color}`}>
                  <tool.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display font-semibold mb-2 group-hover:text-primary transition-colors">{tool.name}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{tool.desc}</p>
                {tool.free && (
                  <span className="mt-3 inline-block rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">FREE</span>
                )}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ===== GGD AD NETWORK ===== */}
      <section className="py-20 bg-secondary text-primary-foreground">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-sm font-medium text-accent mb-6">
                <MousePointerClick className="h-4 w-4" /> GGD Ad Network
              </span>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
                Advertise Your Brand
                <br />
                <span className="text-accent">Across Our Network</span>
              </h2>
              <p className="text-primary-foreground/70 mb-8 leading-relaxed">
                Create sponsored ad campaigns that display across all HustlePro applications,
                partner sites, news blogs and WordPress sites. Upload your banner, set your budget
                in credits, and reach thousands of potential customers.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {adBenefits.map((b, i) => (
                  <motion.div key={b.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                    className="flex gap-3 rounded-lg bg-primary-foreground/5 p-4">
                    <b.icon className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-sm mb-1">{b.title}</h4>
                      <p className="text-xs text-primary-foreground/60">{b.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/auth">
                  <Button variant="hero" size="lg">
                    Create Your Ad <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <div className="flex items-center gap-2 text-sm text-primary-foreground/50">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  Starting from 5 credits/day
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="hidden lg:block">
              <div className="relative">
                <div className="absolute -inset-4 bg-accent/10 rounded-2xl blur-2xl" />
                <img src={adNetworkImg} alt="GGD Ad Network" width={1280} height={720} loading="lazy" className="relative rounded-2xl shadow-2xl border border-primary-foreground/10" />
                <div className="absolute bottom-4 left-4 right-4 bg-secondary/90 backdrop-blur rounded-lg p-3 border border-primary-foreground/10">
                  <div className="flex items-center gap-2 text-xs text-primary-foreground/60">
                    <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                    GGD AD NETWORK — All ads include watermark
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===== FEATURES LIST ===== */}
      <section className="py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-3">Why HustlePro AI?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Built specifically for freelancers and small businesses who need professional results fast.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { icon: Zap, title: "Lightning Fast", desc: "Generate professional content in under 10 seconds. No more hours of writing." },
              { icon: Shield, title: "No Card Required", desc: "Start with 5 free daily credits. Upgrade only when you're ready." },
              { icon: Star, title: "Pro Quality", desc: "AI-powered content that reads like it was written by a marketing expert." },
              { icon: Globe, title: "GGD Ad Network", desc: "Advertise your brand across our entire network of apps and partner sites." },
              { icon: Users, title: "Vendor Marketplace", desc: "Buy credits from vendors or become one yourself and start earning." },
              { icon: CheckCircle2, title: "PWA Installable", desc: "Install as an app on your phone. Works offline and sends notifications." },
            ].map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="rounded-xl border border-border bg-card p-6 card-hover">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-display font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="py-20 bg-hero relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          {Array.from({ length: 15 }).map((_, i) => (
            <motion.div key={i} className="absolute h-1.5 w-1.5 rounded-full bg-primary-foreground"
              style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 2 + Math.random() * 2, repeat: Infinity }}
            />
          ))}
        </div>
        <div className="container relative z-10 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-primary-foreground mb-4">
              Ready to Supercharge Your Marketing?
            </h2>
            <p className="text-lg text-primary-foreground/70 mb-8 max-w-xl mx-auto">
              Join thousands of freelancers and entrepreneurs already using HustlePro AI to grow their business.
            </p>
            <Link to="/auth">
              <Button variant="hero" size="lg" className="text-base shadow-lg shadow-primary/25">
                Get Started Free <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </PublicLayout>
  );
}
