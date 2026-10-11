import React, { useState, useRef } from "react";
import { PexelsPhoto, searchPexelsPhotos } from "@/lib/pexels";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Download,
  Sparkles,
  Search,
  ExternalLink,
  Layers,
  Smartphone,
  Maximize2,
  RefreshCw,
  Camera,
  Check,
} from "lucide-react";
import { toast } from "sonner";

export interface ProductFlyer {
  id: string;
  format: "square" | "story" | "landscape";
  aspect_ratio: "1:1" | "9:16" | "16:9";
  headline: string;
  subheadline: string;
  badge_text: string;
  price_display: string;
  cta_text: string;
  features: string[];
  bg_image_url: string;
  photographer: string;
  photographer_url?: string;
}

export interface FlyerPack {
  square: ProductFlyer;
  story: ProductFlyer;
  landscape: ProductFlyer;
}

interface ProductPromoFlyerCardProps {
  productTitle: string;
  productPrice?: number | string;
  currency?: string;
  initialFlyers?: FlyerPack;
  onFlyerUpdate?: (updatedPack: FlyerPack) => void;
}

export const ProductPromoFlyerCard: React.FC<ProductPromoFlyerCardProps> = ({
  productTitle,
  productPrice = 47,
  currency = "$",
  initialFlyers,
  onFlyerUpdate,
}) => {
  const [activeFormat, setActiveFormat] = useState<"square" | "story" | "landscape">("square");
  const [isExporting, setIsExporting] = useState(false);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [photoSearchQuery, setPhotoSearchQuery] = useState(productTitle);
  const [isSearchingPhotos, setIsSearchingPhotos] = useState(false);
  const [searchResults, setSearchResults] = useState<PexelsPhoto[]>([]);

  // Default flyer templates populated with product details
  const [flyers, setFlyers] = useState<FlyerPack>(() => {
    if (initialFlyers) return initialFlyers;

    const formattedPrice = typeof productPrice === "number" ? `${currency}${productPrice}` : `${productPrice}`;

    return {
      square: {
        id: "flyer-sq-1",
        format: "square",
        aspect_ratio: "1:1",
        headline: productTitle || "High-Ticket Digital Asset",
        subheadline: "Complete Done-For-You Commercial System & License",
        badge_text: "INSTANT ACCESS • 2026 EDITION",
        price_display: formattedPrice,
        cta_text: "DOWNLOAD SYSTEM NOW",
        features: ["Fully Customizable Assets", "Lifetime Commercial Rights", "Zero Setup Required"],
        bg_image_url: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1080",
        photographer: "Fauxels (via Pexels)",
        photographer_url: "https://www.pexels.com/@fauxels",
      },
      story: {
        id: "flyer-st-1",
        format: "story",
        aspect_ratio: "9:16",
        headline: productTitle || "High-Ticket Digital Asset",
        subheadline: "Scale Your Revenue With Ready-To-Deploy Assets",
        badge_text: "LIMITED TIME DROP",
        price_display: formattedPrice,
        cta_text: "SWIPE UP / TAP TO GET ACCESS",
        features: ["Plug & Play Templates", "Step-by-Step Training", "Commercial License"],
        bg_image_url: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1920&w=1080",
        photographer: "Fauxels (via Pexels)",
        photographer_url: "https://www.pexels.com/@fauxels",
      },
      landscape: {
        id: "flyer-ls-1",
        format: "landscape",
        aspect_ratio: "16:9",
        headline: productTitle || "High-Ticket Digital Asset",
        subheadline: "The Complete High-Converting Launch System For Solopreneurs & Agencies",
        badge_text: "VERIFIED HIGH-CONVERTING",
        price_display: formattedPrice,
        cta_text: "UNLOCK INSTANT ACCESS",
        features: ["Ready-Made Templates", "Proven Conversion Copy", "Instant Delivery"],
        bg_image_url: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1920",
        photographer: "Andrea Piacquadio (via Pexels)",
        photographer_url: "https://www.pexels.com/@olly",
      },
    };
  });

  const currentFlyer = flyers[activeFormat];
  const flyerContainerRef = useRef<HTMLDivElement>(null);

  // Search Pexels to replace photo background
  const handleSearchPhotos = async () => {
    if (!photoSearchQuery.trim()) return;
    setIsSearchingPhotos(true);
    try {
      const orientation = activeFormat === "story" ? "portrait" : activeFormat === "landscape" ? "landscape" : "square";
      const photos = await searchPexelsPhotos(photoSearchQuery, { orientation, perPage: 9 });
      setSearchResults(photos);
    } catch {
      toast.error("Failed to query Pexels API");
    } finally {
      setIsSearchingPhotos(false);
    }
  };

  // Select photo from Pexels results
  const selectPhoto = (photo: PexelsPhoto) => {
    const photoUrl =
      activeFormat === "story"
        ? photo.src.portrait || photo.src.large2x
        : activeFormat === "landscape"
        ? photo.src.landscape || photo.src.large2x
        : photo.src.large2x || photo.src.large;

    const updated = {
      ...flyers,
      [activeFormat]: {
        ...flyers[activeFormat],
        bg_image_url: photoUrl,
        photographer: `${photo.photographer} (via Pexels)`,
        photographer_url: photo.photographer_url,
      },
    };

    setFlyers(updated);
    if (onFlyerUpdate) onFlyerUpdate(updated);
    setShowPhotoPicker(false);
    toast.success(`Updated background photo via Pexels photographer ${photo.photographer}!`);
  };

  // High-Resolution 1080p Canvas Exporter with Cross-Origin Fallback
  const downloadHighResPNG = async () => {
    setIsExporting(true);
    toast.info("Composing ultra high-resolution PNG flyer...");

    try {
      // Dimensions based on selected format
      const width = activeFormat === "story" ? 1080 : activeFormat === "landscape" ? 1920 : 1080;
      const height = activeFormat === "story" ? 1920 : activeFormat === "landscape" ? 1080 : 1080;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) throw new Error("Could not initialize canvas context");

      // Draw background image or luxury gradient
      const img = new Image();
      img.crossOrigin = "anonymous";

      const loadImagePromise = new Promise<boolean>((resolve) => {
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = currentFlyer.bg_image_url;
      });

      const loaded = await loadImagePromise;

      if (loaded) {
        // Draw image covering canvas with cover ratio
        const scale = Math.max(width / img.width, height / img.height);
        const x = width / 2 - (img.width / 2) * scale;
        const y = height / 2 - (img.height / 2) * scale;
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
      } else {
        // Fallback rich gradient if CORS blocks direct canvas export
        const bgGrad = ctx.createLinearGradient(0, 0, width, height);
        bgGrad.addColorStop(0, "#090d16");
        bgGrad.addColorStop(0.5, "#0f172a");
        bgGrad.addColorStop(1, "#020617");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw Multi-stage Vignette / Scrim Gradient for WCAG AA readability
      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      scrim.addColorStop(0, "rgba(2, 6, 23, 0.65)");
      scrim.addColorStop(0.35, "rgba(2, 6, 23, 0.75)");
      scrim.addColorStop(0.7, "rgba(2, 6, 23, 0.92)");
      scrim.addColorStop(1, "rgba(2, 6, 23, 0.98)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);

      // Top glowing accent line
      const accentGrad = ctx.createLinearGradient(0, 0, width, 0);
      accentGrad.addColorStop(0, "#3b82f6");
      accentGrad.addColorStop(0.5, "#6366f1");
      accentGrad.addColorStop(1, "#ec4899");
      ctx.fillStyle = accentGrad;
      ctx.fillRect(0, 0, width, 10);

      // Typography Settings
      ctx.textBaseline = "middle";

      const paddingX = width * 0.08;
      let cursorY = height * (activeFormat === "story" ? 0.12 : activeFormat === "landscape" ? 0.15 : 0.12);

      // Badge Pill
      const badgeText = currentFlyer.badge_text.toUpperCase();
      ctx.font = "bold 24px sans-serif";
      const badgeWidth = ctx.measureText(badgeText).width + 36;
      const badgeHeight = 46;

      ctx.fillStyle = "rgba(99, 102, 241, 0.25)";
      ctx.strokeStyle = "rgba(129, 140, 248, 0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(paddingX, cursorY, badgeWidth, badgeHeight, 23);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#818cf8";
      ctx.textAlign = "left";
      ctx.fillText(badgeText, paddingX + 18, cursorY + badgeHeight / 2);

      cursorY += badgeHeight + (activeFormat === "story" ? 50 : 35);

      // Main Headline
      ctx.fillStyle = "#ffffff";
      const headlineFontSize = activeFormat === "story" ? 64 : activeFormat === "landscape" ? 58 : 56;
      ctx.font = `900 ${headlineFontSize}px system-ui, sans-serif`;

      // Word-wrap headline
      const words = currentFlyer.headline.split(" ");
      let line = "";
      const maxTextWidth = width - paddingX * 2;
      const lineHeight = headlineFontSize * 1.25;

      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxTextWidth && n > 0) {
          ctx.fillText(line.trim(), paddingX, cursorY);
          line = words[n] + " ";
          cursorY += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line.trim(), paddingX, cursorY);
      cursorY += lineHeight + 15;

      // Subheadline
      ctx.fillStyle = "#94a3b8";
      const subFontSize = activeFormat === "story" ? 32 : 28;
      ctx.font = `500 ${subFontSize}px system-ui, sans-serif`;
      ctx.fillText(currentFlyer.subheadline, paddingX, cursorY);

      cursorY += (activeFormat === "story" ? 80 : 50);

      // Feature Checkmarks
      if (currentFlyer.features && currentFlyer.features.length > 0) {
        ctx.font = "600 26px system-ui, sans-serif";
        currentFlyer.features.slice(0, 3).forEach((feat) => {
          ctx.fillStyle = "#10b981";
          ctx.fillText("✓", paddingX, cursorY);
          ctx.fillStyle = "#e2e8f0";
          ctx.fillText(feat, paddingX + 35, cursorY);
          cursorY += 48;
        });
      }

      // Bottom Section: Price & CTA Badge
      const bottomAreaY = height - (activeFormat === "story" ? 220 : activeFormat === "landscape" ? 180 : 190);

      // Price Tag Box
      const priceBoxWidth = 240;
      const priceBoxHeight = 85;
      ctx.fillStyle = "rgba(16, 185, 129, 0.15)";
      ctx.strokeStyle = "rgba(16, 185, 129, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(paddingX, bottomAreaY, priceBoxWidth, priceBoxHeight, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#10b981";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("EXCLUSIVE PRICE", paddingX + 24, bottomAreaY + 28);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 38px monospace";
      ctx.fillText(currentFlyer.price_display, paddingX + 24, bottomAreaY + 60);

      // Big CTA Button Box
      const ctaX = paddingX + priceBoxWidth + 24;
      const ctaWidth = width - ctaX - paddingX;
      ctx.fillStyle = "#6366f1";
      ctx.beginPath();
      ctx.roundRect(ctaX, bottomAreaY, ctaWidth, priceBoxHeight, 16);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(currentFlyer.cta_text, ctaX + ctaWidth / 2, bottomAreaY + priceBoxHeight / 2);

      // Attribution watermark
      ctx.textAlign = "right";
      ctx.fillStyle = "#64748b";
      ctx.font = "14px sans-serif";
      ctx.fillText(`Visuals via Pexels (${currentFlyer.photographer}) • HustlePro`, width - paddingX, height - 30);

      // Convert to blob and download
      canvas.toBlob((blob) => {
        if (!blob) {
          toast.error("Failed to compile image blob");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const sanitizedTitle = (productTitle || "product").toLowerCase().replace(/[^a-z0-9]/g, "-");
        a.download = `${sanitizedTitle}-flyer-${activeFormat}-1080p.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success(`Downloaded high-res ${activeFormat.toUpperCase()} flyer (PNG)!`);
      }, "image/png");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to download PNG flyer");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 shadow-xl backdrop-blur-md">
      {/* Header bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
              <Camera className="h-4 w-4" />
            </span>
            <h3 className="text-base font-semibold text-slate-100">Pexels Promo Flyer Pack</h3>
            <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs">
              Autonomous Multi-Format
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Engineered with high-converting photography, high-contrast typography, and instant 1080p PNG export.
          </p>
        </div>

        {/* Ratio Selector Buttons */}
        <div className="flex items-center rounded-xl bg-slate-900/90 p-1 border border-slate-800">
          <button
            onClick={() => setActiveFormat("square")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              activeFormat === "square"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            1:1 Square
          </button>
          <button
            onClick={() => setActiveFormat("story")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              activeFormat === "story"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            9:16 Story
          </button>
          <button
            onClick={() => setActiveFormat("landscape")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              activeFormat === "landscape"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Maximize2 className="h-3.5 w-3.5" />
            16:9 Banner
          </button>
        </div>
      </div>

      {/* Main Preview Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Flyer Canvas Preview */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center">
          <div
            ref={flyerContainerRef}
            className={`relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/60 shadow-2xl transition-all duration-300 ${
              activeFormat === "square"
                ? "aspect-square"
                : activeFormat === "story"
                ? "aspect-[9/16] max-w-[340px]"
                : "aspect-video"
            }`}
          >
            {/* Background Photographic Image */}
            <img
              src={currentFlyer.bg_image_url}
              alt={currentFlyer.headline}
              className="absolute inset-0 h-full w-full object-cover"
            />

            {/* Scrim Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/40" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-transparent to-slate-950/40" />

            {/* Glowing Accent Top Bar */}
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-pink-500" />

            {/* Flyer Content Layout */}
            <div className="relative flex h-full flex-col justify-between p-5 sm:p-6 text-white z-10">
              {/* Top Meta & Badge */}
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3 py-1 text-[11px] font-semibold text-indigo-300 tracking-wide">
                  <Sparkles className="h-3 w-3" />
                  {currentFlyer.badge_text}
                </div>

                <h4
                  className={`font-display font-black tracking-tight leading-tight text-white drop-shadow-md ${
                    activeFormat === "story"
                      ? "text-2xl sm:text-3xl"
                      : activeFormat === "landscape"
                      ? "text-xl sm:text-2xl"
                      : "text-2xl"
                  }`}
                >
                  {currentFlyer.headline}
                </h4>

                <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
                  {currentFlyer.subheadline}
                </p>

                {/* Value bullets */}
                <div className="space-y-1.5 pt-1">
                  {currentFlyer.features.slice(0, 3).map((feat, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-200">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 text-[10px]">
                        ✓
                      </span>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Conversion Box */}
              <div className="pt-4 border-t border-slate-700/60 mt-auto">
                <div className="flex items-center justify-between gap-3">
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3 py-1.5 backdrop-blur-sm">
                    <span className="block text-[10px] font-medium text-emerald-400 uppercase tracking-wider">
                      Price
                    </span>
                    <span className="text-lg font-bold font-mono text-emerald-300">
                      {currentFlyer.price_display}
                    </span>
                  </div>

                  <div className="flex-1 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2.5 text-center text-xs font-bold text-white shadow-lg shadow-indigo-500/25">
                    {currentFlyer.cta_text}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Photo by {currentFlyer.photographer}</span>
                  <span className="font-mono">{currentFlyer.aspect_ratio}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Customization & Action Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <h4 className="text-sm font-semibold text-slate-200">Flyer Composition Controls</h4>

            <div>
              <Label className="text-xs text-slate-400">Headline</Label>
              <Input
                value={currentFlyer.headline}
                onChange={(e) => {
                  const updated = {
                    ...flyers,
                    [activeFormat]: { ...currentFlyer, headline: e.target.value },
                  };
                  setFlyers(updated);
                  if (onFlyerUpdate) onFlyerUpdate(updated);
                }}
                className="mt-1 bg-slate-950 border-slate-800 text-xs text-white"
              />
            </div>

            <div>
              <Label className="text-xs text-slate-400">Subheadline</Label>
              <Input
                value={currentFlyer.subheadline}
                onChange={(e) => {
                  const updated = {
                    ...flyers,
                    [activeFormat]: { ...currentFlyer, subheadline: e.target.value },
                  };
                  setFlyers(updated);
                  if (onFlyerUpdate) onFlyerUpdate(updated);
                }}
                className="mt-1 bg-slate-950 border-slate-800 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs text-slate-400">Badge Text</Label>
                <Input
                  value={currentFlyer.badge_text}
                  onChange={(e) => {
                    const updated = {
                      ...flyers,
                      [activeFormat]: { ...currentFlyer, badge_text: e.target.value },
                    };
                    setFlyers(updated);
                    if (onFlyerUpdate) onFlyerUpdate(updated);
                  }}
                  className="mt-1 bg-slate-950 border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-400">Display Price</Label>
                <Input
                  value={currentFlyer.price_display}
                  onChange={(e) => {
                    const updated = {
                      ...flyers,
                      [activeFormat]: { ...currentFlyer, price_display: e.target.value },
                    };
                    setFlyers(updated);
                    if (onFlyerUpdate) onFlyerUpdate(updated);
                  }}
                  className="mt-1 bg-slate-950 border-slate-800 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs text-slate-400">Call-To-Action</Label>
              <Input
                value={currentFlyer.cta_text}
                onChange={(e) => {
                  const updated = {
                    ...flyers,
                    [activeFormat]: { ...currentFlyer, cta_text: e.target.value },
                  };
                  setFlyers(updated);
                  if (onFlyerUpdate) onFlyerUpdate(updated);
                }}
                className="mt-1 bg-slate-950 border-slate-800 text-xs text-white"
              />
            </div>
          </div>

          {/* Background Replacement Picker via Pexels */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">Pexels Background Photography</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowPhotoPicker(!showPhotoPicker);
                  if (!showPhotoPicker && searchResults.length === 0) {
                    handleSearchPhotos();
                  }
                }}
                className="h-7 text-xs border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10"
              >
                <Search className="h-3 w-3 mr-1" />
                {showPhotoPicker ? "Hide Photos" : "Browse Pexels"}
              </Button>
            </div>

            {showPhotoPicker && (
              <div className="space-y-3 pt-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Search Pexels photos..."
                    value={photoSearchQuery}
                    onChange={(e) => setPhotoSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearchPhotos()}
                    className="bg-slate-950 border-slate-800 text-xs"
                  />
                  <Button
                    size="sm"
                    onClick={handleSearchPhotos}
                    disabled={isSearchingPhotos}
                    className="bg-indigo-600 hover:bg-indigo-500 text-xs"
                  >
                    {isSearchingPhotos ? <RefreshCw className="h-3 w-3 animate-spin" /> : "Search"}
                  </Button>
                </div>

                {searchResults.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                    {searchResults.map((photo) => (
                      <div
                        key={photo.id}
                        onClick={() => selectPhoto(photo)}
                        className="group relative cursor-pointer overflow-hidden rounded-lg border border-slate-800 hover:border-indigo-500 transition-all aspect-square"
                      >
                        <img
                          src={photo.src.tiny}
                          alt={photo.alt}
                          className="h-full w-full object-cover group-hover:scale-110 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 text-center py-2">
                    Enter a niche or keyword to browse curated Pexels photos
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Primary Export Actions */}
          <div className="space-y-2 pt-1">
            <Button
              onClick={downloadHighResPNG}
              disabled={isExporting}
              className="w-full h-11 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-600 text-white font-semibold shadow-lg shadow-emerald-900/30 text-sm"
            >
              {isExporting ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Generating High-Res 1080p PNG...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Download {activeFormat.toUpperCase()} Flyer (PNG)
                </>
              )}
            </Button>

            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>Ready for Instagram, Facebook, X, TikTok & Ads</span>
              {currentFlyer.photographer_url && (
                <a
                  href={currentFlyer.photographer_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-slate-400 hover:text-indigo-400"
                >
                  Photographer Profile <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProductPromoFlyerCard;
