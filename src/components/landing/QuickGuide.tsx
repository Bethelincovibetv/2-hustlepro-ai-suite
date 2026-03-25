import { motion } from "framer-motion";
import { UserPlus, Zap, Sparkles, Store, CreditCard } from "lucide-react";

const steps = [
  { icon: UserPlus, title: "Sign Up Free", desc: "Create your account in seconds" },
  { icon: Zap, title: "Get Daily Credits", desc: "5 free credits every day to generate content" },
  { icon: Sparkles, title: "Generate Content", desc: "Use any AI tool — each generation costs 1 credit" },
];

const benefits = [
  "Professional results in seconds",
  "Free daily credits — no credit card needed",
  "Install as an app on your phone",
  "8 powerful AI tools at your fingertips",
  "Shareable sales pages with unique links",
  "Become a credit vendor and earn",
];

export default function QuickGuide() {
  return (
    <section id="quick-guide" className="py-16 bg-muted/50">
      <div className="container">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-display font-bold mb-2">Quick Guide</h2>
          <p className="text-muted-foreground">Get started in 3 simple steps</p>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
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
              <Sparkles className="h-5 w-5 text-accent" /> Benefits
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
              Sell credits to other users and earn money. Set your own prices,
              build your reputation with ratings, and manage customers through built-in chat.
            </p>
            <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2 mt-6">
              <CreditCard className="h-5 w-5 text-accent" /> Credit System
            </h3>
            <p className="text-sm text-muted-foreground">
              Each AI generation costs 1 credit. You get 5 free credits daily.
              Need more? Purchase from credit vendors or upgrade your account.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
