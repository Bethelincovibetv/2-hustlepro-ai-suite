import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart,
  Zap,
  Check,
  Share2,
  ExternalLink,
  ShieldCheck,
  Star,
  Flame,
  Tag,
  Download,
  Lock,
  Sparkles,
  Award,
  Video,
  Eye,
  Layers,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import YouTubeEmbed from "@/components/video/YouTubeEmbed";
import { parseProductDescription, getCategoryLabel } from "@/lib/productMetadata";

export interface PreviewProductData {
  id?: string;
  name: string;
  description: string | null;
  image_url: string | null;
  product_images?: string[] | null;
  price_credits: number;
  is_free: boolean;
  is_active?: boolean;
  product_access_link: string | null;
  category?: string;
  youtube_url?: string | null;
}

interface ProductPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: PreviewProductData | null;
}

export default function ProductPreviewModal({
  open,
  onOpenChange,
  product,
}: ProductPreviewModalProps) {
  const [activeMediaTab, setActiveMediaTab] = useState<"images" | "video">("images");
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (!product) return null;

  const parsed = parseProductDescription(product.description);
  const effectiveCategory = product.category || parsed.category || "digital";
  const effectiveVideoUrl = product.youtube_url || parsed.youtubeUrl;

  const images = [
    ...(product.image_url ? [product.image_url] : []),
    ...(product.product_images || []),
  ].filter(Boolean);

  const displayImages = images.length > 0 ? Array.from(new Set(images)) : [
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60"
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl p-0 gap-0 border-border bg-background">
        <DialogHeader className="p-4 sm:p-6 pb-2 border-b border-border/60 bg-muted/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30">
                <Eye className="h-3 w-3 mr-1" /> Customer Store Preview
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {getCategoryLabel(effectiveCategory)}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={product.is_active !== false ? "default" : "destructive"} className="text-xs">
                {product.is_active !== false ? "Active in Store" : "Hidden / Draft"}
              </Badge>
            </div>
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-display font-bold mt-2 text-foreground">
            {product.name || "Untitled Product"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            This is how buyers and users experience your product page in the HustlePro App Store.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Media Switcher: Images vs YouTube Video */}
          <div className="space-y-3">
            {effectiveVideoUrl && (
              <div className="flex items-center gap-2 p-1 bg-muted/60 rounded-xl w-fit border border-border/50">
                <Button
                  size="sm"
                  variant={activeMediaTab === "images" ? "default" : "ghost"}
                  onClick={() => setActiveMediaTab("images")}
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  <Layers className="h-3.5 w-3.5" /> Photos ({displayImages.length})
                </Button>
                <Button
                  size="sm"
                  variant={activeMediaTab === "video" ? "default" : "ghost"}
                  onClick={() => setActiveMediaTab("video")}
                  className="h-8 text-xs font-semibold gap-1.5 text-red-500 hover:text-red-600"
                >
                  <Video className="h-3.5 w-3.5 fill-current" /> YouTube Video
                </Button>
              </div>
            )}

            {/* Media Viewport */}
            {activeMediaTab === "video" && effectiveVideoUrl ? (
              <YouTubeEmbed url={effectiveVideoUrl} title={`${product.name} - Video Showcase`} />
            ) : (
              <div className="space-y-3">
                <div className="relative aspect-video sm:aspect-[16/9] w-full overflow-hidden rounded-2xl border border-border bg-black/80 shadow-lg">
                  <img
                    src={displayImages[activeImageIndex] || displayImages[0]}
                    alt={product.name}
                    className="h-full w-full object-contain sm:object-cover"
                  />
                  {displayImages.length > 1 && (
                    <div className="absolute inset-0 flex items-center justify-between p-3 pointer-events-none">
                      <Button
                        size="icon"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIndex((p) => (p === 0 ? displayImages.length - 1 : p - 1));
                        }}
                        className="h-9 w-9 rounded-full shadow-md bg-black/60 text-white pointer-events-auto hover:bg-black/80"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIndex((p) => (p === displayImages.length - 1 ? 0 : p + 1));
                        }}
                        className="h-9 w-9 rounded-full shadow-md bg-black/60 text-white pointer-events-auto hover:bg-black/80"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </Button>
                    </div>
                  )}
                </div>

                {/* Thumbnails */}
                {displayImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {displayImages.map((img, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImageIndex(i)}
                        className={`relative h-16 w-24 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                          activeImageIndex === i ? "border-primary shadow-md ring-2 ring-primary/20" : "border-border/70 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={img} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Pricing & Access Box */}
          <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-primary/5 p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Price & Instant Access</span>
              <div className="flex items-baseline gap-2 mt-1">
                {product.is_free ? (
                  <span className="text-3xl font-extrabold text-green-500 font-display">FREE</span>
                ) : (
                  <>
                    <span className="text-3xl font-extrabold text-foreground font-display flex items-center gap-1.5">
                      <Zap className="h-6 w-6 text-amber-500 fill-amber-500" />
                      {product.price_credits}
                    </span>
                    <span className="text-sm font-semibold text-muted-foreground">Hustle Credits</span>
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" /> Verified Instant Delivery · 100% Guaranteed Access
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button size="lg" variant="hero" className="font-bold shadow-lg gap-2">
                <ShoppingCart className="h-5 w-5" />
                <span>{product.is_free ? "Get Free Access" : `Unlock for ${product.price_credits} Credits`}</span>
              </Button>
            </div>
          </div>

          {/* YouTube Video Section (if viewing images tab and video exists) */}
          {activeMediaTab === "images" && effectiveVideoUrl && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-red-500" />
                <h4 className="font-bold text-sm">Product Video Presentation</h4>
              </div>
              <YouTubeEmbed url={effectiveVideoUrl} title={`${product.name} - Demo`} />
            </div>
          )}

          {/* Description Section */}
          <div className="space-y-4 pt-2">
            <div>
              <h3 className="text-base font-bold font-display mb-2">About This Product</h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {parsed.cleanDescription || "No detailed description provided."}
              </p>
            </div>

            {/* Features list if parsed */}
            {parsed.features.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> What You Get
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {parsed.features.map((feat, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-foreground">
                      <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Access Destination Link */}
            {product.product_access_link && (
              <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-foreground">Access Delivery URL: </span>
                  <span className="font-mono text-primary truncate max-w-xs inline-block align-bottom">{product.product_access_link}</span>
                </div>
                <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                  <a href={product.product_access_link} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3 w-3 mr-1" /> Test Link
                  </a>
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
