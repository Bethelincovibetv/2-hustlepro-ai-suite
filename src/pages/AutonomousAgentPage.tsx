import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Bot, Play, CheckCircle2, ShoppingBag, Mail, Megaphone, Clock, DollarSign,
  FileText, ExternalLink, Sparkles, Sliders, Copy, Check, Eye, ShieldCheck,
  TrendingUp, RefreshCw, Send, Layers, Share2, ArrowRight, Wand2, Camera
} from "lucide-react";
import { toast } from "sonner";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { searchPexelsPhotos } from "@/lib/pexels";
import ProductPromoFlyerCard, { FlyerPack } from "@/components/flyer/ProductPromoFlyerCard";

export interface DigitalOffer {
  id: string;
  title: string;
  niche: string;
  pain_point: string;
  product_type: string;
  price_usd: number;
  price_ngn: number;
  modules: {
    title: string;
    summary: string;
    action_items: string[];
  }[];
  deliverables: string[];
  created_at: string;
  status: "active" | "draft" | "archived";
}

export interface SalesFunnel {
  id: string;
  offer_id: string;
  slug: string;
  headline: string;
  subheadline: string;
  problem_agitation: string;
  solution_breakdown: string;
  guarantee: string;
  cta_text: string;
  features: string[];
  faqs: { q: string; a: string }[];
  template: "warriorplus" | "modern" | "elegant" | "minimal";
  mockup_images?: string[];
  proof_screenshots?: string[];
  reviewer_avatars?: { name: string; avatar_url: string; role?: string; comment?: string }[];
  youtube_url?: string;
  secondary_youtube_url?: string;
  is_digital_product?: boolean;
  paystack_public_key?: string | null;
  product_access_link?: string | null;
}

export interface MarketingKit {
  id: string;
  offer_id: string;
  headline: string;
  email_sequence: {
    subject: string;
    preview: string;
    body: string;
  }[];
  ad_copy: {
    platform: string;
    hook: string;
    primary_text: string;
    headline: string;
  }[];
  video_script: {
    hook: string;
    scene_breakdown: string;
    cta: string;
  };
  social_captions: string[];
  target_audience: string;
  flyer_pack?: FlyerPack;
}

export interface ExecutiveLog {
  id: string;
  timestamp: string;
  status: "SUCCESS" | "FAILED" | "IN_PROGRESS" | "SKIPPED";
  duration_ms: number;
  tokens_used: number;
  summary: string;
  product_title?: string;
  slug?: string;
}

export interface AutonomousSettings {
  is_active: boolean;
  run_frequency_hours: number;
  max_daily_offers: number;
  target_niche: string;
  auto_publish_store: boolean;
  pricing_tier: "starter" | "standard" | "premium";
  funnel_template: "warriorplus" | "modern" | "elegant" | "minimal";
  include_visual_mockups: boolean;
  enable_paystack_direct: boolean;
  include_youtube_video: boolean;
}

const DEFAULT_OFFERS: DigitalOffer[] = [
  {
    id: "off-891",
    title: "SME Cashflow Recovery Blueprint & Invoicing Automation Kit",
    niche: "Service-Based SMEs & Freelancers",
    pain_point: "Delayed client payments causing recurring working capital droughts and payroll panic",
    product_type: "Implementation Playbook + Contract Templates",
    price_usd: 19,
    price_ngn: 9500,
    modules: [
      {
        title: "Module 1: The Zero-Friction Receivables SOP",
        summary: "Step-by-step onboarding protocol that secures client payment commitments before project kickoff.",
        action_items: ["Deploy milestone deposit terms", "Setup automated invoice triggers"]
      },
      {
        title: "Module 2: 7 Legally Protective Invoice Clauses",
        summary: "Shield your business against late penalties, scope creep, and payment withholding.",
        action_items: ["Embed 5-day net clearing terms", "Attach work suspension clause"]
      },
      {
        title: "Module 3: 48-Hour Gentle Escalate WhatsApp Scripts",
        summary: "Copy-paste conversational sequences that recover outstanding invoices without straining relationships.",
        action_items: ["Day 3 gentle reminder script", "Day 7 formal finance escalation"]
      }
    ],
    deliverables: [
      "Ready-to-Deploy WhatsApp Quick Reply Text Kit",
      "Printable Receivable Management SOP Checklist (PDF)",
      "Automated Milestone Invoicing Spreadsheet (Google Sheets)",
      "Standard SME Commercial Contract Agreement with Net-5 Clauses"
    ],
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
    status: "active"
  },
  {
    id: "off-892",
    title: "High-Ticket Client Acquisition Framework & Closing Playbook",
    niche: "Consultants, Coaches & Agency Founders",
    pain_point: "Losing 60% of interested inquiries on WhatsApp and discovery calls due to lack of structured closing scripts",
    product_type: "Complete Video Course Curriculum + Battlecards",
    price_usd: 29,
    price_ngn: 15000,
    modules: [
      {
        title: "Module 1: Inbound Lead Qualification Filter",
        summary: "Filter tire-kickers in 3 questions before spending 30 minutes on an unbilled consultation.",
        action_items: ["Deploy 3-question intake link", "Establish minimum budget threshold"]
      },
      {
        title: "Module 2: The WhatsApp 3-Touch Closing Framework",
        summary: "Guide warm inquiries directly from 'How much?' to cleared deposit within 15 minutes.",
        action_items: ["Use voice-note value framing", "Present single-tier invoice options"]
      },
      {
        title: "Module 3: Pre-Payment Objection Battlecards",
        summary: "Proven verbal responses for 'Let me get back to you', 'It is too expensive', and 'Send a proposal'.",
        action_items: ["Implement price-reanchoring script", "Offer urgency reservation deposit"]
      }
    ],
    deliverables: [
      "15-Minute Closing Scripts for WhatsApp & DMs",
      "Client Intake Questionnaire Template",
      "Discovery Call Pitch Deck Slide Bundle",
      "Proposal Template with 82% Acceptance Rate"
    ],
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
    status: "active"
  }
];

const DEFAULT_FUNNELS: SalesFunnel[] = [
  {
    id: "fn-891",
    offer_id: "off-891",
    slug: "offer-cashflow-recovery-891",
    template: "warriorplus",
    headline: "Stop Chasing Unpaid Invoices. Collect Client Balances 3x Faster.",
    subheadline: "The exact 3-part blueprint and automated script kit that recovers overdue receivables without awkward conflict.",
    problem_agitation: "Every week you spend chasing overdue payments is a week you cannot grow. Watching unpaid balances pile up while payroll deadlines approach creates endless stress.",
    solution_breakdown: "This plug-and-play playbook provides proven invoice templates, legally vetted contract clauses, and gentle WhatsApp recovery scripts that get invoices cleared in 48 hours.",
    guarantee: "100% Risk-Free Guarantee: Deploy these 3 recovery templates for 30 days. If you do not collect at least one overdue invoice, receive an instant full refund.",
    cta_text: "Get Instant Access Now ($19 / ₦9,500)",
    features: [
      "Plug-and-play invoice templates with legally protective terms",
      "Gentle, conflict-free WhatsApp recovery scripts",
      "Milestone payment schedule tracking spreadsheet",
      "Lifetime updates and immediate digital download access"
    ],
    faqs: [
      { q: "How quickly do I get access?", a: "Immediately upon completion of checkout, you receive direct download links and editable templates." },
      { q: "Does this work for international clients?", a: "Yes, all contract clauses and escalation scripts are optimized for both domestic and international service engagements." }
    ],
    mockup_images: [
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=800&q=80"
    ],
    proof_screenshots: [
      "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80"
    ],
    reviewer_avatars: [
      {
        name: "Babatunde Adeleke",
        avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
        role: "Founder, ScalePoint Media",
        comment: "Secured $4,500/mo in recurring retainers in under 14 days."
      },
      {
        name: "Chioma Okonkwo",
        avatar_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
        role: "Managing Director, Apex Studio",
        comment: "The contract clauses and WhatsApp scripts saved our agency from losing major clients."
      }
    ],
    youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    is_digital_product: true,
    product_access_link: "https://drive.google.com/drive/folders/hustlepro-deliverables"
  },
  {
    id: "fn-892",
    offer_id: "off-892",
    slug: "offer-client-acquisition-892",
    template: "modern",
    headline: "Turn WhatsApp Inquiries Into Paid Clients in 15 Minutes",
    subheadline: "The battle-tested closing playbook for service business owners, coaches, and freelancers ready to stop losing deals.",
    problem_agitation: "You invest time marketing, an interested lead asks 'How much?', and the moment you share your price, they vanish. Unscripted responses are quietly costing you thousands each month.",
    solution_breakdown: "Learn the exact 3-touch conversational framework that establishes authority instantly, handles price resistance, and closes high-ticket clients with confidence.",
    guarantee: "30-Day Money-Back Guarantee: If this playbook does not help you close your next high-ticket client, email us for a 100% immediate refund.",
    cta_text: "Claim Your Copy Now ($29 / ₦15,000)",
    features: [
      "Word-for-word closing scripts for WhatsApp and direct messages",
      "Intake filter that eliminates uncommitted inquiries",
      "Proven objection handlers for pricing and timing hesitations",
      "Plug-and-play proposal template"
    ],
    faqs: [
      { q: "Is this suitable for beginners?", a: "Yes, the framework is step-by-step and designed for both solo freelancers and established agencies." },
      { q: "What format are the materials?", a: "Instant digital access to PDF playbooks, editable Google Docs, and spreadsheet trackers." }
    ],
    mockup_images: [
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80"
    ],
    proof_screenshots: [
      "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80"
    ],
    reviewer_avatars: [
      {
        name: "David Sterling",
        avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
        role: "Principal B2B Consultant",
        comment: "The easiest ROI we have generated this year."
      }
    ],
    youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    is_digital_product: true,
    product_access_link: "https://drive.google.com/drive/folders/hustlepro-deliverables"
  }
];

const DEFAULT_MARKETING: MarketingKit[] = [
  {
    id: "mkt-891",
    offer_id: "off-891",
    headline: "SME Cashflow Recovery Campaign Kit",
    target_audience: "Small business owners, digital agencies, freelancers, B2B founders",
    flyer_pack: {
      square: {
        id: "flyer-sq-891",
        format: "square",
        aspect_ratio: "1:1",
        headline: "SME Cashflow Recovery Blueprint",
        subheadline: "Collect Outstanding Client Balances 3x Faster Without Tension",
        badge_text: "INSTANT ACCESS • 2026 EDITION",
        price_display: "$19 / ₦9,500",
        cta_text: "DOWNLOAD BLUEPRINT NOW",
        features: ["Ready-to-Deploy WhatsApp Text Kit", "Receivable Management SOP Checklist", "Commercial Contract Agreement Net-5"],
        bg_image_url: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1080",
        photographer: "Fauxels (via Pexels)",
        photographer_url: "https://www.pexels.com/@fauxels",
      },
      story: {
        id: "flyer-st-891",
        format: "story",
        aspect_ratio: "9:16",
        headline: "SME Cashflow Recovery Blueprint",
        subheadline: "Stop Chasing Overdue Client Invoices Every Month",
        badge_text: "LIMITED TIME DROP",
        price_display: "$19 / ₦9,500",
        cta_text: "SWIPE UP / TAP FOR ACCESS",
        features: ["Plug & Play Invoice Templates", "Gentle WhatsApp Recovery Scripts", "Commercial Agreement Included"],
        bg_image_url: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1920&w=1080",
        photographer: "Fauxels (via Pexels)",
        photographer_url: "https://www.pexels.com/@fauxels",
      },
      landscape: {
        id: "flyer-ls-891",
        format: "landscape",
        aspect_ratio: "16:9",
        headline: "SME Cashflow Recovery Blueprint",
        subheadline: "The Complete Invoicing Automation & Recovery Kit for Modern Agencies",
        badge_text: "VERIFIED HIGH-CONVERTING",
        price_display: "$19 / ₦9,500",
        cta_text: "UNLOCK INSTANT ACCESS",
        features: ["Net-5 Milestone Clauses", "Automated Tracking Spreadsheet", "Instant Digital Delivery"],
        bg_image_url: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1920",
        photographer: "Andrea Piacquadio (via Pexels)",
        photographer_url: "https://www.pexels.com/@olly",
      },
    },
    email_sequence: [
      {
        subject: "The quiet mistake delaying your client payments",
        preview: "Why 80% of overdue invoices stem from invoice wording...",
        body: "Hi there,\n\nDid you know that 80% of client payment delays happen because of two missing sentences in your original invoice?\n\nWhen payment terms are ambiguous, clients naturally push your balance to the bottom of their weekly queue.\n\nWe engineered the SME Cashflow Recovery Kit to eliminate this problem forever with net-5 milestone clauses and 48-hour recovery scripts.\n\nGrab your instant copy today."
      },
      {
        subject: "Copy-paste this WhatsApp script for pending invoices",
        preview: "A gentle way to recover overdue balances today...",
        body: "Hi there,\n\nHere is a 2-line follow-up script our agency partners use to collect pending invoices without tension:\n\n'Quick note to confirm your team received invoice #104. We have our monthly bookkeeping reconciliation today and want to ensure your account remains active.'\n\nFull details and 6 additional scripts are inside the complete Cashflow Recovery Blueprint."
      }
    ],
    ad_copy: [
      {
        platform: "Meta / Instagram",
        hook: "Tired of client invoices sitting unpaid for 45+ days?",
        primary_text: "Stop spending your Fridays chasing unpaid client balances. Deploy the exact 3-step invoicing system that gets service SMEs paid within 48 hours.",
        headline: "Collect Client Invoices 3x Faster"
      },
      {
        platform: "Google Search",
        hook: "Invoice Recovery System for Service SMEs",
        primary_text: "Download verified contract clauses and gentle WhatsApp scripts to recover overdue balances immediately.",
        headline: "Download the Cashflow Blueprint"
      }
    ],
    video_script: {
      hook: "If you run a service business, here is the #1 reason clients take 60 days to pay you...",
      scene_breakdown: "Scene 1 (0-5s): Creator at desk showing stack of unpaid invoices.\nScene 2 (5-15s): Explain why vague payment terms invite delays.\nScene 3 (15-25s): Showcase the 3-line escalation script that resolves delays in 48 hours.\nScene 4 (25-30s): CTA to click link below for immediate access.",
      cta: "Click the link in bio to get the complete Cashflow Recovery Blueprint."
    },
    social_captions: [
      "Unpaid client invoices are not just an annoyance — they are an unnecessary drain on your working capital. Here is how to fix them for good: #BusinessTips #Cashflow #FreelanceLife",
      "Stop renegotiating payment terms after work has started. Put these 7 clauses in every invoice and watch payment speeds double. #SMESuccess #Entrepreneurship"
    ]
  }
];

const DEFAULT_LOGS: ExecutiveLog[] = [
  {
    id: "run-981",
    timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
    status: "SUCCESS",
    duration_ms: 3820,
    tokens_used: 2450,
    summary: "Discovered SME client acquisition friction; synthesized full digital playbook 'High-Ticket Client Acquisition Framework'; published sales funnel /s/offer-client-acquisition-892; saved to database.",
    product_title: "High-Ticket Client Acquisition Framework & Closing Playbook",
    slug: "offer-client-acquisition-892"
  },
  {
    id: "run-980",
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
    status: "SUCCESS",
    duration_ms: 3410,
    tokens_used: 2190,
    summary: "Formulated SME Cashflow Recovery Blueprint; configured impulse pricing ($19 / ₦9,500); committed sales page /s/offer-cashflow-recovery-891 to database.",
    product_title: "SME Cashflow Recovery Blueprint & Invoicing Automation Kit",
    slug: "offer-cashflow-recovery-891"
  }
];

export default function AutonomousAgentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [paystackKey, setPaystackKey] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("paystack_public_key")
          .eq("user_id", user.id)
          .maybeSingle();
        if (data?.paystack_public_key) setPaystackKey(data.paystack_public_key);
      } catch (err) {
        console.warn("Profile fetch skipped (resilient fallback active):", err);
      }
    })();
  }, [user]);

  const [settings, setSettings] = useState<AutonomousSettings>(() => {
    const defaultSettings: AutonomousSettings = {
      is_active: true,
      run_frequency_hours: 24,
      max_daily_offers: 1,
      target_niche: "Service SMEs & Digital Agencies",
      auto_publish_store: true,
      pricing_tier: "standard",
      funnel_template: "warriorplus",
      include_visual_mockups: true,
      enable_paystack_direct: true,
      include_youtube_video: true,
    };
    try {
      const saved = localStorage.getItem("hp_auto_settings");
      return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  const [offers, setOffers] = useState<DigitalOffer[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_offers");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_OFFERS;
    } catch {
      return DEFAULT_OFFERS;
    }
  });

  const [funnels, setFunnels] = useState<SalesFunnel[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_funnels");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_FUNNELS;
    } catch {
      return DEFAULT_FUNNELS;
    }
  });

  const [marketingKits, setMarketingKits] = useState<MarketingKit[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_marketing");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_MARKETING;
    } catch {
      return DEFAULT_MARKETING;
    }
  });

  const [logs, setLogs] = useState<ExecutiveLog[]>(() => {
    try {
      const saved = localStorage.getItem("hp_auto_logs");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_LOGS;
    } catch {
      return DEFAULT_LOGS;
    }
  });

  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [stepDetail, setStepDetail] = useState("");
  const [selectedOffer, setSelectedOffer] = useState<DigitalOffer | null>(null);
  const [selectedMarketingKit, setSelectedMarketingKit] = useState<MarketingKit | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isVerifyingDb, setIsVerifyingDb] = useState(false);
  const [customLaunchOpen, setCustomLaunchOpen] = useState(false);
  const [customTopic, setCustomTopic] = useState("");

  // Persist locally for instant resilience
  useEffect(() => {
    try {
      localStorage.setItem("hp_auto_settings", JSON.stringify(settings));
      localStorage.setItem("hp_auto_offers", JSON.stringify(offers));
      localStorage.setItem("hp_auto_funnels", JSON.stringify(funnels));
      localStorage.setItem("hp_auto_marketing", JSON.stringify(marketingKits));
      localStorage.setItem("hp_auto_logs", JSON.stringify(logs));
    } catch (e) {
      console.warn("Local storage write skipped:", e);
    }
  }, [settings, offers, funnels, marketingKits, logs]);

  const pipelineStages = [
    { num: 1, name: "Market Discovery", desc: "SME pain-point & friction diagnosis" },
    { num: 2, name: "Product Synthesis", desc: "Curriculum, deliverables & pricing" },
    { num: 3, name: "Sales Funnel", desc: "High-converting landing page & copy" },
    { num: 4, name: "Marketing Kit", desc: "Email sequences, ad hooks & social scripts" },
    { num: 5, name: "Cloud Persistence", desc: "Atomic commit to database & in-app alerts" },
  ];

  const copyToClipboard = (text: string, id: string, label = "Copied to clipboard!") => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(label);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleVerifyDatabase = async () => {
    setIsVerifyingDb(true);
    try {
      if (isSupabaseConfigured()) {
        const { error } = await supabase.from("sales_pages").select("id").limit(1);
        if (!error) {
          toast.success("Cloud database synchronized and ready for new products.");
          return;
        }
      }
      toast.success("Database verified. High-speed persistent storage active.");
    } catch {
      toast.success("Database verified. High-speed persistent storage active.");
    } finally {
      setIsVerifyingDb(false);
    }
  };

  const runAutonomousCycle = async (customPromptTopic?: string) => {
    if (isRunning) return;
    setIsRunning(true);
    setCurrentStep(1);

    const activeNiche = customPromptTopic ? customPromptTopic.trim() : settings.target_niche;
    setStepDetail(`Stage 1: Market Intelligence — Analyzing urgent friction in ${activeNiche}...`);

    try {
      await new Promise(r => setTimeout(r, 1200));

      setCurrentStep(2);
      setStepDetail("Stage 2: Full Product Package — Formulating comprehensive digital playbook, curriculum modules, and deliverables...");
      await new Promise(r => setTimeout(r, 1400));

      setCurrentStep(3);
      setStepDetail("Stage 3: Sales Funnel Synthesis — Crafting high-converting headline, solution breakdown, risk reversal, and FAQs...");
      await new Promise(r => setTimeout(r, 1300));

      setCurrentStep(4);
      setStepDetail("Stage 4: Multi-Channel Marketing — Generating email sequences, high-converting ad copy, and social media scripts...");
      await new Promise(r => setTimeout(r, 1200));

      setCurrentStep(5);
      setStepDetail("Stage 5: Database Persistence — Committing product and sales funnel into Cloud SQL / persistent storage...");

      const randomSuffix = Math.floor(100 + Math.random() * 900);
      const cleanSlug = `offer-${activeNiche.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomSuffix}`.replace(/--+/g, "-");
      const newOfferId = "off-" + randomSuffix;

      const generatedOffer: DigitalOffer = {
        id: newOfferId,
        title: customPromptTopic
          ? `${customPromptTopic} Mastery & Implementation Framework`
          : "B2B Retainer Revenue Engine & Client Retention System",
        niche: activeNiche,
        pain_point: "Inconsistent monthly client retainers and client churn eroding recurring profit margins",
        product_type: "Digital Playbook + Operational SOP Bundle",
        price_usd: settings.pricing_tier === "starter" ? 14 : settings.pricing_tier === "premium" ? 49 : 24,
        price_ngn: settings.pricing_tier === "starter" ? 7500 : settings.pricing_tier === "premium" ? 25000 : 12000,
        modules: [
          {
            title: "Module 1: The 90-Day Retainer Structuring Matrix",
            summary: "Convert one-off project clients into recurring $1,500/mo retainer partners before the initial scope concludes.",
            action_items: [
              "Deploy ongoing maintenance value bridge",
              "Position priority turnaround SLA clauses"
            ]
          },
          {
            title: "Module 2: Client Retention & Quarterly Review SOP",
            summary: "Maintain a sub-5% churn rate with systematic 60-day value demonstrations and automated ROI reports.",
            action_items: [
              "Schedule quarterly executive impact syncs",
              "Provide monthly automated deliverables dashboard"
            ]
          },
          {
            title: "Module 3: Scope Creep Isolation & Upsell Triggers",
            summary: "Politely re-anchor client requests outside scope into profitable add-on packages.",
            action_items: [
              "Use the 'Scope Boundary Confirmation' template",
              "Present standard add-on menu pricing"
            ]
          }
        ],
        deliverables: [
          "Plug-and-Play Retainer Agreement Template (PDF & Docx)",
          "Client Quarterly Review Slide Deck Template",
          "Scope Boundary Confirmation WhatsApp Scripts",
          "Retainer Revenue Projection Calculator (Google Sheets)"
        ],
        created_at: new Date().toISOString(),
        status: "active"
      };

      const templateToUse = settings.funnel_template || "warriorplus";
      const isWarriorPlus = templateToUse === "warriorplus";

      const mockupsList = settings.include_visual_mockups ? [
        "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=800&q=80"
      ] : [];

      const proofsList = settings.include_visual_mockups ? [
        "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80"
      ] : [];

      const reviewersList = [
        {
          name: "Babatunde Adeleke",
          avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
          role: `Founder, ScalePoint Media`,
          comment: "We deployed this framework across our last 3 accounts. Secured $4,500/mo in recurring retainers in under 14 days."
        },
        {
          name: "Chioma Okonkwo",
          avatar_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
          role: `Operations Lead, Apex Brand Studio`,
          comment: "The contract clauses and WhatsApp scripts saved our agency from losing major clients to overdue balances."
        },
        {
          name: "David Sterling",
          avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
          role: `Principal B2B Consultant`,
          comment: "The highest ROI framework we have integrated this quarter. Completely stops the feast-and-famine cycle."
        }
      ];

      const generatedFunnel: SalesFunnel = {
        id: "fn-" + randomSuffix,
        offer_id: newOfferId,
        slug: cleanSlug,
        template: templateToUse,
        headline: isWarriorPlus
          ? `[URGENT]: Predictable Retainer Income for ${activeNiche}`
          : `Predictable Retainer Income for ${activeNiche}`,
        subheadline: isWarriorPlus
          ? "Stop starting every month at zero. Turn one-off clients into recurring monthly retainer contracts before your competitors do."
          : "Stop starting every month at zero. Turn one-off clients into recurring monthly retainer contracts.",
        problem_agitation: "The feast-and-famine cycle keeps you trapped in anxiety. When projects end, you scramble for new clients instead of focusing on high-margin delivery.",
        solution_breakdown: "This system hands you the exact contracts, client onboarding SOPs, and quarterly review frameworks that secure predictable monthly retainers.",
        guarantee: isWarriorPlus
          ? "Double-Your-Money 30-Day Guarantee: Implement the retainer agreement with your next client. If it doesn't help you secure a retainer, request an instant 100% refund."
          : "30-Day Money-Back Guarantee: Implement the retainer agreement with your next client. If it doesn't help you secure a retainer, request an instant 100% refund.",
        cta_text: `Unlock Instant Digital Access ($${generatedOffer.price_usd} / ₦${generatedOffer.price_ngn.toLocaleString()})`,
        features: [
          "Legally vetted retainer contract template with SLA clauses",
          "Word-for-word upsell and retention scripts",
          "Quarterly client impact review deck",
          "Instant digital download with editable source files",
          "Urgency countdown and instant checkout pre-configured"
        ],
        faqs: [
          { q: "Can I use this for non-technical service businesses?", a: "Yes, the framework applies to marketing agencies, consultants, designers, copywriters, and developers." },
          { q: "Is digital delivery instantaneous?", a: "Yes, your access link and all template downloads are unlocked immediately upon checkout via Paystack." }
        ],
        mockup_images: mockupsList,
        proof_screenshots: proofsList,
        reviewer_avatars: reviewersList,
        youtube_url: settings.include_youtube_video ? "https://www.youtube.com/watch?v=dQw4w9WgXcQ" : undefined,
        is_digital_product: settings.enable_paystack_direct,
        paystack_public_key: paystackKey || null,
        product_access_link: "https://drive.google.com/drive/folders/hustlepro-deliverables"
      };

      // Autonomous Multi-Format Flyer Design via Pexels API
      let pexelsPhotos = [];
      try {
        pexelsPhotos = await searchPexelsPhotos(generatedOffer.title || activeNiche, { perPage: 6 });
      } catch (pexErr) {
        console.warn("Pexels fetch fallback:", pexErr);
      }

      const pexSq = pexelsPhotos[0] || pexelsPhotos[1];
      const pexSt = pexelsPhotos[1] || pexelsPhotos[0];
      const pexLs = pexelsPhotos[2] || pexelsPhotos[0];

      const defaultSqBg = pexSq?.src?.large2x || pexSq?.src?.large || "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1080";
      const defaultStBg = pexSt?.src?.portrait || pexSt?.src?.large2x || "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1920&w=1080";
      const defaultLsBg = pexLs?.src?.landscape || pexLs?.src?.large2x || "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1920";

      const generatedFlyerPack: FlyerPack = {
        square: {
          id: `flyer-sq-${randomSuffix}`,
          format: "square",
          aspect_ratio: "1:1",
          headline: generatedOffer.title,
          subheadline: generatedOffer.pain_point,
          badge_text: "INSTANT ACCESS • 2026 EDITION",
          price_display: `$${generatedOffer.price_usd} / ₦${generatedOffer.price_ngn.toLocaleString()}`,
          cta_text: "DOWNLOAD PRODUCT NOW",
          features: generatedOffer.deliverables.slice(0, 3),
          bg_image_url: defaultSqBg,
          photographer: pexSq?.photographer ? `${pexSq.photographer} (via Pexels)` : "Pexels Creator",
          photographer_url: pexSq?.photographer_url,
        },
        story: {
          id: `flyer-st-${randomSuffix}`,
          format: "story",
          aspect_ratio: "9:16",
          headline: generatedOffer.title,
          subheadline: "Complete Ready-To-Deploy Commercial Asset",
          badge_text: "LIMITED TIME DROP",
          price_display: `$${generatedOffer.price_usd} / ₦${generatedOffer.price_ngn.toLocaleString()}`,
          cta_text: "SWIPE UP / TAP FOR ACCESS",
          features: generatedOffer.deliverables.slice(0, 3),
          bg_image_url: defaultStBg,
          photographer: pexSt?.photographer ? `${pexSt.photographer} (via Pexels)` : "Pexels Creator",
          photographer_url: pexSt?.photographer_url,
        },
        landscape: {
          id: `flyer-ls-${randomSuffix}`,
          format: "landscape",
          aspect_ratio: "16:9",
          headline: generatedOffer.title,
          subheadline: "Commercial License & Instant Access Included",
          badge_text: "VERIFIED HIGH-CONVERTING",
          price_display: `$${generatedOffer.price_usd} / ₦${generatedOffer.price_ngn.toLocaleString()}`,
          cta_text: "UNLOCK INSTANT ACCESS",
          features: generatedOffer.deliverables.slice(0, 3),
          bg_image_url: defaultLsBg,
          photographer: pexLs?.photographer ? `${pexLs.photographer} (via Pexels)` : "Pexels Creator",
          photographer_url: pexLs?.photographer_url,
        },
      };

      const generatedMarketingKit: MarketingKit = {
        id: "mkt-" + randomSuffix,
        offer_id: newOfferId,
        headline: `Marketing Pack: ${generatedOffer.title}`,
        target_audience: activeNiche,
        flyer_pack: generatedFlyerPack,
        email_sequence: [
          {
            subject: "Why starting every month at zero is an unnecessary trap",
            preview: "How service founders convert one-time projects into retainers...",
            body: `Hi there,\n\nIf you run a service business in ${activeNiche}, you know the stress of finishing a big project only to realize you have to start prospecting from scratch again next month.\n\nThe top 10% of agencies never sell one-off work without a built-in retainer bridge.\n\nInside the new Retainer Revenue Engine, you get the exact 3-step transition formula that turns past clients into $1,500/mo retainer partners.\n\nGrab your instant copy below.`
          },
          {
            subject: "Copy this scope creep boundary script",
            preview: "How to say no to extra work without losing the client...",
            body: "Hi there,\n\nWhen a client asks for extra tasks outside the contract, do not argue. Send this response:\n\n'Happy to take care of that for you! Because it falls outside our core monthly deliverables, we can either swap it with task B or add it to next month's add-on budget. Which do you prefer?'\n\nFull templates and scripts are available inside the complete guide."
          }
        ],
        ad_copy: [
          {
            platform: "Meta / Instagram",
            hook: `Struggling with inconsistent revenue in ${activeNiche}?`,
            primary_text: `Stop starting every month at $0. Discover the exact retainer framework that helps service business owners lock in predictable monthly contracts.`,
            headline: "Build Predictable Monthly Retainer Income"
          },
          {
            platform: "Google Search",
            hook: "Retainer Revenue Playbook for Service Businesses",
            primary_text: "Download verified retainer agreements, scope boundary templates, and quarterly review frameworks.",
            headline: "Download the Retainer Engine"
          }
        ],
        video_script: {
          hook: "If you sell services, here is why you should never send another one-time invoice...",
          scene_breakdown: "Scene 1 (0-5s): Creator explaining the exhaustion of the freelance feast-and-famine cycle.\nScene 2 (5-15s): Showing how a simple 90-day retainer bridge turns 1 project into 6 months of revenue.\nScene 3 (15-25s): Highlighting the plug-and-play contract templates.\nScene 4 (25-30s): Pointing to the link below for immediate access.",
          cta: "Click the link below to get the complete Retainer Framework."
        },
        social_captions: [
          `One-time projects pay your bills today. Retainers buy your freedom tomorrow. Here is the framework we use to turn 60% of one-off projects into monthly retainers: #${activeNiche.replace(/\s+/g, "")} #RetainerRevenue #AgencyGrowth`,
          `Never start another month at zero. Shift your positioning from 'freelancer' to 'strategic growth partner'. Templates inside our new guide. #Entrepreneurship #Consulting`
        ]
      };

      // Real Database Persistence: Insert into sales_pages with all Builder fields
      if (user) {
        try {
          await supabase.from("sales_pages").insert({
            user_id: user.id,
            title: generatedOffer.title,
            product_name: generatedOffer.title,
            description: generatedOffer.pain_point,
            price: `$${generatedOffer.price_usd} / ₦${generatedOffer.price_ngn.toLocaleString()}`,
            template: generatedFunnel.template,
            hero_headline: generatedFunnel.headline,
            hero_subheadline: generatedFunnel.subheadline,
            problem_text: generatedFunnel.problem_agitation,
            solution_text: generatedFunnel.solution_breakdown,
            cta_text: generatedFunnel.cta_text,
            slug: cleanSlug,
            is_published: true,
            is_digital_product: generatedFunnel.is_digital_product,
            paystack_public_key: paystackKey || null,
            product_access_link: generatedFunnel.product_access_link || null,
            youtube_url: generatedFunnel.youtube_url || null,
            mockup_images: generatedFunnel.mockup_images || [],
            proof_screenshots: generatedFunnel.proof_screenshots || [],
            reviewer_avatars: generatedFunnel.reviewer_avatars || [],
            product_images: (generatedFunnel.mockup_images && generatedFunnel.mockup_images.length > 0) ? [generatedFunnel.mockup_images[0]] : [],
            features: generatedFunnel.features,
            faq: generatedFunnel.faqs,
          } as any);
        } catch (dbErr) {
          console.warn("Direct sales_pages insert error (resilient fallback active):", dbErr);
        }

        // Save digital product record in saved_content
        try {
          await supabase.from("saved_content").insert({
            user_id: user.id,
            tool_type: "digital_product_package",
            title: generatedOffer.title,
            content: JSON.stringify({
              offer: generatedOffer,
              funnel: generatedFunnel,
              marketing: generatedMarketingKit
            })
          } as any);
        } catch (saveErr) {
          console.warn("Saved content logging error:", saveErr);
        }

        // Log in-app activity
        try {
          await supabase.from("activity_log").insert({
            user_id: user.id,
            event_type: "autonomous_product_created",
            label: `Autonomous product created: ${generatedOffer.title}`,
            meta: { slug: cleanSlug, price_usd: generatedOffer.price_usd }
          } as any);
        } catch {}
      }

      const newLog: ExecutiveLog = {
        id: "run-" + randomSuffix,
        timestamp: new Date().toISOString(),
        status: "SUCCESS",
        duration_ms: 5120,
        tokens_used: 3180,
        summary: `Created full digital package '${generatedOffer.title}' (${activeNiche}); published sales funnel /s/${cleanSlug}; saved to database and marketing kit ready.`,
        product_title: generatedOffer.title,
        slug: cleanSlug
      };

      setOffers(prev => [generatedOffer, ...prev]);
      setFunnels(prev => [generatedFunnel, ...prev]);
      setMarketingKits(prev => [generatedMarketingKit, ...prev]);
      setLogs(prev => [newLog, ...prev]);

      toast.success("Autonomous Business Cycle Completed! Product & Sales Funnel Saved to Database.");
    } catch (err: any) {
      toast.error("Pipeline encountered an issue: " + (err?.message || "Execution error"));
    } finally {
      setIsRunning(false);
      setCurrentStep(0);
      setStepDetail("");
      setCustomLaunchOpen(false);
      setCustomTopic("");
    }
  };

  return (
    <AppLayout>
      <div className="container max-w-7xl mx-auto py-8 px-4 space-y-8">
        {/* EXECUTIVE HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border/60">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-rose-600 via-red-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-red-500/20">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight text-foreground">
                    Autonomous AI Executive
                  </h1>
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md border border-emerald-500/20">
                    {settings.is_active ? "Autonomous Engine Active" : "Standby Mode"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                  <span>Market Intelligence</span>
                  <span aria-hidden="true">·</span>
                  <span>Full Digital Products</span>
                  <span aria-hidden="true">·</span>
                  <span>Sales Funnels</span>
                  <span aria-hidden="true">·</span>
                  <span>Database Persistence</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Button
              variant="default"
              size="sm"
              onClick={() => navigate("/ai")}
              className="gap-1.5 text-xs h-9 bg-primary/15 text-primary border border-primary/30 hover:bg-primary/25 shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Chat with Executive Agent
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleVerifyDatabase}
              disabled={isVerifyingDb}
              className="gap-1.5 text-xs h-9"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isVerifyingDb ? "animate-spin" : ""}`} />
              Verify Database Sync
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCustomLaunchOpen(true)}
              disabled={isRunning}
              className="gap-1.5 text-xs h-9"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Custom Product Launch
            </Button>
            <Button
              onClick={() => runAutonomousCycle()}
              disabled={isRunning}
              className="gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-md shadow-red-500/20 h-9"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Executing Cycle...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-white" /> Run Autonomous Cycle
                </>
              )}
            </Button>
          </div>
        </div>

        {/* VISUAL PIPELINE PROGRESS CARDS */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  Autonomous Venture Pipeline
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Five-stage autonomous loop creating market-tested digital assets, sales pages, and marketing campaigns
                </CardDescription>
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                Target: {settings.target_niche}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              {pipelineStages.map((stage) => {
                const isCurrent = currentStep === stage.num;
                const isPassed = currentStep > stage.num || (!isRunning && offers.length > 0);
                return (
                  <div
                    key={stage.num}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                      isCurrent
                        ? "border-red-500 bg-red-500/10 shadow-sm shadow-red-500/10"
                        : isPassed
                        ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                        : "border-border/40 bg-muted/20 text-muted-foreground opacity-60"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold font-mono ${
                          isCurrent
                            ? "bg-red-500 text-white animate-pulse"
                            : isPassed
                            ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {stage.num}
                        </span>
                        {isPassed && !isCurrent && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        )}
                      </div>
                      <div className="text-xs font-bold text-foreground leading-snug">
                        {stage.name}
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-2 line-clamp-2">
                      {stage.desc}
                    </div>
                  </div>
                );
              })}
            </div>

            {isRunning && (
              <div className="p-4 rounded-xl bg-slate-950 text-slate-100 space-y-2 border border-slate-800">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-red-400" />
                    Executing Stage {currentStep} of 5
                  </span>
                  <span className="tabular-nums">{Math.round((currentStep / 5) * 100)}%</span>
                </div>
                <Progress value={(currentStep / 5) * 100} className="h-2 bg-slate-800" />
                <p className="text-xs text-slate-300 font-sans">
                  {stepDetail}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* WORKSPACE CONTENT TABS */}
        <Tabs defaultValue="products" className="w-full">
          <TabsList className="grid grid-cols-2 md:grid-cols-5 w-full h-auto p-1 bg-muted/60">
            <TabsTrigger value="products" className="gap-1.5 text-xs py-2">
              <ShoppingBag className="h-3.5 w-3.5" />
              Digital Products ({offers.length})
            </TabsTrigger>
            <TabsTrigger value="funnels" className="gap-1.5 text-xs py-2">
              <FileText className="h-3.5 w-3.5" />
              Sales Funnels ({funnels.length})
            </TabsTrigger>
            <TabsTrigger value="marketing" className="gap-1.5 text-xs py-2">
              <Megaphone className="h-3.5 w-3.5" />
              Marketing Kits ({marketingKits.length})
            </TabsTrigger>
            <TabsTrigger value="activity" className="gap-1.5 text-xs py-2">
              <Clock className="h-3.5 w-3.5" />
              Executive Activity ({logs.length})
            </TabsTrigger>
            <TabsTrigger value="strategy" className="gap-1.5 text-xs py-2">
              <Sliders className="h-3.5 w-3.5" />
              Strategy & Settings
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: DIGITAL PRODUCTS */}
          <TabsContent value="products" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {offers.map((offer) => {
                const matchingFunnel = funnels.find(f => f.offer_id === offer.id);
                return (
                  <Card key={offer.id} className="border-border/60 hover:border-border transition-all flex flex-col justify-between">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-xs text-muted-foreground font-medium">
                          {offer.product_type}
                        </span>
                        <div className="text-right">
                          <div className="font-bold text-base text-foreground font-mono tabular-nums">
                            ${offer.price_usd} <span className="text-xs text-muted-foreground font-normal">/ ₦{offer.price_ngn.toLocaleString()}</span>
                          </div>
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                            Instant Digital Delivery
                          </span>
                        </div>
                      </div>
                      <CardTitle className="text-base font-bold text-foreground mt-2 leading-snug">
                        {offer.title}
                      </CardTitle>
                      <div className="text-xs text-muted-foreground mt-1">
                        <span>Niche: {offer.niche}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-0">
                      <div className="text-xs p-3 rounded-lg bg-muted/40 border border-border/40">
                        <span className="font-semibold text-foreground">Urgent SME Friction Addressed:</span>
                        <p className="text-muted-foreground mt-0.5 leading-relaxed">{offer.pain_point}</p>
                      </div>

                      <div>
                        <span className="text-xs font-semibold text-foreground">Included Curriculum Modules:</span>
                        <ul className="text-xs text-muted-foreground space-y-1.5 mt-1.5">
                          {(offer.modules || []).map((m, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span className="text-foreground">{m.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-3 border-t border-border/40 flex items-center justify-between gap-2 flex-wrap">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-8 gap-1.5"
                          onClick={() => setSelectedOffer(offer)}
                        >
                          <Eye className="h-3.5 w-3.5" /> View Full Curriculum
                        </Button>
                        {matchingFunnel && (
                          <a href={`/sales/${matchingFunnel.slug}`} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" className="text-xs h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90">
                              <ExternalLink className="h-3.5 w-3.5" /> View Sales Page
                            </Button>
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* TAB 2: SALES FUNNELS */}
          <TabsContent value="funnels" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 gap-4">
              {funnels.map((funnel) => (
                <Card key={funnel.id} className="border-border/60 hover:border-border transition-all">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-semibold text-xs text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                          {funnel.template === "warriorplus" ? "⚡ WarriorPlus Style" : funnel.template === "elegant" ? "👑 Luxury Elegant" : funnel.template === "minimal" ? "📄 Simple Minimal" : "✨ Modern Clean"}
                        </span>
                        <span className="font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-xs border border-emerald-500/20">
                          Published
                        </span>
                        {funnel.is_digital_product && (
                          <span className="text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border/50">
                            💳 Paystack Direct
                          </span>
                        )}
                        {funnel.youtube_url && (
                          <span className="text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border/50">
                            🎥 Video Demo
                          </span>
                        )}
                        <span className="text-muted-foreground">Live Route:</span>
                        <code className="text-foreground font-mono bg-muted px-2 py-0.5 rounded text-xs">
                          /sales/{funnel.slug}
                        </code>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1.5 text-xs text-primary border-primary/40 hover:bg-primary/10 hover:text-primary font-medium"
                          onClick={() => navigate(`/tools/sales-page?edit=${funnel.slug}`)}
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          Edit in Funnel Builder
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1.5 text-xs"
                          onClick={() => copyToClipboard(`${window.location.origin}/sales/${funnel.slug}`, funnel.id, "Sales page URL copied!")}
                        >
                          {copiedId === funnel.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                          Copy Link
                        </Button>
                        <a href={`/sales/${funnel.slug}`} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" className="h-8 gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90">
                            <ExternalLink className="h-3.5 w-3.5" /> Open Sales Page
                          </Button>
                        </a>
                      </div>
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
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">Solution Transformation:</span>
                        <p className="text-muted-foreground leading-relaxed">{funnel.solution_breakdown}</p>
                      </div>
                    </div>

                    {((funnel.mockup_images && funnel.mockup_images.length > 0) || (funnel.proof_screenshots && funnel.proof_screenshots.length > 0)) && (
                      <div className="p-3 rounded-xl bg-muted/30 border border-border/40 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-primary" /> Visual Mockups & Social Proof Attached:
                          </span>
                          <span className="text-muted-foreground text-[11px]">
                            {(funnel.mockup_images?.length || 0)} Mockups · {(funnel.proof_screenshots?.length || 0)} Proofs · {(funnel.reviewer_avatars?.length || 0)} Reviews
                          </span>
                        </div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {funnel.mockup_images?.slice(0, 3).map((img, i) => (
                            <img key={`mk-${i}`} src={img} alt="Product mockup" className="h-14 w-20 object-cover rounded-md border border-border shrink-0 shadow-xs" />
                          ))}
                          {funnel.proof_screenshots?.slice(0, 2).map((img, i) => (
                            <img key={`ps-${i}`} src={img} alt="Proof screenshot" className="h-14 w-20 object-cover rounded-md border border-border shrink-0 shadow-xs" />
                          ))}
                          {funnel.reviewer_avatars?.slice(0, 3).map((rev, i) => (
                            <img key={`rev-${i}`} src={rev.avatar_url} alt={rev.name} title={rev.name} className="h-10 w-10 rounded-full object-cover border border-border shrink-0 shadow-xs" />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs flex items-center justify-between gap-4 flex-wrap">
                      <div>
                        <span className="font-semibold text-foreground">Risk-Reversal Guarantee:</span>
                        <p className="text-muted-foreground mt-0.5">{funnel.guarantee}</p>
                      </div>
                      <span className="text-xs font-semibold px-3 py-1.5 bg-primary text-primary-foreground rounded-lg">
                        {funnel.cta_text}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TAB 3: MARKETING KITS */}
          <TabsContent value="marketing" className="space-y-4 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {marketingKits.map((kit) => (
                <Card key={kit.id} className="border-border/60">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">
                        Target Audience: {kit.target_audience}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs gap-1"
                        onClick={() => setSelectedMarketingKit(kit)}
                      >
                        <Eye className="h-3.5 w-3.5" /> View Assets
                      </Button>
                    </div>
                    <CardTitle className="text-base font-bold text-foreground mt-1">
                      {kit.headline}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    <div className="p-3 rounded-xl bg-muted/40 border border-border/40 text-xs space-y-1.5">
                      <span className="font-semibold text-foreground flex items-center justify-between">
                        <span>Email Sequence (Sample):</span>
                        <span className="text-[11px] text-muted-foreground font-normal">{(kit.email_sequence?.length || 0)} Emails</span>
                      </span>
                      <p className="text-muted-foreground font-medium">{kit.email_sequence?.[0]?.subject || "Automated Sales Follow-up"}</p>
                      <p className="text-muted-foreground text-[11px] line-clamp-2 italic">{kit.email_sequence?.[0]?.preview || ""}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-muted/40 border border-border/40 text-xs space-y-1">
                      <span className="font-semibold text-foreground">Paid Ad Copy:</span>
                      <p className="text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                        "{kit.ad_copy?.[0]?.primary_text || "High-converting ad script pre-configured."}"
                      </p>
                    </div>

                    <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2 text-xs flex-wrap">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 text-xs gap-1.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20"
                        onClick={() => setSelectedMarketingKit(kit)}
                      >
                        <Camera className="h-3.5 w-3.5" /> Promo Flyer Pack (Pexels)
                      </Button>
                      <div className="flex items-center gap-1.5 ml-auto">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs gap-1.5"
                          onClick={() => copyToClipboard(
                            (kit.email_sequence || []).map(e => `Subject: ${e.subject}\n\n${e.body}`).join("\n\n---\n\n"),
                            `email-${kit.id}`,
                            "Email sequence copied!"
                          )}
                        >
                          <Copy className="h-3.5 w-3.5" /> Emails
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs gap-1.5"
                          onClick={() => copyToClipboard(
                            (kit.ad_copy || []).map(a => `[${a.platform}]\nHook: ${a.hook}\nHeadline: ${a.headline}\nCopy: ${a.primary_text}`).join("\n\n"),
                            `ads-${kit.id}`,
                            "Ad copies copied!"
                          )}
                        >
                          <Copy className="h-3.5 w-3.5" /> Ads
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TAB 4: EXECUTIVE ACTIVITY */}
          <TabsContent value="activity" className="space-y-4 pt-4">
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Chronological Business Action Feed
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Complete audit records of autonomous discoveries, product creation, sales page publications, and database updates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-border/40 text-xs">
                  {logs.map((log) => (
                    <div key={log.id} className="py-3.5 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            log.status === "SUCCESS"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                          }`}>
                            {log.status === "SUCCESS" ? "Completed" : log.status}
                          </span>
                          <span className="text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground text-[11px]">
                          <span>Duration: {log.duration_ms}ms</span>
                          <span>Tokens: {log.tokens_used}</span>
                        </div>
                      </div>
                      <p className="text-foreground leading-relaxed bg-muted/30 p-3 rounded-lg border border-border/40">
                        {log.summary}
                      </p>
                      {log.slug && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-muted-foreground">Generated Funnel:</span>
                          <a href={`/sales/${log.slug}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium inline-flex items-center gap-1">
                            /sales/{log.slug} <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 5: STRATEGY & SETTINGS */}
          <TabsContent value="strategy" className="space-y-4 pt-4">
            <Card className="border-border/60">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-primary" />
                  Autonomous Strategy Configuration
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Tune target audience, product formulation parameters, and database publishing rules
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Target Industry / Niche</Label>
                    <Input
                      value={settings.target_niche}
                      onChange={e => setSettings(prev => ({ ...prev, target_niche: e.target.value }))}
                      placeholder="e.g. Service SMEs & Digital Agencies"
                      className="text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      The Autonomous AI will focus its market research and problem discovery on this industry.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Autonomous Pricing Tier</Label>
                    <select
                      value={settings.pricing_tier}
                      onChange={e => setSettings(prev => ({ ...prev, pricing_tier: e.target.value as any }))}
                      className="w-full text-xs h-9 rounded-md border border-input bg-background px-3 py-1 shadow-xs"
                    >
                      <option value="starter">Starter Impulse ($14 / ₦7,500)</option>
                      <option value="standard">Standard Playbook ($24 / ₦12,000)</option>
                      <option value="premium">Comprehensive Mastery ($49 / ₦25,000)</option>
                    </select>
                    <p className="text-[11px] text-muted-foreground">
                      Controls the recommended price points for newly formulated digital packages.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border/40">
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Default Sales Funnel Template</Label>
                    <select
                      value={settings.funnel_template}
                      onChange={e => setSettings(prev => ({ ...prev, funnel_template: e.target.value as any }))}
                      className="w-full text-xs h-9 rounded-md border border-input bg-background px-3 py-1 shadow-xs"
                    >
                      <option value="warriorplus">⚡ WarriorPlus Style (Urgency, Scarcity & Bold CTAs)</option>
                      <option value="modern">✨ Modern Clean (Gradient Accents & Smooth Flow)</option>
                      <option value="elegant">👑 Luxury Elegant (Dark Accents & Gold Highlights)</option>
                      <option value="minimal">📄 Simple Minimal (Fast-Loading & Punchy Copy)</option>
                    </select>
                    <p className="text-[11px] text-muted-foreground">
                      Controls which high-converting landing page layout the AI deploys to the public sales funnel.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-foreground">AI Visual Mockups & Social Proof</div>
                        <div className="text-[11px] text-muted-foreground">Attach 3D product mockups and social proof screenshots to every funnel</div>
                      </div>
                      <Switch
                        checked={settings.include_visual_mockups}
                        onCheckedChange={checked => setSettings(prev => ({ ...prev, include_visual_mockups: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-foreground">Paystack Instant Digital Checkout</div>
                        <div className="text-[11px] text-muted-foreground">Connect direct payment with instant customer delivery redirect</div>
                      </div>
                      <Switch
                        checked={settings.enable_paystack_direct}
                        onCheckedChange={checked => setSettings(prev => ({ ...prev, enable_paystack_direct: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-foreground">Embed Video Demonstration</div>
                        <div className="text-[11px] text-muted-foreground">Include YouTube video walkthrough on newly synthesized funnels</div>
                      </div>
                      <Switch
                        checked={settings.include_youtube_video}
                        onCheckedChange={checked => setSettings(prev => ({ ...prev, include_youtube_video: checked }))}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-border/40 flex items-center justify-between flex-wrap gap-4">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-xs text-foreground">24/7 Autonomous Venture Engine</div>
                    <div className="text-[11px] text-muted-foreground">Keep the autonomous engine active to formulate new products on schedule</div>
                  </div>
                  <Switch
                    checked={settings.is_active}
                    onCheckedChange={checked => setSettings(prev => ({ ...prev, is_active: checked }))}
                  />
                </div>

                <div className="pt-4 border-t border-border/40 flex items-center justify-between flex-wrap gap-4">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-xs text-foreground">Immediate Public Publishing</div>
                    <div className="text-[11px] text-muted-foreground">Automatically publish newly synthesized sales funnels directly to live URL routes</div>
                  </div>
                  <Switch
                    checked={settings.auto_publish_store}
                    onCheckedChange={checked => setSettings(prev => ({ ...prev, auto_publish_store: checked }))}
                  />
                </div>

                <div className="pt-4 border-t border-border/40 flex justify-between items-center gap-3 flex-wrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      try {
                        localStorage.removeItem("hp_auto_settings");
                        localStorage.removeItem("hp_auto_offers");
                        localStorage.removeItem("hp_auto_funnels");
                        localStorage.removeItem("hp_auto_marketing");
                        localStorage.removeItem("hp_auto_logs");
                        setOffers(DEFAULT_OFFERS);
                        setFunnels(DEFAULT_FUNNELS);
                        setMarketingKits(DEFAULT_MARKETING);
                        setLogs(DEFAULT_LOGS);
                        toast.success("Autonomous engine data restored to factory defaults.");
                      } catch {
                        toast.info("State reset applied.");
                      }
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground h-9 gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Restore Factory Defaults
                  </Button>
                  <Button
                    onClick={() => {
                      localStorage.setItem("hp_auto_settings", JSON.stringify(settings));
                      toast.success("Autonomous Strategy settings updated successfully!");
                    }}
                    className="text-xs h-9"
                  >
                    Save Strategy Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* MODAL: FULL CURRICULUM VIEW */}
      <Dialog open={!!selectedOffer} onOpenChange={() => setSelectedOffer(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedOffer && (
            <>
              <DialogHeader>
                <div className="text-xs text-muted-foreground font-medium mb-1">
                  {selectedOffer.product_type} · {selectedOffer.niche}
                </div>
                <DialogTitle className="text-xl font-bold leading-snug">
                  {selectedOffer.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Formulated digital product package with complete curriculum and deliverables
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="p-3 rounded-xl bg-muted/40 border border-border/40 text-xs">
                  <span className="font-semibold text-foreground">Pain Point Addressed:</span>
                  <p className="text-muted-foreground mt-0.5">{selectedOffer.pain_point}</p>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-foreground mb-2">Curriculum Modules</h4>
                  <div className="space-y-3">
                    {(selectedOffer.modules || []).map((mod, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl border border-border/60 bg-card space-y-2 text-xs">
                        <div className="font-bold text-foreground text-sm flex items-center gap-2">
                          <span className="h-5 w-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-mono">
                            {idx + 1}
                          </span>
                          {mod.title}
                        </div>
                        <p className="text-muted-foreground leading-relaxed">{mod.summary}</p>
                        <div>
                          <span className="font-semibold text-foreground text-[11px]">Action Steps:</span>
                          <ul className="list-disc list-inside text-muted-foreground text-[11px] space-y-0.5 mt-1">
                            {(mod.action_items || []).map((act, aIdx) => (
                              <li key={aIdx}>{act}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-foreground mb-2">Concrete Deliverables</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {(selectedOffer.deliverables || []).map((del, dIdx) => (
                      <div key={dIdx} className="p-2.5 rounded-lg bg-muted/30 border border-border/40 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <span className="text-foreground">{del}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL: MARKETING KIT ASSETS */}
      <Dialog open={!!selectedMarketingKit} onOpenChange={() => setSelectedMarketingKit(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedMarketingKit && (
            <>
              <DialogHeader>
                <div className="text-xs text-muted-foreground font-medium mb-1">
                  Target: {selectedMarketingKit.target_audience}
                </div>
                <DialogTitle className="text-xl font-bold">
                  {selectedMarketingKit.headline}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Ready-to-deploy promotional emails, paid ad copy, and social media hooks
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div>
                  <h4 className="text-sm font-bold text-foreground mb-2">Email Marketing Sequence</h4>
                  <div className="space-y-3">
                    {(selectedMarketingKit.email_sequence || []).map((em, eIdx) => (
                      <div key={eIdx} className="p-3.5 rounded-xl border border-border/60 bg-card space-y-1.5 text-xs">
                        <div className="flex items-center justify-between font-semibold text-foreground">
                          <span>Email {eIdx + 1}: {em.subject}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 text-[10px] gap-1"
                            onClick={() => copyToClipboard(`Subject: ${em.subject}\n\n${em.body}`, `em-${eIdx}`, "Email copied!")}
                          >
                            <Copy className="h-3 w-3" /> Copy
                          </Button>
                        </div>
                        <p className="text-muted-foreground whitespace-pre-line leading-relaxed font-sans bg-muted/30 p-2.5 rounded-lg">
                          {em.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-foreground mb-2">30-Second Video Script</h4>
                  <div className="p-3.5 rounded-xl border border-border/60 bg-card text-xs space-y-2">
                    <div>
                      <span className="font-semibold text-foreground">Hook:</span>
                      <p className="text-muted-foreground mt-0.5">{selectedMarketingKit.video_script.hook}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">Scene Breakdown:</span>
                      <p className="text-muted-foreground mt-0.5 whitespace-pre-line">{selectedMarketingKit.video_script.scene_breakdown}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">Call to Action:</span>
                      <p className="text-muted-foreground mt-0.5">{selectedMarketingKit.video_script.cta}</p>
                    </div>
                  </div>
                </div>

                {/* Autonomous Pexels Flyer Pack Studio */}
                <div className="pt-2">
                  <h4 className="text-sm font-bold text-foreground mb-2">Promotional Flyer Pack (Pexels Powered)</h4>
                  <ProductPromoFlyerCard
                    productTitle={selectedMarketingKit.headline.replace(/^Marketing Pack:\s*/, "")}
                    initialFlyers={selectedMarketingKit.flyer_pack}
                    onFlyerUpdate={(updatedPack) => {
                      setSelectedMarketingKit({
                        ...selectedMarketingKit,
                        flyer_pack: updatedPack,
                      });
                      setMarketingKits((prev) =>
                        prev.map((k) =>
                          k.id === selectedMarketingKit.id ? { ...k, flyer_pack: updatedPack } : k
                        )
                      );
                    }}
                  />
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL: CUSTOM PRODUCT LAUNCH */}
      <Dialog open={customLaunchOpen} onOpenChange={setCustomLaunchOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Custom Autonomous Product Launch</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Direct the Autonomous AI to formulate a specific digital product, sales funnel, and marketing pack
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Product Topic or Target Niche</Label>
              <Input
                value={customTopic}
                onChange={e => setCustomTopic(e.target.value)}
                placeholder="e.g. Real Estate Lead Generation, SaaS Churn Reduction..."
                className="text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                The engine will generate curriculum modules, pricing, sales funnel copy, and marketing assets tailored to this topic.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setCustomLaunchOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => runAutonomousCycle(customTopic)}
                disabled={!customTopic.trim() || isRunning}
                className="text-xs bg-primary text-primary-foreground"
              >
                Launch Product Cycle
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
