import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowRight, MousePointerClick, Image as ImageIcon } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import GGDAdBanner from "@/components/ads/GGDAdBanner";

interface PricingOption {
  id: string;
  duration_days: number;
  credit_cost: number;
  label: string;
}

export default function CreateAdPage() {
  const { user, credits } = useAuth();
  const navigate = useNavigate();
  const [pricing, setPricing] = useState<PricingOption[]>([]);
  const [title, setTitle] = useState("");
  const [targetLink, setTargetLink] = useState("");
  const [selectedDuration, setSelectedDuration] = useState("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoApprove, setAutoApprove] = useState(false);

  useEffect(() => {
    Promise.all([
      supabase.from("ad_pricing").select("*").eq("is_active", true).order("duration_days"),
      supabase.from("ad_network_settings").select("auto_approve").limit(1).single(),
    ]).then(([pricingRes, networkRes]) => {
      if (pricingRes.data) setPricing(pricingRes.data);
      if (networkRes.data) setAutoApprove(networkRes.data.auto_approve);
    });
  }, []);

  const selectedPrice = pricing.find((p) => p.id === selectedDuration);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Banner must be under 2MB");
        return;
      }
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !bannerFile || !selectedPrice) return;

    if (credits < selectedPrice.credit_cost) {
      toast.error(`You need ${selectedPrice.credit_cost} credits. You have ${credits}.`);
      return;
    }

    setLoading(true);
    try {
      const ext = bannerFile.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("ad-banners").upload(path, bannerFile);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("ad-banners").getPublicUrl(path);

      const status = autoApprove ? "active" : "pending";
      const now = new Date();
      const expiresAt = autoApprove ? new Date(now.getTime() + selectedPrice.duration_days * 86400000).toISOString() : null;

      const { error } = await supabase.from("ad_campaigns").insert({
        user_id: user.id,
        title: title.trim(),
        banner_url: urlData.publicUrl,
        target_link: targetLink.trim(),
        duration_days: selectedPrice.duration_days,
        credits_charged: selectedPrice.credit_cost,
        status,
        starts_at: autoApprove ? now.toISOString() : null,
        expires_at: expiresAt,
      });
      if (error) throw error;

      await supabase.from("credit_wallets").update({ balance: credits - selectedPrice.credit_cost }).eq("user_id", user.id);

      // Publish to GGD Ad Network via our own edge-function proxy so we can
      // add the auth headers the GGD gateway needs and surface real errors.
      const { data: networkSettings } = await supabase
        .from("ad_network_settings")
        .select("api_key, is_active")
        .limit(1)
        .single();

      if (networkSettings?.is_active !== false && isSupabaseConfigured()) {
        const apiKey = networkSettings?.api_key || "ggd_e410d4513721427085a676531ee13505";
        try {
          const { data: pub, error: pubErr } = await supabase.functions.invoke("publish-to-ggd", {
            body: {
              api_key: apiKey,
              title: title.trim(),
              description: title.trim(),
              target_url: targetLink.trim(),
              image_url: urlData.publicUrl,
              duration_days: selectedPrice.duration_days,
            },
          });
          if (pubErr || !(pub as any)?.ok) {
            console.warn("GGD publish failed", pubErr, pub);
            toast.warning("Ad saved locally, but publishing to the GGD network failed. An admin can retry from Ad Campaigns.");
          } else {
            toast.success("Published to the GGD Ad Network");
          }
        } catch (err) {
          console.warn("GGD publish threw", err);
          toast.warning("Ad saved locally, but publishing to the GGD network failed.");
        }
      }

      toast.success(autoApprove ? "Ad campaign is live!" : "Ad campaign submitted for review!");
      navigate("/ads");
    } catch (err: any) {
      toast.error(err.message || "Failed to create campaign");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <AppLayout>
        <div className="container py-16 text-center">
          <h1 className="text-2xl font-display font-bold mb-4">Sign in to create ads</h1>
          <Button variant="hero" onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
              <MousePointerClick className="h-5 w-5 text-accent" />
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold">Create Ad Campaign</h1>
              <p className="text-sm text-muted-foreground">GGD Ad Network — Reach thousands of users</p>
            </div>
          </div>

          {/* Top Ad Display */}
          <GGDAdBanner className="mb-5" />

          <form onSubmit={handleSubmit} className="space-y-5">
            <Card>
              <CardHeader><CardTitle className="text-base">Campaign Details</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Ad Title</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Launch Sale — 50% Off" required maxLength={100} />
                </div>
                <div>
                  <Label htmlFor="link">Target Link (URL)</Label>
                  <Input id="link" type="url" value={targetLink} onChange={(e) => setTargetLink(e.target.value)} placeholder="https://yoursite.com" required />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Banner Image</CardTitle></CardHeader>
              <CardContent>
                <label className="flex flex-col items-center justify-center h-40 rounded-lg border-2 border-dashed border-border bg-muted/30 cursor-pointer hover:border-primary/50 transition-colors">
                  {bannerPreview ? (
                    <img src={bannerPreview} alt="Preview" className="h-full w-full object-contain rounded-lg" />
                  ) : (
                    <>
                      <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" />
                      <span className="text-sm text-muted-foreground">Click to upload banner (max 2MB)</span>
                      <span className="text-xs text-muted-foreground/60">Recommended: 728×90 or 300×250</span>
                    </>
                  )}
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Duration & Pricing</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Select value={selectedDuration} onValueChange={setSelectedDuration}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select campaign duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {pricing.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.label} — {p.credit_cost} credits
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedPrice && (
                  <div className="rounded-lg bg-muted p-4 text-sm">
                    <div className="flex justify-between mb-1">
                      <span>Duration</span>
                      <span className="font-semibold">{selectedPrice.label}</span>
                    </div>
                    <div className="flex justify-between mb-1">
                      <span>Cost</span>
                      <span className="font-semibold text-primary">{selectedPrice.credit_cost} credits</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Your Balance</span>
                      <span className={credits >= selectedPrice.credit_cost ? "text-green-600 font-semibold" : "text-destructive font-semibold"}>
                        {credits} credits
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="rounded-lg bg-accent/10 border border-accent/20 p-4 text-sm">
              <p className="font-medium text-accent mb-1">Your ad will be featured on:</p>
              <ul className="text-muted-foreground space-y-1 ml-4 list-disc">
                <li>All HustlePro AI applications</li>
                <li>Partner sites & news blogs</li>
                <li>WordPress sites via GGD Ad embed code</li>
              </ul>
              {autoApprove && (
                <p className="text-green-600 mt-2 text-xs font-medium">Auto-approval is ON — your ad goes live instantly!</p>
              )}
              <p className="text-muted-foreground/70 mt-2 text-xs">All ads display a "GGD AD NETWORK" watermark.</p>
            </div>

            <Button type="submit" variant="hero" className="w-full" size="lg" disabled={loading || !bannerFile || !selectedDuration || !title || !targetLink}>
              {loading ? "Submitting..." : "Submit Campaign"} <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </form>

          {/* Bottom Ad Display */}
          <GGDAdBanner className="mt-6" />
        </motion.div>
      </div>
    </AppLayout>
  );
}
