import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Zap, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function HeroSection() {
  return (
    <section className="bg-hero relative overflow-hidden py-20 md:py-28">
      {/* Animated background dots */}
      <div className="absolute inset-0 opacity-10">
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-1 w-1 rounded-full bg-primary-foreground"
            style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
            animate={{ opacity: [0.2, 1, 0.2], scale: [1, 1.5, 1] }}
            transition={{ duration: 2 + Math.random() * 3, repeat: Infinity, delay: Math.random() * 2 }}
          />
        ))}
      </div>

      <div className="container relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm text-primary-foreground/80">
            <Zap className="h-4 w-4 text-accent" />
            Execution-First AI Platform
          </div>
          <h1 className="text-gradient-hero text-4xl font-display font-bold leading-tight md:text-6xl lg:text-7xl mb-4">
            Don't Just Generate.
            <br />
            Execute & Earn.
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-primary-foreground/70 mb-8">
            Your AI execution coach for hustlers. We hand you daily tasks, build your sales pages,
            design your creatives, and walk you step-by-step from idea to first naira — every single day.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/auth">
              <Button variant="hero" size="lg" className="text-base">
                Start Executing <ArrowRight className="ml-1 h-5 w-5" />
              </Button>
            </Link>
            <a href="#quick-guide">
              <Button variant="outline" size="lg" className="border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/10 text-base">
                How It Works
              </Button>
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
