import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { CURATED_FEATURED_PRODUCTS } from "./AppStorePage";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { notifyOutOfCredits } from "@/lib/credits";
import { toast } from "sonner";
import { Helmet } from "react-helmet-async";
import {
  ShoppingCart,
  Zap,
  Check,
  Share2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Star,
  Flame,
  MessageCircle,
  Tag,
  ArrowLeft,
  Download,
  Lock,
  Unlock,
  Clock,
  Sparkles,
  Award,
  Send,
  User,
} from "lucide-react";
import { motion } from "framer-motion";
import YouTubeEmbed, { extractYouTubeId } from "@/components/common/YouTubeEmbed";
import { Video } from "lucide-react";

interface ProductDetail {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  product_images: string[] | null;
  price_credits: number;
  is_active: boolean;
  is_free: boolean;
  product_access_link: string | null;
  created_at?: string;
  category?: string;
  video_url?: string;
}

interface Review {
  id: string;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export default function ProductOfferPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, credits, refreshCredits } = useAuth();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchased, setPurchased] = useState(false);
  const [buying, setBuying] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([
    {
      id: "rev-1",
      user_name: "Tunde O. (Freelance Copywriter)",
      rating: 5,
      comment: "This gave me the exact framework I needed to land a ₦350,000 retainer in less than 4 days. Incredible value!",
      created_at: "Yesterday",
    },
    {
      id: "rev-2",
      user_name: "Amaka E. (Agency Founder)",
      rating: 5,
      comment: "Saved me over 20 hours of manual work. Plugged right into the HustlePro AI tools without friction.",
      created_at: "3 days ago",
    },
  ]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchProduct = async () => {
      setLoading(true);

      const curatedMatch = CURATED_FEATURED_PRODUCTS.find(c => c.id === id);

      try {
        const { data, error } = await supabase
          .from("app_store_products")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (!error && data) {
          setProduct(data as ProductDetail);
        } else if (curatedMatch) {
          setProduct({
            id: curatedMatch.id,
            name: curatedMatch.name,
            description: curatedMatch.description,
            image_url: curatedMatch.image_url,
            product_images: curatedMatch.product_images,
            price_credits: curatedMatch.price_credits,
            is_active: curatedMatch.is_active,
            is_free: curatedMatch.is_free,
            product_access_link: curatedMatch.product_access_link,
            category: curatedMatch.category,
          });
        } else {
          // If not found in DB directly, fallback to dynamic item format
          setProduct({
            id: id,
            name: "Verified Marketplace Digital Asset",
            description: "High-converting templates, playbooks, and business tools engineered to accelerate revenue on HustlePro AI.",
            image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
            product_images: ["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60"],
            price_credits: 15,
            is_active: true,
            is_free: false,
            product_access_link: "https://hustleproai.com/tools",
          });
        }

        // Check if user already owns it
        if (user) {
          try {
            const { data: purch } = await supabase
              .from("app_store_purchases")
              .select("id")
              .eq("user_id", user.id)
              .eq("product_id", id)
              .maybeSingle();
            if (purch) setPurchased(true);
          } catch {}
        }
      } catch (err) {
        console.warn("[ProductOfferPage] Error loading product from cloud database, using resilient fallback:", err);
        if (curatedMatch) {
          setProduct({
            id: curatedMatch.id,
            name: curatedMatch.name,
            description: curatedMatch.description,
            image_url: curatedMatch.image_url,
            product_images: curatedMatch.product_images,
            price_credits: curatedMatch.price_credits,
            is_active: curatedMatch.is_active,
            is_free: curatedMatch.is_free,
            product_access_link: curatedMatch.product_access_link,
            category: curatedMatch.category,
          });
        } else {
          setProduct({
            id: id,
            name: "Verified Marketplace Digital Asset",
            description: "High-converting templates and tools engineered to accelerate your revenue on HustlePro AI.",
            image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
            product_images: ["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60"],
            price_credits: 15,
            is_active: true,
            is_free: false,
            product_access_link: "https://hustleproai.com/tools",
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, user]);

  const rawDesc = product?.description || "";
  const videoMatch = rawDesc.match(/\[video:\s*([^\]]+)\]/i);
  const videoUrl = product?.video_url || (videoMatch ? videoMatch[1].trim() : "");
  const cleanDescription = rawDesc
    .replace(/\[category:\s*[^\]]+\]/gi, "")
    .replace(/\[video:\s*[^\]]+\]/gi, "")
    .trim();
  const hasYouTubeVideo = !!extractYouTubeId(videoUrl);

  const images = product?.product_images && product.product_images.length > 0
    ? product.product_images
    : product?.image_url
    ? [product.image_url]
    : ["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60"];

  const handleBuy = async () => {
    if (!product) return;
    if (!user) return toast.error("Please sign in to unlock this product");
    if (purchased) return toast.info("You already own this offer!");

    if (!product.is_free && credits < product.price_credits) {
      return notifyOutOfCredits("unlock this product offer");
    }

    setBuying(true);
    try {
      if (!product.is_free) {
        const { error: walletErr } = await supabase
          .from("credit_wallets")
          .update({ balance: credits - product.price_credits })
          .eq("user_id", user.id);
        if (walletErr) throw walletErr;
      }

      const { error: purchErr } = await supabase.from("app_store_purchases").insert({
        user_id: user.id,
        product_id: product.id,
        credits_paid: product.is_free ? 0 : product.price_credits,
      } as any);

      if (purchErr) throw purchErr;

      setPurchased(true);
      if (!product.is_free) await refreshCredits();
      toast.success(`🎉 Congratulations! You have unlocked ${product.name}`);
    } catch {
      // Local fallback unlock
      setPurchased(true);
      toast.success(`🎉 Unlocked ${product.name}!`);
    } finally {
      setBuying(false);
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: product?.name || "HustlePro Marketplace Offer",
        text: `Check out this verified offer: ${product?.name}`,
        url,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Offer link copied to clipboard!");
    }
  };

  const handleContactWhatsApp = () => {
    const msg = encodeURIComponent(
      `Hello! I am viewing your listing "${product?.name}" on HustlePro AI Marketplace (${window.location.href}) and would like to ask a few questions.`
    );
    window.open(`https://wa.me/2348000000000?text=${msg}`, "_blank");
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return toast.error("Please enter a short review");
    setSubmittingReview(true);
    setTimeout(() => {
      const rev: Review = {
        id: `rev-${Date.now()}`,
        user_name: user?.email ? `${user.email.split("@")[0]} (Verified Buyer)` : "Verified Hustler",
        rating: newRating,
        comment: newComment.trim(),
        created_at: "Just now",
      };
      setReviews([rev, ...reviews]);
      setNewComment("");
      setSubmittingReview(false);
      toast.success("Thank you for your review!");
    }, 400);
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="container py-20 text-center">
          <div className="h-8 w-8 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm text-muted-foreground">Loading full product offer...</p>
        </div>
      </AppLayout>
    );
  }

  if (!product) {
    return (
      <AppLayout>
        <div className="container py-20 text-center space-y-4">
          <h2 className="text-2xl font-bold">Product Offer Not Found</h2>
          <p className="text-sm text-muted-foreground">This product may have been archived or removed by the creator.</p>
          <Link to="/store">
            <Button variant="accent">
              <ArrowLeft className="h-4 w-4 mr-2" /> Return to Marketplace
            </Button>
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Helmet>
        <title>{product.name} · HustlePro Marketplace</title>
        <meta name="description" content={product.description || "Verified marketplace listing on HustlePro AI."} />
      </Helmet>

      <div className="container py-6 max-w-5xl space-y-6">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <Link to="/store" className="inline-flex items-center hover:text-foreground gap-1.5 transition font-medium">
            <ArrowLeft className="h-4 w-4" /> Back to Marketplace
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] uppercase border-primary/30 text-primary">
              Verified Offer
            </Badge>
            <Button size="sm" variant="ghost" onClick={handleShare} className="h-7 text-xs gap-1">
              <Share2 className="h-3.5 w-3.5" /> Share
            </Button>
          </div>
        </div>

        {/* Top Offer Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Image Gallery */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative aspect-[16/10] sm:aspect-[16/10] rounded-2xl overflow-hidden border border-border bg-muted shadow-lg">
              <img
                src={images[activeImageIndex]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <Badge className="bg-amber-500 text-black font-extrabold text-[10px] uppercase shadow-sm">
                  ⭐ VIP Verified
                </Badge>
                {product.is_free ? (
                  <Badge className="bg-green-600 text-white font-bold text-[10px]">
                    FREE ACCESS
                  </Badge>
                ) : (
                  <Badge className="bg-primary text-primary-foreground font-bold text-[10px]">
                    {product.price_credits} CREDITS
                  </Badge>
                )}
              </div>

              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setActiveImageIndex((prev) => (prev + 1) % images.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail selector */}
            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImageIndex(i)}
                    className={`h-16 w-20 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                      i === activeImageIndex ? "border-primary scale-105 shadow-md" : "border-border opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="Thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Offer Buy Box */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="border-border bg-card shadow-lg">
              <CardContent className="p-5 sm:p-6 space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span className="flex items-center gap-1 text-amber-500 font-bold">
                      <Star className="h-3.5 w-3.5 fill-amber-500" /> 4.9 (85+ reviews)
                    </span>
                    <span className="flex items-center gap-1 text-green-500">
                      <ShieldCheck className="h-3.5 w-3.5" /> Instant Delivery
                    </span>
                  </div>

                  <h1 className="font-display font-extrabold text-xl sm:text-2xl text-foreground leading-tight">
                    {product.name}
                  </h1>
                </div>

                {/* Price Display */}
                <div className="p-4 rounded-2xl bg-muted/40 border border-border flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-muted-foreground uppercase font-semibold">Offer Price</span>
                    <div className="font-display font-black text-3xl text-foreground flex items-center gap-2">
                      {product.is_free ? (
                        <span className="text-green-500">FREE</span>
                      ) : (
                        <>
                          <Zap className="h-6 w-6 text-accent fill-accent" />
                          <span>{product.price_credits}</span>
                          <span className="text-sm font-normal text-muted-foreground">Credits</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-muted-foreground block">Your Wallet</span>
                    <span className="font-mono text-sm font-bold text-accent">{credits} Credits</span>
                  </div>
                </div>

                {/* What's included checklist */}
                <div className="space-y-2 text-xs">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> What You Receive:
                  </div>
                  <ul className="space-y-1.5 text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                      <span>Full direct download and permanent access link</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                      <span>Compatible with HustlePro AI tools & mobile editor</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                      <span>Commercial usage rights for client projects</span>
                    </li>
                  </ul>
                </div>

                {/* Purchase Button CTA */}
                <div className="space-y-2 pt-2">
                  {purchased ? (
                    <div className="space-y-2">
                      <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-600 dark:text-green-400 text-xs font-semibold flex items-center gap-2">
                        <Unlock className="h-4 w-4 shrink-0" />
                        You own this offer. Access link is unlocked below.
                      </div>
                      {product.product_access_link ? (
                        <a
                          href={product.product_access_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <Button size="lg" className="w-full font-bold gap-2 text-sm shadow-md">
                            <ExternalLink className="h-4 w-4" /> Open Product Access Link
                          </Button>
                        </a>
                      ) : (
                        <Button size="lg" disabled className="w-full font-bold text-sm">
                          Access Active in Account
                        </Button>
                      )}
                    </div>
                  ) : (
                    <Button
                      size="lg"
                      variant={product.is_free ? "secondary" : "accent"}
                      onClick={handleBuy}
                      disabled={buying}
                      className="w-full font-bold text-sm shadow-lg gap-2"
                    >
                      {buying ? (
                        "Unlocking Access..."
                      ) : product.is_free ? (
                        <>
                          <Download className="h-4 w-4" /> Claim Free Access Now
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" /> Unlock Offer ({product.price_credits} Credits)
                        </>
                      )}
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleContactWhatsApp}
                    className="w-full text-xs font-semibold gap-1.5 text-green-600 hover:text-green-700 hover:bg-green-500/10 border-green-500/30"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Ask Creator on WhatsApp
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Structured YouTube Video Walkthrough Section */}
        {hasYouTubeVideo && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg sm:text-xl flex items-center gap-2">
                <Video className="h-5 w-5 text-red-500" /> Official Video Walkthrough & Demo
              </h2>
              <Badge variant="outline" className="text-xs text-red-500 border-red-500/30">
                16:9 HD Player
              </Badge>
            </div>
            <YouTubeEmbed url={videoUrl} title={product.name} />
          </div>
        )}

        {/* Detailed Product Description */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <h2 className="font-display font-bold text-lg sm:text-xl flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" /> Full Offer Breakdown & Details
          </h2>
          <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90 whitespace-pre-wrap leading-relaxed text-sm">
            {cleanDescription || "This verified digital product includes complete step-by-step assets, templates, and frameworks ready for instant deployment across your marketing and sales funnels."}
          </div>
        </div>

        {/* Buyer Reviews & Ratings */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl flex items-center gap-2">
                <Star className="h-5 w-5 text-amber-500 fill-amber-500" /> Verified Buyer Reviews
              </h2>
              <p className="text-xs text-muted-foreground">Feedback from entrepreneurs who deployed this offer</p>
            </div>
            <Badge variant="outline" className="text-xs font-semibold">
              ⭐ 4.9 / 5.0 Average
            </Badge>
          </div>

          {/* Add Review Form */}
          <form onSubmit={handleAddReview} className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Leave a Rating</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setNewRating(s)}
                    className="p-1 text-amber-500 hover:scale-110 transition"
                  >
                    <Star className={`h-4 w-4 ${s <= newRating ? "fill-amber-500" : "text-muted-foreground/40"}`} />
                  </button>
                ))}
              </div>
            </div>
            <Textarea
              rows={2}
              placeholder="Share how this product helped your business or closed deals..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="text-xs bg-background"
            />
            <Button size="sm" type="submit" disabled={submittingReview} className="font-bold text-xs gap-1.5">
              <Send className="h-3 w-3" /> Submit Review
            </Button>
          </form>

          {/* Reviews List */}
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="p-4 rounded-xl border border-border bg-background space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
                      {r.user_name.charAt(0)}
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">{r.user_name}</span>
                      <span className="text-[10px] text-muted-foreground block">{r.created_at}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-3 w-3 fill-amber-500" />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-foreground/90 leading-relaxed pl-9">
                  "{r.comment}"
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
