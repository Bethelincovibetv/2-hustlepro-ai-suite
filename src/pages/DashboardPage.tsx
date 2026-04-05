import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Zap, Megaphone, FileText, Mail, MessageSquare,
  Target, Calculator, Lightbulb, ShoppingBag, ArrowRight,
  MousePointerClick, TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import DashboardSlider from "@/components/dashboard/DashboardSlider";
import GGDAdBanner from "@/components/ads/GGDAdBanner";

const tools = [
  { icon: Megaphone, name: "Ad Copy", to: "/tools/ad-copy", color: "bg-primary/10 text-primary" },
  { icon: FileText, name: "Proposal", to: "/tools/proposal", color: "bg-blue-500/10 text-blue-500" },
  { icon: Mail, name: "Email", to: "/tools/email", color: "bg-green-500/10 text-green-500" },
  { icon: MessageSquare, name: "Captions", to: "/tools/captions", color: "bg-purple-500/10 text-purple-500" },
  { icon: Target, name: "Strategy", to: "/tools/strategy", color: "bg-orange-500/10 text-orange-500" },
  { icon: Calculator, name: "Pricing", to: "/tools/pricing", color: "bg-accent/10 text-accent", free: true },
  { icon: Lightbulb, name: "Ideas", to: "/tools/business-ideas", color: "bg-yellow-500/10 text-yellow-500" },
  { icon: ShoppingBag, name: "Sales Page", to: "/tools/sales-page", color: "bg-pink-500/10 text-pink-500" },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

export default function DashboardPage() {
  const { profile, credits } = useAuth();

  return (
    <AppLayout>
      <div className="container py-6">
        {/* Slider */}
        <DashboardSlider />

        {/* GGD Ad Network Banner */}
        <GGDAdBanner className="mb-6" />

        {/* Welcome */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h1 className="text-2xl font-display font-bold mb-1">
            Welcome back, {profile?.display_name || "Creator"} 👋
          </h1>
          <p className="text-muted-foreground">What would you like to create today?</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <Card>
            <CardContent className="py-4 px-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                <Zap className="h-5 w-5 text-accent" />
              </div>
              <div>
                <div className="text-2xl font-display font-bold">{credits}</div>
                <div className="text-xs text-muted-foreground">Credits Left</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4 px-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-display font-bold">—</div>
                <div className="text-xs text-muted-foreground">Generations</div>
              </div>
            </CardContent>
          </Card>
          <Card className="col-span-2 md:col-span-2">
            <CardContent className="py-4 px-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                  <MousePointerClick className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <div className="font-display font-semibold text-sm">GGD Ad Network</div>
                  <div className="text-xs text-muted-foreground">Create sponsored ads</div>
                </div>
              </div>
              <Link to="/ads/create">
                <Button variant="accent" size="sm">
                  Create Ad <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Quick Tools */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-lg">Quick Tools</h2>
            <Link to="/tools" className="text-sm text-primary hover:underline flex items-center gap-1">
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {tools.map((tool) => (
              <motion.div key={tool.name} variants={item}>
                <Link to={tool.to} className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 card-hover text-center">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tool.color}`}>
                    <tool.icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-medium group-hover:text-primary transition-colors">{tool.name}</span>
                  {tool.free && <span className="text-[10px] font-semibold text-accent">FREE</span>}
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Bottom Ad */}
        <GGDAdBanner className="mb-4" />
      </div>
    </AppLayout>
  );
}
