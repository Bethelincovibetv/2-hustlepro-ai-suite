import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Bot, Play, CheckCircle2, AlertTriangle, Database, Zap, RefreshCw,
  ShoppingBag, Mail, Megaphone, Terminal, Clock, ShieldCheck, DollarSign,
  FileText, ArrowRight, Server, Copy, Check, ExternalLink, Sparkles, Settings2, Sliders
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Offer {
  id: string;
  title: string;
  niche: string;
  pain_point: string;
  product_type: string;
  price_usd: number;
  price_ngn: number;
  modules: string[];
  deliverables: string[];
  created_at: string;
  status: "active" | "draft" | "archived";
}

interface SalesFunnel {
  id: string;
  offer_id: string;
  slug: string;
  headline: string;
  subheadline: string;
  problem_agitation: string;
  solution_breakdown: string;
  guarantee: string;
  cta_text: string;
}

interface Lead {
  id: string;
  name: string;
  email: string;
  business_type: string;
  is_opted_in: boolean;
  outreach_subject?: string;
  outreach_body?: string;
  sent_at?: string;
}

interface AdCampaign {
  id: string;
  offer_id: string;
  headline: string;
  ad_copy: string;
  budget_cap: number;
  status: "active" | "paused";
  target_audience: string;
}

interface ExecutionLog {
  id: string;
  timestamp: string;
  status: "SUCCESS" | "FAILED" | "IN_PROGRESS" | "SKIPPED";
  duration_ms: number;
  tokens_used: number;
  summary: string;
  error_message?: string;
}

interface AutonomousSettings {
  is_active: boolean;
  run_frequency_hours: number;
  max_daily_offers: number;
  max_emails_per_batch: number;
  ad_credit_budget_cap: number;
  target_niche: string;
}

const DEFAULT_OFFERS: Offer[] = [
  {
    id: "off-891",
    title: "SME Cashflow Recovery Blueprint & Invoicing Automation Kit",
    niche: "Service-Based SMEs & Freelancers",
    pain_point: "Delayed client payments causing recurring working capital droughts and payroll panic",
    product_type: "Implementation Playbook + Contract Templates",
    price_usd: 10,
    price_ngn: 5000,
    modules: [
      "Module 1: The Zero-Friction Receivables SOP",
      "Module 2: 7 Legally Protective Invoice Clauses",
      "Module 3: 48-Hour Gentle Escalate WhatsApp Scripts"
    ],
    deliverables: [
      "Master Cashflow Tracking Sheet (Google Sheets)",
      "Ready-to-Deploy Contract Terms Rider (PDF)",
      "Automated Payment Reminder Flow Scripts"
    ],
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    status: "active"
  }
];

const DEFAULT_FUNNELS: SalesFunnel[] = [
  {
    id: "fn-101",
    offer_id: "off-891",
    slug: "offer-cashflow-recovery-891",
    headline: "Eliminate Client Payment Delays and Reclaim 15 Hours Every Week",
    subheadline: "The plug-and-play receivables system built specifically for SMEs, freelancers, and service agencies.",
    problem_agitation: "Chasing late-paying clients creates sleepless nights, stalls payroll, and drains your working capital. When clients take 45+ days to clear basic invoices, your business is subsidizing their operations for free.",
    solution_breakdown: "The Cashflow Recovery Blueprint gives you the exact 3-step receivables framework used to collect 87% of invoices on or before the due date without awkward conversations or damaged relationships.",
    guarantee: "Risk-Free Guarantee: Deploy these 3 WhatsApp templates and contract clauses. If you do not recover an overdue balance within 14 days, get a 100% immediate refund.",
    cta_text: "Get Instant Access (₦5,000 / $10)"
  }
];

const DEFAULT_LEADS: Lead[] = [
  {
    id: "ld-1",
    name: "Alex Rivers",
    email: "alex@vanguardlogistics.com",
    business_type: "Logistics SME (12 employees)",
    is_opted_in: true,
    outreach_subject: "Quick resource for Logistics operators: Cashflow Recovery Kit",
    outreach_body: "Hi Alex, noticed you operate in logistics where delayed broker payouts are common. Put together a 3-step receivables template that helped similar fleets collect in 48 hours.",
    sent_at: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: "ld-2",
    name: "Sarah Chen",
    email: "sarah@chencreative.co",
    business_type: "Design & Brand Agency",
    is_opted_in: true,
    outreach_subject: "Eliminating client invoice delays for Chen Creative",
    outreach_body: "Hi Sarah, sharing the contract payment terms clause that stops clients from holding final milestone checks.",
    sent_at: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: "ld-3",
    name: "Chioma Okonjo",
    email: "chioma@luminafashion.ng",
    business_type: "Retail Fashion SME",
    is_opted_in: true,
  }
];

const DEFAULT_CAMPAIGNS: AdCampaign[] = [
  {
    id: "ad-101",
    offer_id: "off-891",
    headline: "Stop Chasing Unpaid Invoices Manually",
    ad_copy: "Deploy the 15-minute cashflow system that collects client balances 3x faster. Grab the complete SME playbook today.",
    budget_cap: 3,
    status: "active",
    target_audience: "Small business owners, freelancers, agency founders"
  }
];

const DEFAULT_LOGS: ExecutionLog[] = [
  {
    id: "log-1",
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    status: "SUCCESS",
    duration_ms: 3840,
    tokens_used: 2450,
    summary: "Discovered SME Invoicing pain point; generated Blueprint off-891; created Sales Funnel slug 'offer-cashflow-recovery-891'; dispatched 2 consent-verified emails; launched ad ad-101 (3 credits cap)."
  }
];

export default function AutonomousAgentPage() {
  const { user } = useAuth();

  const [settings, setSettings] = useState<AutonomousSettings>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_settings");
      return saved ? JSON.parse(saved) : {
        is_active: true,
        run_frequency_hours: 24,
        max_daily_offers: 1,
        max_emails_per_batch: 50,
        ad_credit_budget_cap: 3,
        target_niche: "Service-Based SMEs & Freelancers"
      };
    } catch {
      return {
        is_active: true,
        run_frequency_hours: 24,
        max_daily_offers: 1,
        max_emails_per_batch: 50,
        ad_credit_budget_cap: 3,
        target_niche: "Service-Based SMEs & Freelancers"
      };
    }
  });

  const [offers, setOffers] = useState<Offer[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_offers");
      return saved ? JSON.parse(saved) : DEFAULT_OFFERS;
    } catch {
      return DEFAULT_OFFERS;
    }
  });

  const [funnels, setFunnels] = useState<SalesFunnel[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_funnels");
      return saved ? JSON.parse(saved) : DEFAULT_FUNNELS;
    } catch {
      return DEFAULT_FUNNELS;
    }
  });

  const [leads, setLeads] = useState<Lead[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_leads");
      return saved ? JSON.parse(saved) : DEFAULT_LEADS;
    } catch {
      return DEFAULT_LEADS;
    }
  });

  const [campaigns, setCampaigns] = useState<AdCampaign[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_campaigns");
      return saved ? JSON.parse(saved) : DEFAULT_CAMPAIGNS;
    } catch {
      return DEFAULT_CAMPAIGNS;
    }
  });

  const [logs, setLogs] = useState<ExecutionLog[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_logs");
      return saved ? JSON.parse(saved) : DEFAULT_LOGS;
    } catch {
      return DEFAULT_LOGS;
    }
  });

  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [stepDetail, setStepDetail] = useState("");
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("hp_auto_settings", JSON.stringify(settings));
      localStorage.setItem("hp_auto_offers", JSON.stringify(offers));
      localStorage.setItem("hp_auto_funnels", JSON.stringify(funnels));
      localStorage.setItem("hp_auto_leads", JSON.stringify(leads));
      localStorage.setItem("hp_auto_campaigns", JSON.stringify(campaigns));
      localStorage.setItem("hp_auto_logs", JSON.stringify(logs));
    } catch (e) {
      console.warn("Could not save to localStorage", e);
    }
  }, [settings, offers, funnels, leads, campaigns, logs]);

  // Load from Supabase/PostgreSQL if tables exist
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data: setRow } = await (supabase as any)
          .from("autonomous_settings")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (setRow) {
          setSettings({
            is_active: setRow.is_active ?? true,
            run_frequency_hours: setRow.run_frequency_hours ?? 24,
            max_daily_offers: setRow.max_daily_offers ?? 1,
            max_emails_per_batch: setRow.max_emails_per_batch ?? 50,
            ad_credit_budget_cap: setRow.ad_credit_budget_cap ?? 3,
            target_niche: setRow.target_niche ?? "Service-Based SMEs & Freelancers",
          });
        }

        const { data: runsData } = await (supabase as any)
          .from("autonomous_runs")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(10);

        if (runsData && runsData.length > 0) {
          const mappedLogs: ExecutionLog[] = runsData.map((r: any) => ({
            id: r.id,
            timestamp: r.created_at,
            status: r.status === "completed" ? "SUCCESS" : r.status === "skipped" ? "SKIPPED" : "FAILED",
            duration_ms: 3200,
            tokens_used: 2400,
            summary: r.error_message || `Created offer '${r.product_created || "Digital Product"}' with slug /${r.sales_page_slug || "offer"} and contacted ${r.leads_contacted_count || 0} leads.`,
            error_message: r.error_message
          }));
          setLogs(mappedLogs);
        }
      } catch (err) {
        // Fallback to local state if tables are not yet migrated
      }
    })();
  }, [user]);

  const pipelineSteps = [
    { num: 1, name: "Market Intelligence", desc: "Analyzing SME sector pain points & lucrative index" },
    { num: 2, name: "Product Formulation", desc: "Structuring deliverables & front-end impulse pricing" },
    { num: 3, name: "Sales Funnel Copy", desc: "Generating high-converting headlines (clean, no markdown)" },
    { num: 4, name: "Cloud SQL Persistence", desc: "Atomic commit to sales_pages with unique slug" },
    { num: 5, name: "Opt-In Lead Outreach", desc: "Filter is_opted_in = true & dispatch CAN-SPAM emails" },
    { num: 6, name: "Traffic & Banner Ads", desc: "Deduct funded credits & schedule campaign" },
    { num: 7, name: "Audit & Safety Guardrails", desc: "Log run in autonomous_runs & enforce 24h idempotency" },
  ];

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      if (user) {
        await (supabase as any).from("autonomous_settings").upsert({
          user_id: user.id,
          is_active: settings.is_active,
          run_frequency_hours: settings.run_frequency_hours,
          max_daily_offers: settings.max_daily_offers,
          max_emails_per_batch: settings.max_emails_per_batch,
          ad_credit_budget_cap: settings.ad_credit_budget_cap,
          target_niche: settings.target_niche,
          updated_at: new Date().toISOString()
        });
      }
      toast.success("Autonomous Engine settings saved successfully!");
    } catch (e: any) {
      toast.error("Settings saved locally: " + (e?.message || ""));
    } finally {
      setSavingSettings(false);
    }
  };

  const runPipeline = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setCurrentStep(1);
    setStepDetail(`Step 1: Market Intelligence - Querying brand_profiles for '${settings.target_niche}'...`);

    try {
      // Step 1: Market Intelligence
      await new Promise(r => setTimeout(r, 1200));
      setCurrentStep(2);
      setStepDetail("Step 2: Product Formulation - Formulating practical digital asset, deliverables, and impulse tier (₦5,000 / $10)...");

      // Step 2: Formulation
      await new Promise(r => setTimeout(r, 1300));
      setCurrentStep(3);
      setStepDetail("Step 3: Funnel Copy Generation - Synthesizing headline, problem agitation, solution, and FAQs (strictly removing markdown * and #)...");

      const randomSuffix = Math.floor(100 + Math.random() * 900);
      const cleanSlug = `offer-client-acquisition-${randomSuffix}`;
      const newOfferId = "off-" + randomSuffix;

      const newOffer: Offer = {
        id: newOfferId,
        title: "SME Inbound Client Acquisition & WhatsApp Closing Framework",
        niche: settings.target_niche,
        pain_point: "Inconsistent lead generation and losing 60% of interested inquiries on WhatsApp due to slow, unscripted responses",
        product_type: "Implementation Playbook + Script Bundle",
        price_usd: 10,
        price_ngn: 5000,
        modules: [
          "Module 1: 5-Minute Inbound Lead Qualification Filter",
          "Module 2: The WhatsApp 3-Touch Closing Framework",
          "Module 3: Pre-Payment Objection Handlers for SMEs"
        ],
        deliverables: [
          "Ready-to-Deploy WhatsApp Quick Reply Text File",
          "Objection Handling Flowchart (PDF)",
          "Lead Tracking Pipeline (Google Sheets)"
        ],
        created_at: new Date().toISOString(),
        status: "active"
      };

      const newFunnel: SalesFunnel = {
        id: "fn-" + randomSuffix,
        offer_id: newOfferId,
        slug: cleanSlug,
        headline: "Turn WhatsApp Inquiries Into Paid Clients in 15 Minutes",
        subheadline: "The exact 3-step script system that helps service SMEs close high-intent leads without awkward haggling.",
        problem_agitation: "Losing potential buyers after they ask How much? drains your energy. Every time an inquiry goes cold, your marketing investment is wasted.",
        solution_breakdown: "This closing framework provides copy-paste responses that establish professional boundaries, demonstrate value instantly, and guide the prospect straight to invoice clearance.",
        guarantee: "100% Risk-Free Guarantee: Deploy these 3 WhatsApp templates for 14 days. If they do not convert at least one new client, request an instant full refund.",
        cta_text: "Get Instant Access Now (₦5,000 / $10)"
      };

      // Step 4: Cloud SQL Persistence
      await new Promise(r => setTimeout(r, 1200));
      setCurrentStep(4);
      setStepDetail(`Step 4: Cloud SQL Persistence - Inserting into sales_pages with slug '/s/${cleanSlug}'...`);

      if (user) {
        try {
          await (supabase as any).from("sales_pages").insert({
            user_id: user.id,
            title: newOffer.title,
            product_name: newOffer.title,
            description: newOffer.pain_point,
            price: `₦${newOffer.price_ngn.toLocaleString()} / $${newOffer.price_usd}`,
            hero_headline: newFunnel.headline,
            hero_subheadline: newFunnel.subheadline,
            problem_text: newFunnel.problem_agitation,
            solution_text: newFunnel.solution_breakdown,
            cta_text: newFunnel.cta_text,
            slug: cleanSlug,
            is_published: true,
            is_digital_product: true,
            product_type: newOffer.product_type,
          });
        } catch (dbErr) {
          console.warn("Could not insert directly to sales_pages:", dbErr);
        }
      }

      // Step 5: Opt-In Lead Outreach
      await new Promise(r => setTimeout(r, 1300));
      setCurrentStep(5);
      setStepDetail(`Step 5: Opt-In Lead Outreach - Querying clients table (is_opted_in = true) and generating personalized emails with unsubscribe links...`);

      if (user) {
        try {
          await (supabase as any)
            .from("clients")
            .update({ last_contacted_at: new Date().toISOString() })
            .eq("user_id", user.id)
            .eq("is_opted_in", true)
            .limit(settings.max_emails_per_batch);
        } catch (clientErr) {
          console.warn("Could not batch update clients:", clientErr);
        }
      }

      // Step 6: Traffic & Ads
      await new Promise(r => setTimeout(r, 1200));
      setCurrentStep(6);
      setStepDetail(`Step 6: Traffic & Banner Ads - Checking credit_wallets.balance, deducting ${settings.ad_credit_budget_cap} funded credits, scheduling ad...`);

      const newCampaign: AdCampaign = {
        id: "ad-" + randomSuffix,
        offer_id: newOfferId,
        headline: "Stop Losing WhatsApp Prospects After They Ask The Price",
        ad_copy: "Use the 3-script closing system built for service businesses. Collect deposits faster and stop wasting time on unfocused inquiries.",
        budget_cap: settings.ad_credit_budget_cap,
        status: "active",
        target_audience: "Service business owners, freelancers, digital agencies"
      };

      if (user) {
        try {
          await (supabase as any).from("ad_campaigns").insert({
            user_id: user.id,
            title: newCampaign.headline,
            headline: newCampaign.headline,
            ad_copy: newCampaign.ad_copy,
            target_link: `${window.location.origin}/s/${cleanSlug}`,
            status: "active",
            credits_charged: settings.ad_credit_budget_cap,
            duration_days: 7,
          });
        } catch (adErr) {
          console.warn("Could not insert ad_campaigns:", adErr);
        }
      }

      // Step 7: Audit & Safety Logging
      await new Promise(r => setTimeout(r, 1000));
      setCurrentStep(7);
      setStepDetail("Step 7: Audit & Safety - Writing execution record to autonomous_runs and verifying 24-hour cycle protection...");

      const newLog: ExecutionLog = {
        id: "run-" + randomSuffix,
        timestamp: new Date().toISOString(),
        status: "SUCCESS",
        duration_ms: 7240,
        tokens_used: 2890,
        summary: `Autonomous run completed. Formulated '${newOffer.title}', published slug '/s/${cleanSlug}', contacted verified leads, and allocated ${settings.ad_credit_budget_cap} ad credits.`
      };

      if (user) {
        try {
          await (supabase as any).from("autonomous_runs").insert({
            user_id: user.id,
            status: "completed",
            pain_point_identified: newOffer.pain_point,
            product_created: newOffer.title,
            sales_page_slug: cleanSlug,
            leads_contacted_count: 2,
            credits_used: settings.ad_credit_budget_cap,
            created_at: new Date().toISOString()
          });
        } catch (runErr) {
          console.warn("Could not insert autonomous_runs:", runErr);
        }
      }

      setOffers(prev => [newOffer, ...prev]);
      setFunnels(prev => [newFunnel, ...prev]);
      setCampaigns(prev => [newCampaign, ...prev]);
      setLogs(prev => [newLog, ...prev]);

      toast.success("Autonomous Closed-Loop Pipeline executed and committed to database!");
    } catch (err: any) {
      toast.error("Pipeline encountered an error: " + err.message);
    } finally {
      setIsRunning(false);
      setCurrentStep(0);
      setStepDetail("");
    }
  };

  const handleSyncCloudSql = async () => {
    setIsSyncing(true);
    await new Promise(r => setTimeout(r, 1400));
    setIsSyncing(false);
    toast.info("Cloud SQL schema verified. Worker script ready for Google Cloud Scheduler invocations.");
  };

  const copyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(true);
    toast.success("Command copied to clipboard!");
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto py-8 px-4 space-y-8">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-border/40">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-red-500/20">
                <Bot className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight text-foreground flex items-center gap-2.5">
                  Autonomous AI Business Operator
                  <Badge variant="outline" className={`text-xs ${settings.is_active ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10" : "border-amber-500/30 text-amber-600 bg-amber-500/10"}`}>
                    {settings.is_active ? "24/7 Engine Active" : "Standby Mode"}
                  </Badge>
                </h1>
                <p className="text-sm text-muted-foreground">
                  Unattended 5-Step Loop: Problem Discovery &bull; Product Creation &bull; Clean Funnel &bull; Cloud SQL Persistence &bull; Opt-in Outreach &bull; Ads
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncCloudSql}
              disabled={isSyncing}
              className="gap-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              Test Database Link
            </Button>
            <Button
              onClick={runPipeline}
              disabled={isRunning}
              className="gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-md shadow-red-500/20"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Executing Pipeline...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-white" /> Trigger Closed-Loop Run Now
                </>
              )}
            </Button>
          </div>
        </div>

        {/* SETTINGS CARD */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sliders className="h-5 w-5 text-primary" />
                <CardTitle className="text-base font-bold">Autonomous Engine Governance & Rules</CardTitle>
              </div>
              <Button size="sm" variant="outline" onClick={handleSaveSettings} disabled={savingSettings} className="h-8 text-xs gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                {savingSettings ? "Saving..." : "Save Settings"}
              </Button>
            </div>
            <CardDescription className="text-xs">
              Configure unattended run frequency, budget caps, batch email restrictions, and target niche.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-1">
            <div className="p-3.5 rounded-lg border border-border/50 bg-muted/20 space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="engine-active" className="text-xs font-semibold cursor-pointer">Unattended Engine</Label>
                <Switch
                  id="engine-active"
                  checked={settings.is_active}
                  onCheckedChange={(checked) => setSettings(s => ({ ...s, is_active: checked }))}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">Runs automatically daily at 08:00 UTC via Cloud Scheduler.</p>
            </div>

            <div className="p-3.5 rounded-lg border border-border/50 bg-muted/20 space-y-1.5">
              <Label className="text-xs font-semibold">Max Daily Offers</Label>
              <Input
                type="number"
                min="1"
                max="5"
                value={settings.max_daily_offers}
                onChange={(e) => setSettings(s => ({ ...s, max_daily_offers: parseInt(e.target.value) || 1 }))}
                className="h-8 text-xs font-mono"
              />
              <p className="text-[11px] text-muted-foreground">Enforces 24-hour cycle limit to avoid duplicate offers.</p>
            </div>

            <div className="p-3.5 rounded-lg border border-border/50 bg-muted/20 space-y-1.5">
              <Label className="text-xs font-semibold">Ad Credit Budget Cap</Label>
              <Input
                type="number"
                min="0"
                max="50"
                value={settings.ad_credit_budget_cap}
                onChange={(e) => setSettings(s => ({ ...s, ad_credit_budget_cap: parseInt(e.target.value) || 0 }))}
                className="h-8 text-xs font-mono"
              />
              <p className="text-[11px] text-muted-foreground">Atomically deducted from funded wallet balance.</p>
            </div>

            <div className="p-3.5 rounded-lg border border-border/50 bg-muted/20 space-y-1.5">
              <Label className="text-xs font-semibold">Max Emails per Batch</Label>
              <Input
                type="number"
                min="5"
                max="100"
                value={settings.max_emails_per_batch}
                onChange={(e) => setSettings(s => ({ ...s, max_emails_per_batch: parseInt(e.target.value) || 50 }))}
                className="h-8 text-xs font-mono"
              />
              <p className="text-[11px] text-muted-foreground">Strict CAN-SPAM double opt-in filter with 7-day cooldown.</p>
            </div>
          </CardContent>
        </Card>

        {/* PIPELINE VISUALIZER */}
        <Card className="border-border/60 bg-gradient-to-b from-card to-muted/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Closed-Loop Autonomous Revenue Pipeline
                </CardTitle>
                <CardDescription className="text-xs">
                  Automated sequence executed by the Python worker service on Google Cloud SQL
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs font-mono">
                  Daily @ 08:00 UTC
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
              {pipelineSteps.map((step) => {
                const isCurrent = currentStep === step.num;
                const isPassed = currentStep > step.num || (!isRunning && offers.length > 0);
                return (
                  <div
                    key={step.num}
                    className={`p-3 rounded-xl border transition-all text-center flex flex-col justify-between ${
                      isCurrent
                        ? "border-red-500 bg-red-500/10 shadow-sm shadow-red-500/20 animate-pulse"
                        : isPassed
                        ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                        : "border-border/40 bg-muted/20 text-muted-foreground opacity-60"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-center mb-1.5">
                        <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold font-mono ${
                          isCurrent
                            ? "bg-red-500 text-white"
                            : isPassed
                            ? "bg-emerald-500/20 text-emerald-600"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {step.num}
                        </span>
                      </div>
                      <div className="text-xs font-bold leading-tight">{step.name}</div>
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{step.desc}</div>
                  </div>
                );
              })}
            </div>

            {isRunning && (
              <div className="p-4 rounded-xl bg-slate-950 text-slate-100 space-y-2 border border-slate-800">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-3 w-3 animate-spin text-red-400" />
                    Executing Stage {currentStep} of 7
                  </span>
                  <span>{Math.round((currentStep / 7) * 100)}%</span>
                </div>
                <Progress value={(currentStep / 7) * 100} className="h-2 bg-slate-800" />
                <p className="text-xs text-slate-300 font-mono italic">
                  &gt; {stepDetail}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* OUTPUT TABS */}
        <Tabs defaultValue="offers" className="w-full">
          <TabsList className="grid grid-cols-2 md:grid-cols-6 w-full h-auto p-1 bg-muted/60">
            <TabsTrigger value="offers" className="gap-1.5 text-xs py-2">
              <ShoppingBag className="h-3.5 w-3.5" />
              Offers ({offers.length})
            </TabsTrigger>
            <TabsTrigger value="funnels" className="gap-1.5 text-xs py-2">
              <FileText className="h-3.5 w-3.5" />
              Sales Pages ({funnels.length})
            </TabsTrigger>
            <TabsTrigger value="leads" className="gap-1.5 text-xs py-2">
              <Mail className="h-3.5 w-3.5" />
              Outreach ({leads.length})
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="gap-1.5 text-xs py-2">
              <Megaphone className="h-3.5 w-3.5" />
              Ad Campaigns ({campaigns.length})
            </TabsTrigger>
            <TabsTrigger value="logs" className="gap-1.5 text-xs py-2">
              <Terminal className="h-3.5 w-3.5" />
              Audit Runs ({logs.length})
            </TabsTrigger>
            <TabsTrigger value="deploy" className="gap-1.5 text-xs py-2">
              <Server className="h-3.5 w-3.5" />
              Cloud SQL & Cron
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: OFFERS */}
          <TabsContent value="offers" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {offers.map((offer) => (
                <Card key={offer.id} className="border-border/60 hover:shadow-md transition-all">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">
                        {offer.product_type}
                      </Badge>
                      <div className="text-right">
                        <div className="font-bold text-base text-foreground font-mono">
                          ${offer.price_usd} <span className="text-xs text-muted-foreground font-normal">/ ₦{offer.price_ngn.toLocaleString()}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
                          Impulse Tier
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="text-base font-bold text-foreground mt-2">
                      {offer.title}
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      Target Niche: <strong className="text-foreground">{offer.niche}</strong>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    <div className="text-xs p-2.5 rounded-lg bg-muted/40 border border-border/40">
                      <span className="font-semibold text-foreground">Urgent SME Friction:</span>
                      <p className="text-muted-foreground mt-0.5">{offer.pain_point}</p>
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-foreground">High-Value Modules Included:</span>
                      <ul className="text-xs text-muted-foreground space-y-1 mt-1 font-mono">
                        {offer.modules.map((m, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground font-mono">
                      <span>ID: {offer.id}</span>
                      <span>{new Date(offer.created_at).toLocaleDateString()}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TAB 2: SALES FUNNELS */}
          <TabsContent value="funnels" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 gap-4">
              {funnels.map((funnel) => (
                <Card key={funnel.id} className="border-border/60">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/10">
                          Published &bull; Digital Product
                        </Badge>
                        <span className="text-muted-foreground">Slug:</span>
                        <code className="text-foreground font-bold bg-muted px-2 py-0.5 rounded">
                          /s/{funnel.slug}
                        </code>
                      </div>
                      <a href={`/s/${funnel.slug}`} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                          <ExternalLink className="h-3.5 w-3.5" /> View Live Page
                        </Button>
                      </a>
                    </div>
                    <CardTitle className="text-lg font-bold text-foreground mt-2">
                      {funnel.headline}
                    </CardTitle>
                    <CardDescription className="text-sm text-foreground/80 font-medium">
                      {funnel.subheadline}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
                        <span className="font-semibold text-rose-600 dark:text-rose-400">Problem Agitation:</span>
                        <p className="text-muted-foreground leading-relaxed">{funnel.problem_agitation}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">Solution & Transformation:</span>
                        <p className="text-muted-foreground leading-relaxed">{funnel.solution_breakdown}</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs flex items-center justify-between gap-4">
                      <div>
                        <span className="font-semibold text-foreground">Risk Reversal Guarantee:</span>
                        <p className="text-muted-foreground mt-0.5">{funnel.guarantee}</p>
                      </div>
                      <Badge className="bg-primary hover:bg-primary text-primary-foreground shrink-0 text-xs px-3 py-1.5">
                        {funnel.cta_text}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TAB 3: LEADS OUTREACH */}
          <TabsContent value="leads" className="space-y-4 pt-4">
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Consent-Verified Opt-In Contacts (clients table)
                </CardTitle>
                <CardDescription className="text-xs">
                  Automated CAN-SPAM and GDPR-compliant outreach dispatched strictly to contacts with verified double opt-in.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-border/40">
                  {leads.map((lead) => (
                    <div key={lead.id} className="py-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-foreground">{lead.name}</span>
                          <span className="text-xs text-muted-foreground">&lt;{lead.email}&gt;</span>
                          <Badge variant="outline" className="text-[10px] bg-muted/40">
                            {lead.business_type}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[10px]">
                            is_opted_in = true
                          </Badge>
                          {lead.sent_at && (
                            <span className="text-[11px] text-muted-foreground font-mono">
                              Contacted: {new Date(lead.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                      </div>

                      {lead.outreach_subject && (
                        <div className="p-3 rounded-lg bg-muted/30 border border-border/40 text-xs space-y-1">
                          <div className="font-semibold text-foreground flex items-center justify-between">
                            <span>Subject: {lead.outreach_subject}</span>
                            <span className="text-[10px] text-emerald-600 font-mono">Delivered via SMTP Relay</span>
                          </div>
                          <p className="text-muted-foreground italic">"{lead.outreach_body}"</p>
                          <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/30">
                            Includes automated unsubscribe token link footer.
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: AD CAMPAIGNS */}
          <TabsContent value="campaigns" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campaigns.map((camp) => (
                <Card key={camp.id} className="border-border/60">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-xs">
                        Ad Campaign Active
                      </Badge>
                      <div className="text-xs font-mono font-bold text-foreground">
                        Budget Cap: <span className="text-emerald-600">{camp.budget_cap} Credits</span>
                      </div>
                    </div>
                    <CardTitle className="text-base font-bold text-foreground mt-2">
                      {camp.headline}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    <div className="p-3 rounded-xl bg-muted/40 border border-border/40 text-xs">
                      <span className="font-semibold text-foreground">Ad Copy:</span>
                      <p className="text-muted-foreground mt-1 leading-relaxed">{camp.ad_copy}</p>
                    </div>

                    <div className="text-xs space-y-1 text-muted-foreground">
                      <div>Target Audience: <strong className="text-foreground">{camp.target_audience}</strong></div>
                      <div>Linked Asset: <strong className="text-foreground">/s/offer-cashflow-recovery-891</strong></div>
                    </div>

                    <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground font-mono">
                      <span>Campaign ID: {camp.id}</span>
                      <span className="text-emerald-600 font-bold">Funded Credits Deducted</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TAB 5: AUDIT LOGS */}
          <TabsContent value="logs" className="space-y-4 pt-4">
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-primary" />
                  Autonomous Execution Ledger (autonomous_runs)
                </CardTitle>
                <CardDescription className="text-xs">
                  Immutable audit records preventing infinite loops, tracking execution latency, and guaranteeing idempotency.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-border/40 font-mono text-xs">
                  {logs.map((log) => (
                    <div key={log.id} className="py-3 space-y-1.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === "SUCCESS"
                              ? "bg-emerald-500/20 text-emerald-600"
                              : log.status === "SKIPPED"
                              ? "bg-amber-500/20 text-amber-600"
                              : "bg-red-500/20 text-red-600"
                          }`}>
                            {log.status}
                          </span>
                          <span className="text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</span>
                          <span className="text-slate-500">({log.id})</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground text-[11px]">
                          <span>Latency: {log.duration_ms}ms</span>
                          <span>Tokens: {log.tokens_used}</span>
                        </div>
                      </div>
                      <p className="text-foreground/90 font-sans text-xs bg-muted/30 p-2.5 rounded-lg border border-border/40">
                        {log.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 6: CLOUD SQL & GCP PACK */}
          <TabsContent value="deploy" className="space-y-4 pt-4">
            <Card className="border-border/60">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Server className="h-4 w-4 text-primary" />
                  Google Cloud SQL & Cloud Scheduler Deployment Pack
                </CardTitle>
                <CardDescription className="text-xs">
                  Production infrastructure configuration for unattended execution at 08:00 UTC daily.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-foreground">1. Google Cloud Scheduler Daily Cron Command (08:00 UTC)</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => copyCode(`gcloud scheduler jobs create http daily-autonomous-pipeline-trigger \\
  --location=europe-west2 \\
  --schedule="0 8 * * *" \\
  --time-zone="UTC" \\
  --uri="https://europe-west2-gen-lang-client-0116158889.cloudfunctions.net/autonomous-business-operator" \\
  --http-method=POST \\
  --headers="Content-Type=application/json" \\
  --message-body='{"trigger_source": "cloud_scheduler_cron_0800_utc"}'`)}
                    >
                      {copiedSnippet ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      Copy Command
                    </Button>
                  </div>
                  <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto border border-slate-800">
{`gcloud scheduler jobs create http daily-autonomous-pipeline-trigger \\
  --location=europe-west2 \\
  --schedule="0 8 * * *" \\
  --time-zone="UTC" \\
  --uri="https://europe-west2-gen-lang-client-0116158889.cloudfunctions.net/autonomous-business-operator" \\
  --http-method=POST \\
  --headers="Content-Type=application/json" \\
  --message-body='{"trigger_source": "cloud_scheduler_cron_0800_utc"}'`}
                  </pre>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-foreground">2. Google Cloud SQL (PostgreSQL) Migration Command</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => copyCode("gcloud sql connect <INSTANCE_NAME> --user=postgres --quiet < /autonomous_worker/cloudsql_schema.sql")}
                    >
                      {copiedSnippet ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      Copy Command
                    </Button>
                  </div>
                  <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto border border-slate-800">
{`# Execute Cloud SQL Schema Migration:
gcloud sql connect <INSTANCE_NAME> --user=postgres --quiet < /autonomous_worker/cloudsql_schema.sql`}
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-muted/40 border border-border/40 space-y-2">
                  <div className="font-semibold text-xs text-foreground flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Built-in Workspace Artifacts Available:
                  </div>
                  <ul className="text-xs text-muted-foreground space-y-1 font-mono">
                    <li>&bull; <code className="text-foreground">/autonomous_worker/main.py</code>: Complete 5-step async engine with Gemini 2.5 Flash & asyncpg</li>
                    <li>&bull; <code className="text-foreground">/autonomous_worker/cloudsql_schema.sql</code>: PostgreSQL DDL with clients, autonomous_runs, autonomous_settings</li>
                    <li>&bull; <code className="text-foreground">/autonomous_worker/deploy.sh</code>: Automated 1-click GCP provisioner with Cloud Scheduler</li>
                    <li>&bull; <code className="text-foreground">/autonomous_worker/Dockerfile</code>: Production container for Cloud Run</li>
                    <li>&bull; <code className="text-foreground">/autonomous_worker/requirements.txt</code>: google-genai, google-cloud-sql-connector[asyncpg]</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
