import { notifyOutOfCredits } from "@/lib/credits";
import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Download, Loader2, Palette, Sparkles, Camera, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import ProductPromoFlyerCard from "@/components/flyer/ProductPromoFlyerCard";

const goals = ["Get Clients", "Sell a Product", "Promote My Business", "Test a Business Idea", "Build Audience"];
const styles = ["Modern Minimal", "Bold & Vibrant", "Luxury Premium", "Playful & Fun", "Corporate Clean", "Retro / Vintage"];
const platforms = ["Instagram", "Facebook", "TikTok", "LinkedIn", "Twitter / X", "WhatsApp Status"];

export default function GraphicDesignPage() {
  const [activeTab, setActiveTab] = useState<"flyer" | "ai_post">("flyer");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ imageUrl: string | null; caption: string; hashtags: string[] } | null>(null);
  const [form, setForm] = useState({
    brand: "",
    goal: goals[0],
    platform: platforms[0],
    style: styles[0],
    topic: "",
  });
  const { deductCredit } = useAuth();

  const handleGenerate = async () => {
    if (!form.brand || !form.topic) { toast.error("Add brand and topic"); return; }
    const ok = await deductCredit("graphic-design");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    try {
      const response = await fetch("/api/ai/graphic-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) {
        throw new Error(data?.error || `Generation failed (${response.status})`);
      }
      setResult(data);
      toast.success("Design ready!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const copyText = () => {
    if (!result) return;
    const text = `${result.caption}\n\n${result.hashtags.join(" ")}`;
    navigator.clipboard.writeText(text);
    toast.success("Caption copied!");
  };

  return (
    <AppLayout>
      <div className="container py-6 max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-md">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Graphic Design & Marketing Flyer Studio</h1>
            <p className="text-sm text-muted-foreground">
              Design high-converting promotional flyers powered by the Pexels API + AI social posts with ranking hashtags
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
          <TabsList className="grid grid-cols-2 max-w-md bg-muted/60">
            <TabsTrigger value="flyer" className="flex items-center gap-2 text-xs">
              <Camera className="h-3.5 w-3.5" />
              Pexels Product Flyer Studio
            </TabsTrigger>
            <TabsTrigger value="ai_post" className="flex items-center gap-2 text-xs">
              <ImageIcon className="h-3.5 w-3.5" />
              AI Social Post & Caption
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Pexels Promotional Flyer Studio */}
          <TabsContent value="flyer" className="space-y-4 pt-4">
            <ProductPromoFlyerCard
              productTitle="High-Converting Digital Launch System"
              productPrice={47}
              currency="$"
            />
          </TabsContent>

          {/* TAB 2: AI Social Post Generator */}
          <TabsContent value="ai_post" className="space-y-4 pt-4">
            <Card className="mb-6">
              <CardContent className="pt-6 space-y-4">
                <div>
                  <Label>Brand description *</Label>
                  <Textarea
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="e.g. Luxe Hair — premium wigs for working women, colors red & gold"
                    rows={3}
                  />
                </div>
                <div>
                  <Label>What's this post about? *</Label>
                  <Input
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                    placeholder="e.g. Black Friday 50% off launch"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <Label>Goal</Label>
                    <Select value={form.goal} onValueChange={(v) => setForm({ ...form, goal: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{goals.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Platform</Label>
                    <Select value={form.platform} onValueChange={(v) => setForm({ ...form, platform: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{platforms.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Style</Label>
                    <Select value={form.style} onValueChange={(v) => setForm({ ...form, style: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{styles.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <Button onClick={handleGenerate} disabled={loading} className="w-full" variant="hero">
                  {loading ? <><Loader2 className="animate-spin" /> Designing...</> : <><Sparkles className="h-4 w-4" /> Generate Design (1 Credit)</>}
                </Button>
              </CardContent>
            </Card>

            {result && (
              <div className="space-y-4">
                {result.imageUrl && (
                  <Card className="overflow-hidden">
                    <img src={result.imageUrl} alt="Generated design" className="w-full h-auto" />
                    <CardContent className="p-3 flex gap-2">
                      <a href={result.imageUrl} download="design.png" className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          <Download className="h-3 w-3 mr-1" /> Download
                        </Button>
                      </a>
                    </CardContent>
                  </Card>
                )}
                {(result.caption || result.hashtags?.length > 0) && (
                  <Card>
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">Caption</Label>
                        <p className="whitespace-pre-wrap text-sm mt-1">{result.caption}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Ranking hashtags</Label>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {result.hashtags.map((h, i) => (
                            <span key={i} className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-xs">{h}</span>
                          ))}
                        </div>
                      </div>
                      <Button size="sm" variant="outline" onClick={copyText}>
                        <Copy className="h-3 w-3 mr-1" /> Copy caption + hashtags
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}