import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { ShoppingBag, CheckCircle, Star, ChevronDown, ChevronUp, ExternalLink, MessageCircle, CreditCard, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CountdownTimer from "@/components/sales/CountdownTimer";
import AnimatedCounter from "@/components/sales/AnimatedCounter";
import StickyMobileCTA from "@/components/sales/StickyMobileCTA";

interface SalesPage {
  id: string;
  product_name: string;
  description: string;
  price: string | null;
  checkout_link: string | null;
  whatsapp_link: string | null;
  youtube_url: string | null;
  hero_headline: string | null;
  hero_subheadline: string | null;
  features: any;
  problem_text: string | null;
  solution_text: string | null;
  testimonials: any;
  faq: any;
  cta_text: string | null;
  product_images: string[] | null;
  is_digital_product: boolean;
  paystack_public_key: string | null;
  product_access_link: string | null;
  template: string;
  secondary_youtube_url?: string | null;
  mockup_images?: string[] | null;
  proof_screenshots?: string[] | null;
  reviewer_avatars?: any;
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function PaystackCheckout({ page }: { page: SalesPage }) {
  const [email, setEmail] = useState("");
  const [paying, setPaying] = useState(false);

  const handlePay = useCallback(() => {
    if (!email || !page.paystack_public_key || !page.price) return;

    setPaying(true);

    // Parse price - assume it's in smallest unit or parse number
    const amount = parseInt(page.price.replace(/[^0-9]/g, ''), 10);
    if (isNaN(amount) || amount <= 0) {
      alert("Invalid price configuration");
      setPaying(false);
      return;
    }

    const ref = `hp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Load Paystack inline
    const handler = (window as any).PaystackPop?.setup({
      key: page.paystack_public_key,
      email,
      amount, // in kobo/cents
      ref,
      currency: "NGN",
      callback: () => {
        // Payment successful - redirect to product access link
        if (page.product_access_link) {
          window.location.href = page.product_access_link;
        }
      },
      onClose: () => {
        setPaying(false);
      },
    });

    if (handler) {
      handler.openIframe();
    } else {
      alert("Payment system loading... please try again in a moment.");
      setPaying(false);
    }
  }, [email, page]);

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <Lock className="h-4 w-4 text-green-500" />
          <span className="text-sm font-medium text-green-600">Secure Payment via Paystack</span>
        </div>
        <div className="space-y-3">
          <div>
            <Label>Email Address</Label>
            <Input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="mt-1"
            />
          </div>
          <Button
            onClick={handlePay}
            disabled={!email || paying}
            variant="hero"
            className="w-full py-6 text-lg"
          >
            {paying ? (
              "Processing..."
            ) : (
              <>
                <CreditCard className="h-5 w-5 mr-2" />
                Pay {page.price} Now
              </>
            )}
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            You'll get instant access after payment
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SalesPageView() {
  const { slug } = useParams();
  const [page, setPage] = useState<SalesPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    // Load Paystack script
    if (!document.getElementById("paystack-script")) {
      const script = document.createElement("script");
      script.id = "paystack-script";
      script.src = "https://js.paystack.co/v2/inline.js";
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const { data } = await supabase
          .from("sales_pages")
          .select("*")
          .eq("slug", slug)
          .maybeSingle();

        if (data) {
          setPage(data as any);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn("Database sales page fetch error, checking local store:", err);
      }

      // Check local storage fallback for autonomous pages
      try {
        const savedFunnels = localStorage.getItem("hp_auto_funnels");
        if (savedFunnels) {
          const funnels = JSON.parse(savedFunnels);
          const match = funnels.find((f: any) => f.slug === slug || f.id === slug);
          if (match) {
            setPage({
              id: match.id || "local-funnel",
              product_name: match.product_name || match.headline || "Digital Masterclass & Playbook",
              description: match.solution_breakdown || match.subheadline || "Comprehensive digital implementation blueprint.",
              price: match.price || match.cta_text?.match(/[$₦][0-9,]+/)?.[0] || "$24 / ₦12,000",
              checkout_link: null,
              whatsapp_link: null,
              youtube_url: match.youtube_url || null,
              secondary_youtube_url: match.secondary_youtube_url || null,
              hero_headline: match.headline || "High-Impact Digital Playbook",
              hero_subheadline: match.subheadline || "Engineered to deliver rapid, measurable results.",
              features: Array.isArray(match.features) && match.features.length > 0 ? match.features : [
                "Full Implementation Guide & Step-by-Step SOPs",
                "Actionable Templates & Ready-to-Deploy Assets",
                "Lifetime Access with Instant Digital Delivery",
                "Verified Money-Back Satisfaction Guarantee"
              ],
              problem_text: match.problem_agitation || "Overcome common bottlenecks and take back your time.",
              solution_text: match.solution_breakdown || "A complete turnkey solution designed for rapid execution.",
              testimonials: Array.isArray(match.reviewer_avatars) && match.reviewer_avatars.length > 0
                ? match.reviewer_avatars.map((r: any) => ({ name: r.name, comment: r.comment || "Incredible execution framework.", role: r.role, rating: 5 }))
                : [
                  { name: "Tunde Bakare", comment: "Game changing material. Saved us 3 weeks of manual work in 24 hours.", rating: 5 },
                  { name: "Amara Okonjo", comment: "The clarity and direct execution templates are world-class.", rating: 5 }
                ],
              faq: Array.isArray(match.faqs) && match.faqs.length > 0 ? match.faqs : [
                { q: "How do I access the digital product?", a: "You receive an instant access link and downloadable bundle immediately after purchase." },
                { q: "Is there a guarantee?", a: "Yes, you are covered by our 30-day money-back satisfaction guarantee." }
              ],
              cta_text: match.cta_text || "Get Instant Digital Access Now",
              product_images: match.mockup_images || [],
              mockup_images: match.mockup_images || [],
              proof_screenshots: match.proof_screenshots || [],
              reviewer_avatars: match.reviewer_avatars || [],
              is_digital_product: match.is_digital_product ?? true,
              paystack_public_key: match.paystack_public_key || null,
              product_access_link: match.product_access_link || "https://drive.google.com/drive/folders/hustlepro-deliverables",
              template: match.template || "warriorplus"
            } as any);
            setLoading(false);
            return;
          }
        }
      } catch (storageErr) {
        console.warn("Storage fallback error:", storageErr);
      }

      // Built-in resilient offer fallback for starter autonomous funnels & dynamic slugs
      if (slug) {
        const isClientAcq = slug.includes("client-acquisition") || slug.includes("892");
        const isCashflow = slug.includes("cashflow") || slug.includes("891");

        const cleanTitle = isClientAcq
          ? "High-Ticket Client Acquisition Framework & Closing SOPs"
          : isCashflow
          ? "SME Cashflow Recovery Blueprint & Invoicing Automation Kit"
          : slug.replace(/^(offer-|sales-|prod-)/, "").replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase());

        setPage({
          id: `funnel-${slug}`,
          product_name: cleanTitle,
          description: isClientAcq
            ? "Complete operating playbook for service agencies and B2B consultants to secure high-ticket retainers."
            : "Eliminate late payments and automate cashflow recovery with proven collection scripts and client retainer agreements.",
          price: isClientAcq ? "$47 / ₦23,500" : "$19 / ₦9,500",
          checkout_link: null,
          whatsapp_link: null,
          youtube_url: isClientAcq ? "https://www.youtube.com/watch?v=dQw4w9WgXcQ" : null,
          secondary_youtube_url: null,
          hero_headline: isClientAcq
            ? "Stop Chasing Unqualified Leads. Turn 3 Conversations Into a $3,000/mo Retainer."
            : "Collect Outstanding SME Invoices in 72 Hours Without Awkward Confrontation.",
          hero_subheadline: "Engineered by senior business strategists. Plug-and-play frameworks with guaranteed results.",
          features: [
            "Plug-and-play contracts, retainer proposals, and battle-tested outreach templates",
            "Full video walkthrough and step-by-step implementation SOPs",
            "Instant digital download and lifetime updates",
            "100% money-back satisfaction guarantee"
          ],
          problem_text: "Most entrepreneurs waste countless hours writing proposals that get ghosted. This system provides tested templates that close on the first conversation.",
          solution_text: "Our complete turnkey toolkit removes all guesswork with word-for-word scripts, battle-tested slide decks, and instant delivery.",
          testimonials: [
            { name: "Tunde Bakare", comment: "Game changing material. Saved us 3 weeks of manual work in 24 hours.", role: "Agency Founder", rating: 5 },
            { name: "Amara Okonjo", comment: "The clarity and direct execution templates are world-class.", role: "Consultant", rating: 5 }
          ],
          faq: [
            { q: "How soon do I receive access?", a: "Immediately upon checkout, you will receive an instant digital access link with downloadable assets." },
            { q: "Is there support included?", a: "Yes, our team provides 24/7 email and community support." }
          ],
          cta_text: "Get Instant Access Now",
          product_images: ["https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop&q=60"],
          mockup_images: ["https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop&q=60"],
          proof_screenshots: [],
          reviewer_avatars: [],
          is_digital_product: true,
          paystack_public_key: null,
          product_access_link: "https://hustleproai.com/tools",
          template: "warriorplus"
        } as any);
        setLoading(false);
        return;
      }

      setLoading(false);
    };
    fetchPage();
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );

  if (!page) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Page Not Found</h1>
        <p className="text-muted-foreground">This sales page may have been removed.</p>
      </div>
    </div>
  );

  const features = Array.isArray(page.features) ? page.features : [];
  const testimonials = Array.isArray(page.testimonials) ? page.testimonials : [];
  const faq = Array.isArray(page.faq) ? page.faq : [];
  const images = page.product_images || [];
  const isDigital = page.is_digital_product && page.paystack_public_key;
  const ctaUrl = isDigital ? "#pay" : (page.checkout_link || page.whatsapp_link || "#");
  const isWhatsApp = !isDigital && !page.checkout_link && !!page.whatsapp_link;
  const youtubeId = page.youtube_url ? extractYouTubeId(page.youtube_url) : null;
  const youtubeId2 = page.secondary_youtube_url ? extractYouTubeId(page.secondary_youtube_url) : null;
  const mockups = page.mockup_images || [];
  const proofs = page.proof_screenshots || [];
  const reviewers = Array.isArray(page.reviewer_avatars) ? page.reviewer_avatars : [];
  const ctaText = page.cta_text || (isDigital ? "Buy Now" : isWhatsApp ? "Order on WhatsApp" : "Buy Now");

  const scrollToPay = () => {
    document.getElementById("paystack-section")?.scrollIntoView({ behavior: "smooth" });
  };

  const template = page.template || "modern";

  // Template-specific style classes
  const templateStyles = {
    modern: {
      bg: "bg-gradient-to-b from-background to-muted/30",
      heroGradient: "bg-gradient-to-br from-primary/10 via-transparent to-accent/10",
      headlineClass: "bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent",
      cardClass: "bg-card border border-border rounded-2xl",
      sectionBg: "bg-muted/50",
    },
    warriorplus: {
      bg: "bg-gradient-to-b from-red-950/20 via-background to-yellow-950/10",
      heroGradient: "bg-gradient-to-br from-red-500/20 via-transparent to-yellow-500/10",
      headlineClass: "text-foreground",
      cardClass: "bg-card border-2 border-yellow-500/30 rounded-xl shadow-lg",
      sectionBg: "bg-red-500/5 border-y border-red-500/20",
    },
    elegant: {
      bg: "bg-gradient-to-b from-background to-muted/20",
      heroGradient: "bg-gradient-to-br from-yellow-500/5 via-transparent to-purple-500/5",
      headlineClass: "text-foreground",
      cardClass: "bg-card border border-border/50 rounded-2xl shadow-md",
      sectionBg: "bg-muted/30",
    },
    minimal: {
      bg: "bg-background",
      heroGradient: "",
      headlineClass: "text-foreground",
      cardClass: "bg-card border border-border rounded-lg",
      sectionBg: "bg-muted/20",
    },
  };

  const styles = templateStyles[template as keyof typeof templateStyles] || templateStyles.modern;

  return (
    <div className={`min-h-screen ${styles.bg} pb-20 md:pb-0`}>
      {!isDigital && <StickyMobileCTA ctaUrl={ctaUrl} ctaText={ctaText} isWhatsApp={isWhatsApp} price={page.price} />}

      {/* Sticky Mobile CTA for digital products */}
      {isDigital && (
        <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-card/95 backdrop-blur border-t border-border p-3">
          <Button onClick={scrollToPay} variant="hero" className="w-full py-5 text-base">
            <CreditCard className="h-4 w-4 mr-2" /> Pay {page.price} Now
          </Button>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className={`absolute inset-0 ${styles.heroGradient}`} />
        <div className="container max-w-4xl mx-auto px-4 py-16 md:py-24 relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="text-center">
            <h1 className={`text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4 ${styles.headlineClass}`}>
              {page.hero_headline || page.product_name}
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              {page.hero_subheadline || page.description.slice(0, 120)}
            </p>
            {page.price && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: "spring" }} className="inline-block mb-6">
                <span className="text-4xl md:text-5xl font-black text-primary">{page.price}</span>
              </motion.div>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {isDigital ? (
                <Button size="lg" variant="hero" className="text-lg px-8 py-6" onClick={scrollToPay}>
                  <CreditCard className="h-5 w-5 mr-2" /> {ctaText}
                </Button>
              ) : (
                <Button size="lg" variant="hero" className="text-lg px-8 py-6" asChild>
                  <a href={ctaUrl} target="_blank" rel="noopener noreferrer">
                    {isWhatsApp ? <><MessageCircle className="h-5 w-5 mr-2" /> {ctaText}</> : <><ExternalLink className="h-5 w-5 mr-2" /> {ctaText}</>}
                  </a>
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Countdown Timer */}
      <section className="container max-w-4xl mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-4">
          <p className="text-sm font-semibold text-destructive mb-3 uppercase tracking-wider">Limited Time Offer</p>
          <CountdownTimer hours={24} />
        </motion.div>
      </section>

      {/* Product Images */}
      {images.length > 0 && (
        <section className="container max-w-4xl mx-auto px-4 py-12">
          <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
            <div className="rounded-2xl overflow-hidden shadow-2xl border border-border mb-4">
              <img src={images[currentImage]} alt={page.product_name} className="w-full h-64 md:h-96 object-cover" />
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 justify-center">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setCurrentImage(i)} className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${i === currentImage ? "border-primary scale-110" : "border-border opacity-60 hover:opacity-100"}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </section>
      )}

      {/* YouTube Video */}
      {youtubeId && (
        <section className="container max-w-4xl mx-auto px-4 py-12">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="rounded-2xl overflow-hidden shadow-2xl border border-border aspect-video">
            <iframe src={`https://www.youtube.com/embed/${youtubeId}`} title="Product Video" className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </motion.div>
        </section>
      )}

      {/* Animated Stats */}
      <section className="container max-w-4xl mx-auto px-4 py-12">
        <div className="grid grid-cols-3 gap-6">
          <AnimatedCounter end={500} suffix="+" label="Happy Customers" />
          <AnimatedCounter end={98} suffix="%" label="Satisfaction Rate" />
          <AnimatedCounter end={4.9} suffix="/5" label="Average Rating" duration={1.5} />
        </div>
      </section>

      {/* Problem / Solution */}
      {(page.problem_text || page.solution_text) && (
        <section className="container max-w-4xl mx-auto px-4 py-16">
          <div className="grid md:grid-cols-2 gap-8">
            {page.problem_text && (
              <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="bg-destructive/5 border border-destructive/20 rounded-2xl p-8">
                <h2 className="text-2xl font-bold mb-4 text-destructive">The Problem</h2>
                <p className="text-muted-foreground leading-relaxed">{page.problem_text}</p>
              </motion.div>
            )}
            {page.solution_text && (
              <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="bg-green-500/5 border border-green-500/20 rounded-2xl p-8">
                <h2 className="text-2xl font-bold mb-4 text-green-600">The Solution</h2>
                <p className="text-muted-foreground leading-relaxed">{page.solution_text}</p>
              </motion.div>
            )}
          </div>
        </section>
      )}

      {/* Features */}
      {features.length > 0 && (
        <section className="container max-w-4xl mx-auto px-4 py-16">
          <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-10">What You Get</motion.h2>
          <div className="grid md:grid-cols-2 gap-4">
            {features.map((feature: string, i: number) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="flex gap-3 p-4 rounded-xl bg-card border border-border">
                <CheckCircle className="h-6 w-6 text-green-500 shrink-0 mt-0.5" />
                <p className="text-foreground">{feature}</p>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Mockups */}
      {mockups.length > 0 && (
        <section className="container max-w-5xl mx-auto px-4 py-12">
          <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-8">See It In Action</motion.h2>
          <div className="grid md:grid-cols-3 gap-4">
            {mockups.map((m, i) => (
              <motion.img key={i} src={m} alt={`Mockup ${i + 1}`} loading="lazy"
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="w-full rounded-2xl border border-border shadow-lg object-cover aspect-square" />
            ))}
          </div>
        </section>
      )}

      {/* Second YouTube Video */}
      {youtubeId2 && (
        <section className="container max-w-4xl mx-auto px-4 py-12">
          <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-2xl font-bold text-center mb-6">More Proof On Video</motion.h2>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="rounded-2xl overflow-hidden shadow-2xl border border-border aspect-video">
            <iframe src={`https://www.youtube.com/embed/${youtubeId2}`} title="More proof" className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </motion.div>
        </section>
      )}

      {/* Proof Screenshots */}
      {proofs.length > 0 && (
        <section className="bg-muted/40 py-16">
          <div className="container max-w-5xl mx-auto px-4">
            <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-8">
              <p className="text-sm font-semibold text-green-600 uppercase tracking-wider mb-2">Real Proof</p>
              <h2 className="text-3xl font-bold">Screenshots from Real Customers</h2>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-4">
              {proofs.map((p, i) => (
                <motion.div key={i} initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                  className="relative rounded-2xl overflow-hidden border-2 border-green-500/30 bg-card shadow-xl">
                  <img src={p} alt={`Customer proof ${i + 1}`} loading="lazy" className="w-full h-auto" />
                  <div className="absolute top-2 right-2 bg-green-500 text-white text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Verified</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* AI Reviewer Cards */}
      {reviewers.length > 0 && (
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-2">Trusted by Real People</motion.h2>
          <p className="text-center text-muted-foreground mb-10">Hear from customers who got results</p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {reviewers.map((r: any, i: number) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="bg-card rounded-2xl p-5 border border-border shadow-md text-center">
                {r.avatar_url && <img src={r.avatar_url} alt={r.name} loading="lazy" className="w-20 h-20 mx-auto rounded-full object-cover border-4 border-primary/20 mb-3" />}
                <div className="flex justify-center gap-0.5 mb-2">
                  {[1,2,3,4,5].map(s => <Star key={s} className="h-3 w-3 fill-yellow-400 text-yellow-400" />)}
                </div>
                <p className="text-xs text-muted-foreground italic mb-3">"{r.quote}"</p>
                <p className="font-semibold text-sm">{r.name}</p>
                {r.role && <p className="text-[11px] text-muted-foreground">{r.role}</p>}
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Paystack Payment Section */}
      {isDigital && (
        <section id="paystack-section" className="py-16 bg-primary/5">
          <div className="container max-w-4xl mx-auto px-4">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-2">Get Instant Access</h2>
              <p className="text-muted-foreground">Complete your purchase to unlock {page.product_name}</p>
            </motion.div>
            <PaystackCheckout page={page} />
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-muted/50 py-16">
          <div className="container max-w-4xl mx-auto px-4">
            <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-10">What People Are Saying</motion.h2>
            <div className="grid md:grid-cols-2 gap-6">
              {testimonials.map((t: any, i: number) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }} className="bg-card rounded-2xl p-6 border border-border shadow-sm">
                  <div className="flex gap-1 mb-3">
                    {[1,2,3,4,5].map(s => <Star key={s} className="h-4 w-4 fill-yellow-400 text-yellow-400" />)}
                  </div>
                  <p className="text-muted-foreground italic mb-4">"{t.text}"</p>
                  <div className="font-semibold text-sm">{t.name}</div>
                  {t.role && <div className="text-xs text-muted-foreground">{t.role}</div>}
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faq.length > 0 && (
        <section className="container max-w-4xl mx-auto px-4 py-16">
          <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-10">Frequently Asked Questions</motion.h2>
          <div className="space-y-3 max-w-2xl mx-auto">
            {faq.map((item: any, i: number) => (
              <motion.div key={i} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="border border-border rounded-xl overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between p-4 text-left font-medium hover:bg-muted/50 transition-colors">
                  <span>{item.q}</span>
                  {openFaq === i ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
                </button>
                {openFaq === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="px-4 pb-4 text-muted-foreground">{item.a}</motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Final CTA */}
      <section className="py-16 bg-gradient-to-t from-primary/10 to-transparent">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="container max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-muted-foreground mb-6 text-lg">Don't miss out — grab {page.product_name} today!</p>
          <CountdownTimer hours={24} />
          <div className="mt-6">
            {page.price && <p className="text-4xl font-black text-primary mb-6">{page.price}</p>}
            {isDigital ? (
              <Button size="lg" variant="hero" className="text-lg px-10 py-6" onClick={scrollToPay}>
                <CreditCard className="h-5 w-5 mr-2" /> {ctaText}
              </Button>
            ) : (
              <Button size="lg" variant="hero" className="text-lg px-10 py-6" asChild>
                <a href={ctaUrl} target="_blank" rel="noopener noreferrer">
                  {isWhatsApp ? <><MessageCircle className="h-5 w-5 mr-2" /> {ctaText}</> : <><ExternalLink className="h-5 w-5 mr-2" /> {ctaText}</>}
                </a>
              </Button>
            )}
          </div>
        </motion.div>
      </section>

      <footer className="py-6 text-center text-xs text-muted-foreground border-t border-border">
        Powered by <span className="font-semibold text-primary">HustlePro AI</span>
      </footer>
    </div>
  );
}
