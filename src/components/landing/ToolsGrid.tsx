import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Megaphone, FileText, Mail, MessageSquare, Target,
  Calculator, Lightbulb, ShoppingBag, Video, DollarSign, Receipt
} from "lucide-react";

const tools = [
  { icon: Megaphone, name: "Ad Copy Generator", desc: "Create high-converting ad copy for any platform", to: "/tools/ad-copy", color: "text-primary" },
  { icon: FileText, name: "Proposal Writer", desc: "Professional client proposals in seconds", to: "/tools/proposal", color: "text-blue-500" },
  { icon: Mail, name: "Email Marketing", desc: "Generate email campaigns that convert", to: "/tools/email", color: "text-green-500" },
  { icon: MessageSquare, name: "Social Captions", desc: "Engaging captions for every platform", to: "/tools/captions", color: "text-purple-500" },
  { icon: Target, name: "Strategy Planner", desc: "Complete marketing strategies in minutes", to: "/tools/strategy", color: "text-orange-500" },
  { icon: Calculator, name: "Pricing Calculator", desc: "Know your worth — free tool", to: "/tools/pricing", free: true, color: "text-accent" },
  { icon: Lightbulb, name: "Business Ideas", desc: "AI-powered business idea generator", to: "/tools/business-ideas", color: "text-yellow-500" },
  { icon: ShoppingBag, name: "Sales Page Builder", desc: "High-converting sales pages with shareable links", to: "/tools/sales-page", color: "text-pink-500" },
  { icon: Video, name: "Video Script Generator", desc: "Scene-by-scene scripts for AI video tools", to: "/tools/video-script", color: "text-red-500" },
  { icon: Receipt, name: "Invoice Generator", desc: "Send invoices and track who owes you money", to: "/tools/invoice", color: "text-emerald-500" },
  { icon: DollarSign, name: "Online Money Guide", desc: "Monetize any skill with a detailed plan", to: "/tools/money-guide", color: "text-green-600" },
];

export default function ToolsGrid() {
  return (
    <section className="py-16">
      <div className="container">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-display font-bold mb-2">AI-Powered Tools</h2>
          <p className="text-muted-foreground">Everything you need to grow your hustle</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tools.map((tool, i) => (
            <motion.div
              key={tool.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05, duration: 0.4 }}
            >
              <Link
                to={tool.to}
                className="group block rounded-lg border border-border bg-card p-5 card-hover"
              >
                <tool.icon className={`h-8 w-8 mb-3 ${tool.color}`} />
                <h3 className="font-display font-semibold mb-1 group-hover:text-primary transition-colors">
                  {tool.name}
                </h3>
                <p className="text-sm text-muted-foreground">{tool.desc}</p>
                {tool.free && (
                  <span className="mt-2 inline-block rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                    FREE
                  </span>
                )}
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
