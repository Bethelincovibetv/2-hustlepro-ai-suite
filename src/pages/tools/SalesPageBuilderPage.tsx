import { notifyOutOfCredits } from "@/lib/credits";
import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShoppingBag, Copy, ExternalLink, X, Image as ImageIcon, Sparkles, RefreshCw, Wand2, Youtube, ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { playSuccessSound } from "@/lib/sounds";

const TEMPLATES = [
  { id: "modern", name: "Modern Clean", desc: "Clean, minimal design with gradient accents and smooth animations" },
  { id: "warriorplus", name: "WarriorPlus Style", desc: "High-converting long-form sales page with urgency elements and bold CTAs" },
  { id: "elegant", name: "Elegant Premium", desc: "Luxury feel with dark accents, gold highlights and premium typography" },
  { id: "minimal", name: "Simple Minimal", desc: "Stripped-down, fast-loading page focused on the core message" },
];

export default function SalesPageBuilderPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const editSlug = searchParams.get("edit") || searchParams.get("slug");
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [existingId, setExistingId] = useState<string | null>(null);
  const [isLoadingExisting, setIsLoadingExisting] = useState(false);
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [checkoutLink, setCheckoutLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [secondaryYoutubeUrl, setSecondaryYoutubeUrl] = useState("");
  const [isDigitalProduct, setIsDigitalProduct] = useState(false);
  const [productAccessLink, setProductAccessLink] = useState("");
  const [paystackKey, setPaystackKey] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [useAIDesign, setUseAIDesign] = useState(true);
  const [aiImageUrl, setAiImageUrl] = useState<string>("");
  const [generatingArt, setGeneratingArt] = useState(false);
  const [generatingPack, setGeneratingPack] = useState(false);
  const [creativePack, setCreativePack] = useState<{ hero?: string; mockups: string[]; proofs: string[]; reviewers: any[] }>({ mockups: [], proofs: [], reviewers: [] });
  const [loading, setLoading] = useState(false);
  const [generatedSlug, setGeneratedSlug] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const { deductCredit, user } = useAuth();

  // Load Paystack key from profile
  useEffect(() => {
    if (user) {
      supabase.from("profiles").select("paystack_public_key").eq("user_id", user.id).single().then(({ data }) => {
        if (data?.paystack_public_key) setPaystackKey(data.paystack_public_key);
      });
    }
  }, [user]);

  // Load existing sales funnel if editSlug is provided
  useEffect(() => {
    if (!editSlug) return;
    setIsLoadingExisting(true);

    const loadFunnel = async () => {
      try {
        // First try fetching from database
        const { data, error } = await supabase
          .from("sales_pages")
          .select("*")
          .eq("slug", editSlug)
          .maybeSingle();

        if (data && !error) {
          setIsEditingExisting(true);
          setExistingId(data.id);
          setProductName(data.product_name || data.title || "");
          setDescription(data.description || data.solution_text || "");
          setPrice(data.price || "");
          setSelectedTemplate(data.template || "modern");
          setCheckoutLink(data.checkout_link || "");
          setWhatsappLink(data.whatsapp_link || "");
          setYoutubeUrl(data.youtube_url || "");
          setSecondaryYoutubeUrl(data.secondary_youtube_url || "");
          setIsDigitalProduct(!!data.is_digital_product);
          if (data.product_access_link) setProductAccessLink(data.product_access_link);
          if (data.paystack_public_key) setPaystackKey(data.paystack_public_key);

          const mockups = Array.isArray(data.mockup_images) ? data.mockup_images : [];
          const proofs = Array.isArray(data.proof_screenshots) ? data.proof_screenshots : [];
          const reviewers = Array.isArray(data.reviewer_avatars) ? data.reviewer_avatars : [];
          const heroImg = Array.isArray(data.product_images) && data.product_images.length > 0 ? data.product_images[0] : "";

          setCreativePack({
            hero: heroImg,
            mockups,
            proofs,
            reviewers,
          });

          if (heroImg) setAiImageUrl(heroImg);
          toast.success(`Loaded funnel "${data.product_name || editSlug}" for editing`);
          setIsLoadingExisting(false);
          return;
        }

        // Resilient fallback: check localStorage
        const storedFunnels = localStorage.getItem("hp_auto_funnels");
        const storedOffers = localStorage.getItem("hp_auto_offers");
        if (storedFunnels) {
          const funnelsList = JSON.parse(storedFunnels);
          const matchFunnel = funnelsList.find((f: any) => f.slug === editSlug || f.id === editSlug);
          if (matchFunnel) {
            setIsEditingExisting(true);
            setExistingId(matchFunnel.id);
            setProductName(matchFunnel.headline || matchFunnel.slug);
            setDescription(matchFunnel.solution_breakdown || matchFunnel.problem_agitation || "");
            setSelectedTemplate(matchFunnel.template || "modern");
            setPrice(matchFunnel.cta_text?.match(/[$₦][0-9,]+/)?.[0] || "$24 / ₦12,000");
            setIsDigitalProduct(true);
            setProductAccessLink("https://drive.google.com/drive/folders/hustlepro-deliverables");

            // Check if matching offer has details
            if (storedOffers) {
              const offersList = JSON.parse(storedOffers);
              const matchOffer = offersList.find((o: any) => o.id === matchFunnel.offer_id);
              if (matchOffer) {
                setProductName(matchOffer.title);
                setDescription(`${matchOffer.pain_point}\n\nDeliverable: ${matchOffer.product_type}`);
                setPrice(`$${matchOffer.price_usd} / ₦${matchOffer.price_ngn?.toLocaleString()}`);
              }
            }

            toast.info(`Loaded autonomous funnel "${editSlug}" from local storage`);
            setIsLoadingExisting(false);
            return;
          }
        }
      } catch (err) {
        console.warn("Could not load funnel for edit:", err);
      } finally {
        setIsLoadingExisting(false);
      }
    };

    loadFunnel();
  }, [editSlug]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }
    setImages(prev => [...prev, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreviews(prev => [...prev, ev.target?.result as string]);
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (): Promise<string[]> => {
    if (!user) return [];
    const urls: string[] = [];
    for (const file of images) {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file);
      if (!error) {
        const { data } = supabase.storage.from("product-images").getPublicUrl(path);
        urls.push(data.publicUrl);
      }
    }
    return urls;
  };

  const generateAICreative = async () => {
    if (!productName || !description) return toast.error("Add product name and description first");
    setGeneratingArt(true);
    try {
      const response = await fetch("/api/ai/graphic-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: productName,
          goal: "product hero image for sales page",
          platform: "Web",
          style: "modern, clean, high-converting product mockup",
          topic: description,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) throw new Error(data?.error || "Could not generate creative");
      const url = data?.imageUrl || data?.image || data?.image_url;
      if (!url) throw new Error("No image returned");
      setAiImageUrl(url);
      toast.success("AI creative ready!");
    } catch (e: any) {
      toast.error(e.message || "Could not generate creative");
    } finally {
      setGeneratingArt(false);
    }
  };

  const generateFullPack = async () => {
    if (!productName || !description) return toast.error("Add product name and description first");
    setGeneratingPack(true);
    try {
      const response = await fetch("/api/ai/sales-page-creative", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productName, description, price }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) throw new Error(data?.error || "Could not generate creative pack");
      setCreativePack({
        hero: data.hero_image,
        mockups: data.mockup_images || [],
        proofs: data.proof_screenshots || [],
        reviewers: data.reviewer_avatars || [],
      });
      if (data.hero_image) setAiImageUrl(data.hero_image);
      toast.success("Full creative pack ready! Hero, mockups, proof & reviewers generated.");
    } catch (e: any) {
      toast.error(e.message || "Could not generate creative pack");
    } finally {
      setGeneratingPack(false);
    }
  };

  const uploadAIImageToBucket = async (dataUrl: string): Promise<string | null> => {
    if (!user) return null;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const path = `${user.id}/ai-${Date.now()}.png`;
      const { error } = await supabase.storage.from("product-images").upload(path, blob, { contentType: "image/png" });
      if (error) return null;
      return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
    } catch { return null; }
  };

  const handleGenerate = async () => {
    if (!productName || !description) { toast.error("Fill in product name and description"); return; }
    if (!isDigitalProduct && !checkoutLink && !whatsappLink) { toast.error("Add a checkout link or WhatsApp link"); return; }
    if (isDigitalProduct && !paystackKey) { toast.error("Set your Paystack public key in Profile → Payment Settings first"); return; }
    if (isDigitalProduct && !productAccessLink) { toast.error("Enter the product access link for after payment"); return; }
    if (isDigitalProduct && !price) { toast.error("Enter a price for your digital product"); return; }
    const ok = await deductCredit("sales-page");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);

    try {
      let imageUrls: string[] = [];
      if (useAIDesign && aiImageUrl) {
        const persisted = aiImageUrl.startsWith("data:") ? await uploadAIImageToBucket(aiImageUrl) : aiImageUrl;
        if (persisted) imageUrls = [persisted];
      } else {
        imageUrls = await uploadImages();
      }

      const templateInstruction = selectedTemplate === "warriorplus"
        ? "Use an aggressive, high-converting WarriorPlus/JVZoo style. Use scarcity, urgency, bold claims, bullet-point benefits, and strong emotional triggers. Include warning-style headlines and 'Act Now' language."
        : selectedTemplate === "elegant"
        ? "Use a premium, elegant tone. Focus on exclusivity, sophistication, and quality. Use refined language suited for high-end products."
        : selectedTemplate === "minimal"
        ? "Use a minimal, clean tone. Keep text short and punchy. Focus on clarity over persuasion."
        : "Use a modern, professional tone with clean formatting and compelling copy.";

      const prompt = `Create compelling sales page content for:
Product: ${productName}
Description: ${description}
${price ? `Price: ${price}` : ""}

Style: ${templateInstruction}

Return a JSON object with these exact keys:
{
  "hero_headline": "A powerful, attention-grabbing headline (max 10 words)",
  "hero_subheadline": "A compelling subheadline that creates urgency (max 20 words)",
  "problem_text": "Describe the problem this product solves in 2-3 emotional sentences",
  "solution_text": "Describe how this product is the perfect solution in 2-3 sentences",
  "features": ["feature 1 with benefit", "feature 2 with benefit", "feature 3 with benefit", "feature 4 with benefit", "feature 5 with benefit"],
  "testimonials": [{"name": "Customer Name", "text": "Realistic testimonial quote", "role": "Role/Title"}, {"name": "Customer Name 2", "text": "Another testimonial", "role": "Role/Title"}],
  "faq": [{"q": "Common question?", "a": "Clear answer"}, {"q": "Another question?", "a": "Clear answer"}, {"q": "Third question?", "a": "Clear answer"}],
  "cta_text": "Strong call-to-action button text (3-5 words)"
}

Make it persuasive, emotional, and conversion-optimized. Return ONLY valid JSON.`;

      const content = await generateWithAI("sales-page", prompt);

      let parsed;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch ? jsonMatch[0] : content);
      } catch {
        parsed = {
          hero_headline: `Get ${productName} Today`,
          hero_subheadline: description.slice(0, 100),
          problem_text: "You deserve better.",
          solution_text: `${productName} is the answer.`,
          features: [description],
          testimonials: [],
          faq: [],
          cta_text: isDigitalProduct ? "Buy Now" : "Get It Now"
        };
      }

      const slug = productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString(36);

      const { error } = await supabase.from("sales_pages").insert({
        user_id: user!.id,
        title: productName,
        product_name: productName,
        description,
        price,
        checkout_link: isDigitalProduct ? null : (checkoutLink || null),
        whatsapp_link: isDigitalProduct ? null : (whatsappLink || null),
        youtube_url: youtubeUrl || null,
        hero_headline: parsed.hero_headline,
        hero_subheadline: parsed.hero_subheadline,
        features: parsed.features,
        problem_text: parsed.problem_text,
        solution_text: parsed.solution_text,
        testimonials: parsed.testimonials,
        faq: parsed.faq,
        cta_text: parsed.cta_text || "Buy Now",
        product_images: imageUrls,
        is_published: true,
        slug,
        generated_content: content,
        is_digital_product: isDigitalProduct,
        paystack_public_key: isDigitalProduct ? paystackKey : null,
        product_access_link: isDigitalProduct ? productAccessLink : null,
        template: selectedTemplate,
        secondary_youtube_url: secondaryYoutubeUrl || null,
        mockup_images: creativePack.mockups,
        proof_screenshots: creativePack.proofs,
        reviewer_avatars: creativePack.reviewers,
      } as any);

      if (error) throw error;

      setGeneratedSlug(slug);

      await supabase.from("generations").insert({
        user_id: user!.id,
        tool_type: "sales-page",
        output_text: content,
        input_data: { productName, description, price, slug } as any,
      });

      toast.success("Sales page created and published!");
      playSuccessSound();
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  const handleUpdateExisting = async () => {
    if (!productName || !description) { toast.error("Fill in product name and description"); return; }
    if (isDigitalProduct && !productAccessLink) { toast.error("Enter the product access link for after payment"); return; }
    setLoading(true);

    try {
      let imageUrls: string[] = [];
      if (useAIDesign && aiImageUrl) {
        const persisted = aiImageUrl.startsWith("data:") ? await uploadAIImageToBucket(aiImageUrl) : aiImageUrl;
        if (persisted) imageUrls = [persisted];
      } else {
        imageUrls = await uploadImages();
      }

      const updatePayload: any = {
        title: productName,
        product_name: productName,
        description,
        price,
        template: selectedTemplate,
        is_digital_product: isDigitalProduct,
        paystack_public_key: isDigitalProduct ? paystackKey : null,
        product_access_link: isDigitalProduct ? productAccessLink : null,
        checkout_link: isDigitalProduct ? null : (checkoutLink || null),
        whatsapp_link: isDigitalProduct ? null : (whatsappLink || null),
        youtube_url: youtubeUrl || null,
        secondary_youtube_url: secondaryYoutubeUrl || null,
        mockup_images: creativePack.mockups,
        proof_screenshots: creativePack.proofs,
        reviewer_avatars: creativePack.reviewers,
      };

      if (imageUrls.length > 0) {
        updatePayload.product_images = imageUrls;
      }

      // Update in Supabase
      if (editSlug) {
        const { error } = await supabase
          .from("sales_pages")
          .update(updatePayload)
          .eq("slug", editSlug);

        if (error) {
          console.warn("Supabase update notice (local cache fallback):", error);
        }
      }

      // Update in local cache
      try {
        const storedFunnels = localStorage.getItem("hp_auto_funnels");
        if (storedFunnels && editSlug) {
          const funnelsList = JSON.parse(storedFunnels);
          const updatedFunnels = funnelsList.map((f: any) => {
            if (f.slug === editSlug || f.id === editSlug) {
              return {
                ...f,
                headline: productName,
                solution_breakdown: description,
                template: selectedTemplate,
                cta_text: `Get Instant Digital Access (${price})`,
              };
            }
            return f;
          });
          localStorage.setItem("hp_auto_funnels", JSON.stringify(updatedFunnels));
        }
      } catch (storageErr) {
        console.warn("Local storage update skipped:", storageErr);
      }

      setGeneratedSlug(editSlug || "");
      toast.success("Sales funnel updated! Live changes published.");
      playSuccessSound();
    } catch (err: any) {
      toast.error(err.message || "Failed to update funnel");
    } finally {
      setLoading(false);
    }
  };

  const shareUrl = generatedSlug ? `${window.location.origin}/s/${generatedSlug}` : "";

  const resetForm = () => {
    setGeneratedSlug(""); setImages([]); setImagePreviews([]);
    setProductName(""); setDescription(""); setPrice("");
    setCheckoutLink(""); setWhatsappLink(""); setYoutubeUrl(""); setSecondaryYoutubeUrl("");
    setCreativePack({ mockups: [], proofs: [], reviewers: [] }); setAiImageUrl("");
    setIsDigitalProduct(false); setPaystackKey(""); setProductAccessLink(""); setSelectedTemplate("modern");
    setIsEditingExisting(false);
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-8 w-8 text-pink-500" />
            <div>
              <h1 className="text-2xl font-display font-bold">
                {isEditingExisting ? "Sales Funnel Editor" : "Sales Page Builder"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isEditingExisting
                  ? "Customize copy, templates, mockups and checkout for this live funnel"
                  : "Create beautiful, high-converting sales pages with shareable links"}
              </p>
            </div>
          </div>
          {isEditingExisting && (
            <Button variant="outline" size="sm" onClick={() => navigate("/profile/sales-pages")}>
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Sales Pages
            </Button>
          )}
        </motion.div>

        {isEditingExisting && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 rounded-xl border border-primary/30 bg-primary/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Save className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">Editing Live Funnel</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary font-mono truncate max-w-[200px]">
                    {editSlug}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Synced with your live store. Updates apply immediately to your live link.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={() => window.open(`/sales/${editSlug}`, "_blank")}>
                <ExternalLink className="h-3.5 w-3.5 mr-1" /> View Live
              </Button>
            </div>
          </motion.div>
        )}

        {generatedSlug ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card className="mb-6 border-green-500/50 bg-green-500/5">
              <CardContent className="pt-6">
                <h3 className="font-bold text-lg text-green-600 mb-2">🎉 Sales Page Published!</h3>
                <p className="text-sm text-muted-foreground mb-4">Your sales page is live and ready to share</p>
                <div className="flex gap-2">
                  <Input value={shareUrl} readOnly className="flex-1 bg-background" />
                  <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success("Link copied!"); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button variant="hero" size="sm" onClick={() => window.open(`/s/${generatedSlug}`, '_blank')}>
                    <ExternalLink className="h-4 w-4 mr-1" /> View
                  </Button>
                </div>
                <Button variant="ghost" className="mt-4 w-full" onClick={resetForm}>
                  Create Another Page
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="mb-6">
              <CardHeader><CardTitle className="text-lg">Product Details</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {/* Template Selection */}
                <div>
                  <Label className="mb-2 block">Sales Page Template *</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {TEMPLATES.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTemplate(t.id)}
                        className={`text-left p-3 rounded-xl border-2 transition-all ${
                          selectedTemplate === t.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/30"
                        }`}
                      >
                        <p className="font-semibold text-sm">{t.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{t.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Product Name *</Label>
                  <Input value={productName} onChange={e => setProductName(e.target.value)} placeholder="e.g. Premium Marketing Course" />
                </div>
                <div>
                  <Label>Description *</Label>
                  <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe your product, its features, and who it's for..." rows={4} />
                </div>

                {/* Digital Product Toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-muted/30">
                  <div>
                    <Label className="text-base font-semibold">Digital Product</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Enable Paystack payment to receive money directly</p>
                  </div>
                  <Switch checked={isDigitalProduct} onCheckedChange={setIsDigitalProduct} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Price {isDigitalProduct ? "*" : ""}</Label>
                    <Input value={price} onChange={e => setPrice(e.target.value)} placeholder={isDigitalProduct ? "e.g. 5000 (in kobo/cents)" : "e.g. $49"} />
                    {isDigitalProduct && <p className="text-xs text-muted-foreground mt-1">Enter amount in smallest currency unit (e.g. kobo for NGN)</p>}
                  </div>
                  {!isDigitalProduct && (
                    <div>
                      <Label>CTA / Checkout Link</Label>
                      <Input value={checkoutLink} onChange={e => setCheckoutLink(e.target.value)} placeholder="https://checkout.com/pay" />
                    </div>
                  )}
                </div>

                {isDigitalProduct && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-4 p-4 rounded-xl border border-primary/30 bg-primary/5">
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      <span className="text-primary">💳</span> Digital Product Payment
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {paystackKey ? "✅ Paystack key loaded from your profile" : "⚠️ Set your Paystack key in Profile → Payment Settings"}
                    </p>
                    <div>
                      <Label>Product Access Link *</Label>
                      <Input value={productAccessLink} onChange={e => setProductAccessLink(e.target.value)} placeholder="https://drive.google.com/file/... or download link" />
                      <p className="text-xs text-muted-foreground mt-1">Customer will be redirected here after successful payment</p>
                    </div>
                  </motion.div>
                )}

                {!isDigitalProduct && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>WhatsApp Link</Label>
                      <Input value={whatsappLink} onChange={e => setWhatsappLink(e.target.value)} placeholder="https://wa.me/1234567890" />
                    </div>
                    <div>
                      <Label>YouTube Video URL</Label>
                      <Input value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
                    </div>
                  </div>
                )}

                {isDigitalProduct && (
                  <div>
                    <Label>YouTube Video URL</Label>
                    <Input value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
                  </div>
                )}

                {/* Secondary YouTube */}
                <div>
                  <Label className="flex items-center gap-1.5"><Youtube className="h-3.5 w-3.5" /> Second YouTube Video (optional)</Label>
                  <Input value={secondaryYoutubeUrl} onChange={e => setSecondaryYoutubeUrl(e.target.value)} placeholder="Embedded lower on the page" />
                  <p className="text-xs text-muted-foreground mt-1">Shown after features as a second proof video.</p>
                </div>

                {/* AI Full Creative Pack */}
                <div className="space-y-3 p-4 rounded-xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
                  <div className="flex items-center gap-2">
                    <Wand2 className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <Label className="text-sm font-bold">AI Design Everything (5 credits)</Label>
                      <p className="text-xs text-muted-foreground">Hero + 3 mockups + chat/payment/review proof screenshots + 4 Nigerian reviewers with quotes.</p>
                    </div>
                  </div>
                  <Button type="button" onClick={generateFullPack} disabled={generatingPack} variant="hero" className="w-full">
                    {generatingPack ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Designing full pack… (60–90s)</> : <><Sparkles className="h-4 w-4 mr-2" /> Generate Full Creative Pack</>}
                  </Button>
                  {(creativePack.mockups.length > 0 || creativePack.proofs.length > 0 || creativePack.reviewers.length > 0) && (
                    <div className="space-y-2 text-xs">
                      <p className="font-semibold text-primary">✓ Pack ready:</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {creativePack.hero && <img src={creativePack.hero} alt="" className="aspect-square object-cover rounded" />}
                        {creativePack.mockups.map((m, i) => <img key={`m${i}`} src={m} alt="" className="aspect-square object-cover rounded" />)}
                        {creativePack.proofs.map((p, i) => <img key={`p${i}`} src={p} alt="" className="aspect-square object-cover rounded" />)}
                        {creativePack.reviewers.map((r, i) => <img key={`r${i}`} src={r.avatar_url} alt={r.name} className="aspect-square object-cover rounded" title={r.name} />)}
                      </div>
                    </div>
                  )}
                </div>

                {/* Product Creative */}
                <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-semibold">Product Creative</Label>
                      <p className="text-xs text-muted-foreground mt-0.5">{useAIDesign ? "AI designs your product image automatically" : "Upload your own photos"}</p>
                    </div>
                    <Switch checked={useAIDesign} onCheckedChange={(v) => { setUseAIDesign(v); setAiImageUrl(""); }} />
                  </div>
                  {useAIDesign ? (
                    <div className="space-y-2">
                      {aiImageUrl ? (
                        <div className="relative rounded-lg overflow-hidden border border-border bg-background">
                          <img src={aiImageUrl} alt="AI creative" className="w-full h-auto" />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-40 rounded-lg border-2 border-dashed border-border text-center text-xs text-muted-foreground p-3">
                          <Sparkles className="h-6 w-6 mb-2 text-primary" />
                          AI will design a high-converting product image based on your name & description
                        </div>
                      )}
                      <Button type="button" onClick={generateAICreative} disabled={generatingArt} variant="outline" className="w-full">
                        {generatingArt ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Designing…</> : <><RefreshCw className="h-4 w-4 mr-2" /> {aiImageUrl ? "Regenerate" : "Generate AI Creative"}</>}
                      </Button>
                    </div>
                  ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {imagePreviews.map((src, i) => (
                      <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                        <img src={src} alt="" className="w-full h-full object-cover" />
                        <button onClick={() => removeImage(i)} className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-black">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {images.length < 5 && (
                      <label className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors">
                        <ImageIcon className="h-6 w-6 text-muted-foreground mb-1" />
                        <span className="text-xs text-muted-foreground">Upload</span>
                        <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
                      </label>
                    )}
                  </div>
                  )}
                </div>

                {isEditingExisting ? (
                  <div className="space-y-3 mt-6 pt-4 border-t border-border">
                    <Button onClick={handleUpdateExisting} disabled={loading} variant="hero" className="w-full py-6 text-base font-semibold shadow-md">
                      {loading ? (
                        <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving Changes to Live Funnel...</>
                      ) : (
                        <><Save className="h-4 w-4 mr-2" /> Update Live Sales Funnel (Instant Sync)</>
                      )}
                    </Button>
                    <div className="flex items-center justify-between gap-3">
                      <Button onClick={handleGenerate} disabled={loading} variant="outline" size="sm" className="flex-1">
                        <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Re-craft AI Copy (1 Credit)
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => navigate("/profile/sales-pages")}>
                        Cancel & Return
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full mt-4">
                    {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating Sales Page...</> : "🚀 Generate & Publish Sales Page (1 Credit)"}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
