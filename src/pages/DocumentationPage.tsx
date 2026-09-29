import { useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BookOpen,
  User,
  ShoppingBag,
  Zap,
  Megaphone,
  CreditCard,
  Users,
  Link as LinkIcon,
  Building2,
  Video,
  DollarSign,
  BarChart3,
  Handshake,
  Globe,
  Receipt,
  Target,
  Coins,
  Rocket,
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Palette,
  FileText,
  Mail,
  Flame,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import guideAiSuite3d from "@/assets/images/guide_ai_suite_3d_1790713683659.jpg";
import guideMonetize3d from "@/assets/images/guide_monetize_3d_1790713695434.jpg";

const MANUAL = [
  {
    icon: Rocket,
    title: "1. Set Your Money Goal",
    desc: "Pick your revenue target and let AI engineer your roadmap.",
    body: [
      "On the Dashboard, select what you want to achieve (First $500, Sign 3 Clients, Launch Digital Offer).",
      "Your AI Goal Coach breaks this into realistic daily micro-tasks so you never stare at a blank screen.",
      "You can switch or refine your goal anytime — your daily execution engine adapts dynamically.",
    ],
  },
  {
    icon: Target,
    title: "2. Work Your Daily Execution Engine",
    desc: "Focus strictly on revenue-producing activities.",
    body: [
      "Each morning, review your top 3 prioritized tasks in the Today's Execution Engine.",
      "Mark tasks as 'Done' upon completion to build your streak and earn performance credits.",
      "Use 'Snooze' if you need to push a task to the next day without breaking momentum.",
    ],
  },
  {
    icon: Zap,
    title: "3. Deploy High-Impact AI Tools",
    desc: "10+ specialized generators built for conversion.",
    body: [
      "Access Proposal Generator, Sales Page Builder, Cold Email, Ad Copy, Graphic Studio & Video Scripts.",
      "Each run costs credits (always displayed transparently before generating).",
      "Save winning outputs to My Ideas to reuse, remix, and publish anytime without resending credits.",
    ],
  },
  {
    icon: Receipt,
    title: "4. Get Paid & Issue Invoices",
    desc: "Collect deposits upfront and protect your cash flow.",
    body: [
      "Generate professional PDF/WhatsApp invoices with 50% deposit milestones in 30 seconds.",
      "Deploy instant checkout sales pages (/s/your-slug) connected to your Paystack or direct WhatsApp.",
      "Log your actual cash received in the Result Tracker so the AI can calibrate your growth rate.",
    ],
  },
  {
    icon: BarChart3,
    title: "5. Read Real-Time Analytics",
    desc: "Track sales velocity, completion rates and wallet credits.",
    body: [
      "Monitor your total revenue earned, tasks checked off, and credits balance in the Analytics tab.",
      "Analyze sales page visitor count, website booking conversion, and top performing ad campaigns.",
    ],
  },
  {
    icon: Handshake,
    title: "6. B2B Collabs & Digital Agreements",
    desc: "Form joint ventures and split revenue securely.",
    body: [
      "Find complementary creators and agencies in the B2B Collabs hub.",
      "Generate binding digital agreements specifying scope, revenue splits, and deadlines.",
      "Both parties sign with 1-click authentication to activate partnerships safely.",
    ],
  },
];

const PLATFORM_TOOLS = [
  { name: "Proposal Generator", icon: FileText, to: "/tools/proposal", category: "Sales" },
  { name: "Sales Page Builder", icon: ShoppingBag, to: "/tools/sales-page", category: "E-Commerce" },
  { name: "Email Marketing", icon: Mail, to: "/tools/email", category: "Outreach" },
  { name: "Ad Copy Generator", icon: Megaphone, to: "/tools/ad-copy", category: "Traffic" },
  { name: "Graphic Design Studio", icon: Palette, to: "/tools/graphic-design", category: "Design" },
  { name: "Video Script Generator", icon: Video, to: "/tools/video-script", category: "Content" },
  { name: "Pricing Calculator", icon: DollarSign, to: "/tools/pricing", category: "Finance" },
  { name: "Invoice Creator", icon: Receipt, to: "/tools/invoice", category: "Billing" },
];

export default function DocumentationPage() {
  const [search, setSearch] = useState("");

  const filteredTools = PLATFORM_TOOLS.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <Helmet>
        <title>Guide & Documentation · HustlePro AI</title>
        <meta
          name="description"
          content="Comprehensive guide and documentation for HustlePro AI. Learn how to set goals, generate proposals, build sales funnels, and monetize online."
        />
      </Helmet>

      <div className="container py-6 max-w-5xl space-y-8">
        {/* 3D Visual Hero Header */}
        <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-secondary via-secondary to-primary/30 p-6 sm:p-8 text-primary-foreground shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6 items-center">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 px-3 py-1 text-xs font-bold text-accent border border-accent/30">
                <Sparkles className="h-3.5 w-3.5" /> Official HustlePro Playbook
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold tracking-tight">
                Your Complete Roadmap to AI-Powered Revenue
              </h1>
              <p className="text-xs sm:text-sm text-primary-foreground/80 leading-relaxed max-w-xl">
                Everything you need to master HustlePro AI — from picking your first money goal to closing high-ticket deals, publishing instant sales funnels, and scaling income.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <a href="#workflow">
                  <Button size="sm" variant="accent" className="font-bold text-xs">
                    View 6-Step Workflow <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </a>
                <Link to="/academy">
                  <Button size="sm" variant="secondary" className="font-semibold text-xs">
                    Start Academy Courses
                  </Button>
                </Link>
              </div>
            </div>

            {/* 3D Generated Illustration in Hero */}
            <div className="relative group rounded-xl overflow-hidden border border-white/20 shadow-2xl">
              <img
                src={guideAiSuite3d}
                alt="HustlePro AI 3D Suite"
                className="w-full h-48 sm:h-56 object-cover transform group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-3.5">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-accent animate-pulse" /> 3D AI Execution Workspace
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3D Visual Monetization Banner Card */}
        <div className="relative overflow-hidden rounded-2xl border border-accent/30 bg-gradient-to-br from-card via-card to-accent/5 p-5 shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_260px] gap-5 items-center">
            <div className="space-y-2">
              <Badge variant="outline" className="text-amber-500 border-amber-500/30 font-semibold text-xs">
                ⚡ Instant Monetization Engine
              </Badge>
              <h2 className="font-display font-bold text-lg sm:text-xl">
                Convert Skills & AI Generations into Real Bank Deposits
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                HustlePro is engineered not just to generate copy, but to give you the distribution channels: mobile sales pages, WhatsApp billing invoices, and a verified buyer marketplace.
              </p>
            </div>
            <div className="rounded-xl overflow-hidden border border-border shadow-md">
              <img
                src={guideMonetize3d}
                alt="3D Monetization Flow"
                className="w-full h-36 object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
          </div>
        </div>

        {/* Interactive Quick Tool Navigator */}
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base">Quick Tool Directory</h3>
              <p className="text-xs text-muted-foreground">Jump directly into any AI generator</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search tools..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-xs bg-background"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            {filteredTools.map((t) => {
              const Icon = t.icon;
              return (
                <Link
                  key={t.name}
                  to={t.to}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-border bg-background hover:border-primary/50 hover:bg-primary/5 transition card-hover"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{t.name}</p>
                    <p className="text-[10px] text-muted-foreground">{t.category}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Deep Dive Tabs: Step-by-Step Manual, User FAQ & Vendor Playbook */}
        <section id="workflow" className="space-y-4">
          <Tabs defaultValue="manual" className="space-y-4">
            <TabsList className="w-full grid grid-cols-3 bg-card border border-border p-1">
              <TabsTrigger value="manual" className="text-xs sm:text-sm font-semibold gap-1.5">
                <BookOpen className="h-4 w-4" /> 6-Step Manual
              </TabsTrigger>
              <TabsTrigger value="users" className="text-xs sm:text-sm font-semibold gap-1.5">
                <User className="h-4 w-4" /> Feature Guide
              </TabsTrigger>
              <TabsTrigger value="vendors" className="text-xs sm:text-sm font-semibold gap-1.5">
                <Users className="h-4 w-4" /> Vendor Playbook
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: Step-by-Step Execution Manual */}
            <TabsContent value="manual" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MANUAL.map((s, idx) => {
                  const Icon = s.icon;
                  return (
                    <Card key={s.title} className="border-border hover:border-primary/40 transition shadow-sm">
                      <CardHeader className="p-4 pb-2 space-y-1">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <CardTitle className="text-sm sm:text-base font-bold">{s.title}</CardTitle>
                            <p className="text-[11px] text-muted-foreground">{s.desc}</p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-2">
                        <ul className="space-y-2">
                          {s.body.map((line, i) => (
                            <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                              <span className="leading-relaxed">{line}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* TAB 2: Feature Breakdown */}
            <TabsContent value="users" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold">
                      <Zap className="h-4 w-4 text-accent" /> Getting Started & Free Credits
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                    <p>• <strong>Free Daily Reset:</strong> Every account receives 5 free credits automatically every 24 hours.</p>
                    <p>• <strong>Cost Per Generation:</strong> Most single-click tools cost 1 credit. Complex suites cost 2-3 credits.</p>
                    <p>• <strong>Buying Extra Credits:</strong> Chat with verified community vendors on the Vendors page to top up anytime.</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold">
                      <ShoppingBag className="h-4 w-4 text-pink-500" /> Instant Sales Pages (/s/slug)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                    <p>• <strong>Zero Coding Required:</strong> Build responsive landing pages for ebooks, courses, physical products, or consulting.</p>
                    <p>• <strong>Paystack Integration:</strong> Add your Paystack Public Key in Profile to collect card, bank transfer, and USSD payments directly.</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold">
                      <Megaphone className="h-4 w-4 text-primary" /> GGD Ad Network Campaigns
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                    <p>• <strong>Instant Distribution:</strong> Run banner ads across the HustlePro network with just 10 credits.</p>
                    <p>• <strong>Analytics & CTR:</strong> Track real impressions, unique clicks, and click-through rates on your My Ads dashboard.</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold">
                      <Receipt className="h-4 w-4 text-green-500" /> Invoice & Deposit Creator
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                    <p>• <strong>50% Upfront Deposits:</strong> Issue professional receipts and payment request links formatted for WhatsApp sharing.</p>
                    <p>• <strong>Automatic Currency Formatting:</strong> Supports NGN (₦), USD ($), EUR (€), GBP (£), and KES.</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* TAB 3: Vendor Playbook */}
            <TabsContent value="vendors" className="space-y-4">
              <Card className="border-accent/30 bg-gradient-to-br from-accent/5 to-transparent">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Users className="h-5 w-5 text-accent" /> Becoming a Verified Credit Vendor
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs sm:text-sm text-muted-foreground">
                  <p>
                    Verified vendors provide credits to community members in exchange for local currency (bank transfer, mobile money, cash).
                  </p>
                  <div className="space-y-2 pt-2">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                      <span><strong>1. Upgrade to Vendor:</strong> Apply on the Vendors page or request admin approval.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                      <span><strong>2. Receive Buyer Requests:</strong> Users reach you directly via WhatsApp or Telegram listed on your profile.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                      <span><strong>3. Transfer Credits Instantly:</strong> Use the Vendor Portal to search the buyer's username and credit their wallet in 1 click.</span>
                    </div>
                  </div>
                  <div className="pt-3">
                    <Link to="/vendors">
                      <Button size="sm" variant="accent" className="font-bold text-xs">
                        View Vendor Directory & Apply <ArrowRight className="h-3.5 w-3.5 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </AppLayout>
  );
}
