import { motion } from "framer-motion";
import { UserPlus, Target, ListChecks, Rocket, Sparkles, Store, CreditCard } from "lucide-react";

const steps = [
  { icon: UserPlus, title: "Sign Up & Onboard", desc: "Tell our AI coach your goal, niche, and budget — takes under a minute." },
  { icon: Target, title: "Get Your Daily Plan", desc: "The Execution Engine drops 3-5 high-leverage tasks on your dashboard every morning." },
  { icon: ListChecks, title: "Execute With AI Tools", desc: "Build sales pages, design creatives, write ad copy, and launch — all from one place." },
  { icon: Rocket, title: "Track & Earn", desc: "Log results, hit weekly challenges, climb the leaderboard, and grow your hustle." },
];

const benefits = [
  "AI execution coach — not just another generator",
  "Daily action plan tied to your real goals",
  "Sales page builder with AI-designed creatives",
  "Graphic & social content generator (Nano Banana)",
  "Linktree, business directory & community feed",
  "5 free credits daily — install as a mobile app",
];

export default function QuickGuide() {
  return (
    <section id="quick-guide" className="py-16 bg-muted/50">
      <div className="container">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-display font-bold mb-2">How It Works</h2>
          <p className="text-muted-foreground">From signup to your first sale in 4 steps</p>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <step.icon className="h-8 w-8 text-primary" />
              </div>
              <div className="mb-1 text-sm font-medium text-primary">Step {i + 1}</div>
              <h3 className="font-display font-semibold text-lg mb-1">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          <div>
            <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent" /> What You Get
            </h3>
            <ul className="space-y-2">
              {benefits.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
              <Store className="h-5 w-5 text-accent" /> Become a Vendor
            </h3>
            <p className="text-sm text-muted-foreground mb-3">
              Upgrade to vendor status and sell credits to other hustlers. Set your own prices,
              build a 5-star reputation, and chat with buyers directly inside the platform.
            </p>
            <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2 mt-6">
              <CreditCard className="h-5 w-5 text-accent" /> Credits, Simply
            </h3>
            <p className="text-sm text-muted-foreground">
              You get 5 free credits every day. Each AI action costs 1 credit (premium creatives cost more).
              Run out? You'll be prompted to chat a vendor — no card, no hassle.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
