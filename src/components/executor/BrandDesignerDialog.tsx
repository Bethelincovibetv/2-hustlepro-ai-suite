import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Palette, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type BrandProfile = {
  id?: string;
  user_id?: string;
  business_name: string | null;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  font_style: string | null;
  personality: string | null;
  writing_style: string | null;
  target_audience: string | null;
  preferred_layouts: string | null;
  offer_summary: string | null;
  notes: string | null;
};

const EMPTY: BrandProfile = {
  business_name: "", logo_url: "", primary_color: "#DC2626", secondary_color: "#F59E0B",
  font_style: "", personality: "", writing_style: "", target_audience: "",
  preferred_layouts: "", offer_summary: "", notes: "",
};

export default function BrandDesignerDialog({
  open, onOpenChange, brand, onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  brand: BrandProfile | null;
  onSaved: (b: BrandProfile) => void;
}) {
  const { user } = useAuth();
  const [form, setForm] = useState<BrandProfile>(brand || EMPTY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { if (open) setForm(brand || EMPTY); }, [open, brand]);

  const set = (k: keyof BrandProfile, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const uploadLogo = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const path = `${user.id}/brand-${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
      const { error } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
      set("logo_url", data.publicUrl);
      toast.success("Logo uploaded");
    } catch (e: any) {
      toast.error(e.message || "Upload failed");
    } finally { setUploading(false); }
  };

  const save = async () => {
    if (!user) return;
    if (!form.business_name?.trim()) return toast.error("Add your business name");
    setSaving(true);
    const payload = { ...form, user_id: user.id };
    delete (payload as any).id;
    const { data, error } = await (supabase as any)
      .from("brand_profiles")
      .upsert(payload, { onConflict: "user_id" })
      .select()
      .single();
    setSaving(false);
    if (error) return toast.error(error.message);
    onSaved(data as BrandProfile);
    onOpenChange(false);
    toast.success("Brand saved — the Executor will design in your style from now on");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" /> AI Brand Designer
          </DialogTitle>
          <DialogDescription>
            Teach the Executor your brand once. Every message, flyer and post it prepares will follow it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label className="text-xs">Business name *</Label>
            <Input value={form.business_name || ""} onChange={(e) => set("business_name", e.target.value)} placeholder="e.g. Luxe Hair Studio" />
          </div>

          <div>
            <Label className="text-xs">Logo</Label>
            <div className="flex items-center gap-3 mt-1">
              {form.logo_url ? (
                <img src={form.logo_url} alt="Brand logo" className="h-12 w-12 rounded-lg object-cover border border-border" />
              ) : (
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center text-muted-foreground text-xs">Logo</div>
              )}
              <label className="inline-flex">
                <input type="file" accept="image/*" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }} />
                <Button type="button" size="sm" variant="outline" asChild disabled={uploading}>
                  <span>{uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}<span className="ml-1">Upload</span></span>
                </Button>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Primary colour</Label>
              <div className="flex gap-2">
                <Input type="color" className="w-12 p-1 h-9" value={form.primary_color || "#DC2626"} onChange={(e) => set("primary_color", e.target.value)} />
                <Input value={form.primary_color || ""} onChange={(e) => set("primary_color", e.target.value)} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Accent colour</Label>
              <div className="flex gap-2">
                <Input type="color" className="w-12 p-1 h-9" value={form.secondary_color || "#F59E0B"} onChange={(e) => set("secondary_color", e.target.value)} />
                <Input value={form.secondary_color || ""} onChange={(e) => set("secondary_color", e.target.value)} />
              </div>
            </div>
          </div>

          <div>
            <Label className="text-xs">Fonts / typography feel</Label>
            <Input value={form.font_style || ""} onChange={(e) => set("font_style", e.target.value)} placeholder="e.g. Bold sans-serif headlines, clean body text" />
          </div>
          <div>
            <Label className="text-xs">Brand personality</Label>
            <Input value={form.personality || ""} onChange={(e) => set("personality", e.target.value)} placeholder="e.g. Confident, premium, warm" />
          </div>
          <div>
            <Label className="text-xs">Writing style</Label>
            <Input value={form.writing_style || ""} onChange={(e) => set("writing_style", e.target.value)} placeholder="e.g. Short punchy lines, light Nigerian English, no fluff" />
          </div>
          <div>
            <Label className="text-xs">Target audience</Label>
            <Input value={form.target_audience || ""} onChange={(e) => set("target_audience", e.target.value)} placeholder="e.g. Real estate agents in Lagos" />
          </div>
          <div>
            <Label className="text-xs">What you sell (offer summary)</Label>
            <Textarea rows={2} value={form.offer_summary || ""} onChange={(e) => set("offer_summary", e.target.value)} placeholder="e.g. AI property tour videos, ₦50k per listing" />
          </div>
          <div>
            <Label className="text-xs">Preferred layouts</Label>
            <Input value={form.preferred_layouts || ""} onChange={(e) => set("preferred_layouts", e.target.value)} placeholder="e.g. Big photo on top, headline bottom-left" />
          </div>
          <div>
            <Label className="text-xs">Anything else the AI should never forget</Label>
            <Textarea rows={2} value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} placeholder="Slogan, WhatsApp number, guarantees…" />
          </div>
        </div>

        <DialogFooter>
          <Button onClick={save} disabled={saving} variant="hero" className="w-full">
            {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving…</> : "Save brand identity"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}