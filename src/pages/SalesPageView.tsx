import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { ShoppingBag, CheckCircle, Star, ChevronDown, ChevronUp, ExternalLink, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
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
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export default function SalesPageView() {
  const { slug } = useParams();
  const [page, setPage] = useState<SalesPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    const fetchPage = async () => {
      const { data } = await supabase
        .from("sales_pages")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .single();
      setPage(data as any);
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
  const ctaUrl = page.checkout_link || page.whatsapp_link || "#";
  const isWhatsApp = !page.checkout_link && !!page.whatsapp_link;
  const youtubeId = page.youtube_url ? extractYouTubeId(page.youtube_url) : null;
  const ctaText = page.cta_text || (isWhatsApp ? "Order on WhatsApp" : "Buy Now");

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 pb-20 md:pb-0">
      {/* Sticky Mobile CTA */}
      <StickyMobileCTA ctaUrl={ctaUrl} ctaText={ctaText} isWhatsApp={isWhatsApp} price={page.price} />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
        <div className="container max-w-4xl mx-auto px-4 py-16 md:py-24 relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="text-center">
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4 bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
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
              <Button size="lg" variant="hero" className="text-lg px-8 py-6" asChild>
                <a href={ctaUrl} target="_blank" rel="noopener noreferrer">
                  {isWhatsApp ? <><MessageCircle className="h-5 w-5 mr-2" /> {ctaText}</> : <><ExternalLink className="h-5 w-5 mr-2" /> {ctaText}</>}
                </a>
              </Button>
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
          <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-10">
            What You Get
          </motion.h2>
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

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-muted/50 py-16">
          <div className="container max-w-4xl mx-auto px-4">
            <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-10">
              What People Are Saying
            </motion.h2>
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
          <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-10">
            Frequently Asked Questions
          </motion.h2>
          <div className="space-y-3 max-w-2xl mx-auto">
            {faq.map((item: any, i: number) => (
              <motion.div key={i} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="border border-border rounded-xl overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between p-4 text-left font-medium hover:bg-muted/50 transition-colors">
                  <span>{item.q}</span>
                  {openFaq === i ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
                </button>
                {openFaq === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="px-4 pb-4 text-muted-foreground">
                    {item.a}
                  </motion.div>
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
            <Button size="lg" variant="hero" className="text-lg px-10 py-6" asChild>
              <a href={ctaUrl} target="_blank" rel="noopener noreferrer">
                {isWhatsApp ? <><MessageCircle className="h-5 w-5 mr-2" /> {ctaText}</> : <><ExternalLink className="h-5 w-5 mr-2" /> {ctaText}</>}
              </a>
            </Button>
          </div>
        </motion.div>
      </section>

      <footer className="py-6 text-center text-xs text-muted-foreground border-t border-border">
        Powered by <span className="font-semibold text-primary">HustlePro AI</span>
      </footer>
    </div>
  );
}
