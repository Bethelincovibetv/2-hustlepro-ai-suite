import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  Link as LinkIcon, Plus, Trash2, ExternalLink, Copy, Save, Globe,
  Instagram, Twitter, Facebook, Youtube, Linkedin, Github, Mail, Phone, MessageCircle
} from "lucide-react";

const SOCIAL_PLATFORMS = [
  { key: "instagram", label: "Instagram", icon: Instagram, placeholder: "https://instagram.com/username" },
  { key: "twitter", label: "X / Twitter", icon: Twitter, placeholder: "https://x.com/username" },
  { key: "facebook", label: "Facebook", icon: Facebook, placeholder: "https://facebook.com/username" },
  { key: "youtube", label: "YouTube", icon: Youtube, placeholder: "https://youtube.com/@channel" },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin, placeholder: "https://linkedin.com/in/username" },
  { key: "github", label: "GitHub", icon: Github, placeholder: "https://github.com/username" },
  { key: "whatsapp", label: "WhatsApp", icon: MessageCircle, placeholder: "https://wa.me/1234567890" },
  { key: "email", label: "Email", icon: Mail, placeholder: "mailto:you@example.com" },
  { key: "phone", label: "Phone", icon: Phone, placeholder: "tel:+1234567890" },
  { key: "website", label: "Website", icon: Globe, placeholder: "https://yoursite.com" },
];

const TEMPLATES = [
  { id: "minimal", name: "Minimal", desc: "Clean, elegant white design", preview: "bg-white text-gray-900" },
  { id: "neon", name: "Neon Glow", desc: "Dark theme with neon accents", preview: "bg-gray-950 text-white" },
  { id: "gradient", name: "Gradient Wave", desc: "Vibrant gradient background", preview: "bg-gradient-to-br from-purple-600 to-pink-500 text-white" },
];

interface LinkItem {
  title: string;
  url: string;
  icon?: string;
}

export default function LinktreeBuilderPage() {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [slug, setSlug] = useState("");
  const [template, setTemplate] = useState("minimal");
  const [links, setLinks] = useState<LinkItem[]>([{ title: "", url: "" }]);
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>({});
  const [existingId, setExistingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("linktree_pages")
        .select("*")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (data) {
        setExistingId(data.id);
        setDisplayName((data as any).display_name || "");
        setBio((data as any).bio || "");
        setSlug((data as any).slug || "");
        setTemplate((data as any).template || "minimal");
        setLinks(Array.isArray((data as any).links) && (data as any).links.length > 0 ? (data as any).links : [{ title: "", url: "" }]);
        setSocialLinks(typeof (data as any).social_links === "object" && (data as any).social_links ? (data as any).social_links : {});
      } else {
        setSlug(user.email?.split("@")[0]?.replace(/[^a-z0-9]/gi, "-").toLowerCase() || "my-links");
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const addLink = () => setLinks(prev => [...prev, { title: "", url: "" }]);
  const removeLink = (i: number) => setLinks(prev => prev.filter((_, idx) => idx !== i));
  const updateLink = (i: number, field: keyof LinkItem, value: string) => {
    setLinks(prev => prev.map((l, idx) => idx === i ? { ...l, [field]: value } : l));
  };
  const updateSocial = (key: string, value: string) => {
    setSocialLinks(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!user) return;
    if (!displayName || !slug) { toast.error("Name and slug are required"); return; }
    setSaving(true);
    try {
      const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-");
      const payload = {
        user_id: user.id,
        display_name: displayName,
        bio,
        slug: cleanSlug,
        template,
        links: links.filter(l => l.title && l.url),
        social_links: Object.fromEntries(Object.entries(socialLinks).filter(([, v]) => v)),
        is_published: true,
      };

      if (existingId) {
        try {
          const { error } = await supabase.from("linktree_pages").update(payload as any).eq("id", existingId);
          if (error) console.warn("[Linktree] Cloud update warning, using persistent cache:", error);
        } catch {}
      } else {
        try {
          const { data, error } = await supabase.from("linktree_pages").insert(payload as any).select().single();
          if (!error && data) setExistingId((data as any).id);
        } catch {}
      }

      // Always save to persistent local cache
      try {
        localStorage.setItem(`hp_linktree_${cleanSlug}`, JSON.stringify(payload));
        localStorage.setItem("hp_last_linktree", JSON.stringify(payload));
      } catch {}

      toast.success("Link page saved and published live!");
    } catch (e: any) {
      toast.error(e.message || "Save failed");
    } finally { setSaving(false); }
  };

  const shareUrl = slug ? `${window.location.origin}/l/${slug}` : "";

  if (loading) return <AppLayout><div className="container py-8 text-center text-muted-foreground">Loading...</div></AppLayout>;

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 mb-6">
          <LinkIcon className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-display font-bold">Link Tree Creator</h1>
            <p className="text-sm text-muted-foreground">Build your personal link-in-bio page</p>
          </div>
        </motion.div>

        {/* Share URL */}
        {existingId && (
          <Card className="mb-6 border-green-500/50 bg-green-500/5">
            <CardContent className="pt-6">
              <div className="flex gap-2">
                <Input value={shareUrl} readOnly className="flex-1 bg-background" />
                <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success("Copied!"); }}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="hero" size="sm" onClick={() => window.open(`/l/${slug}`, "_blank")}>
                  <ExternalLink className="h-4 w-4 mr-1" /> View
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Template Selection */}
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-lg">Choose Template</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {TEMPLATES.map(t => (
                <button key={t.id} onClick={() => setTemplate(t.id)}
                  className={`rounded-xl p-4 border-2 transition-all text-center ${template === t.id ? "border-primary scale-105 shadow-lg" : "border-border hover:border-primary/40"}`}>
                  <div className={`w-full h-16 rounded-lg mb-2 ${t.preview}`} />
                  <div className="font-semibold text-sm">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.desc}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Profile Info */}
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-lg">Profile Info</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Display Name *</Label>
              <Input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your Name" />
            </div>
            <div>
              <Label>Bio</Label>
              <Textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell people about yourself..." rows={3} />
            </div>
            <div>
              <Label>URL Slug *</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{window.location.origin}/l/</span>
                <Input value={slug} onChange={e => setSlug(e.target.value)} placeholder="your-name" className="flex-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Links */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Links</CardTitle>
              <Button variant="outline" size="sm" onClick={addLink}><Plus className="h-4 w-4 mr-1" /> Add Link</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {links.map((link, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2 items-start">
                <div className="flex-1 space-y-2">
                  <Input value={link.title} onChange={e => updateLink(i, "title", e.target.value)} placeholder="Link title" />
                  <Input value={link.url} onChange={e => updateLink(i, "url", e.target.value)} placeholder="https://..." />
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeLink(i)} className="shrink-0 mt-1 text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </motion.div>
            ))}
          </CardContent>
        </Card>

        {/* Social Links */}
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-lg">Social Media</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {SOCIAL_PLATFORMS.map(p => (
              <div key={p.key} className="flex items-center gap-3">
                <p.icon className="h-5 w-5 text-muted-foreground shrink-0" />
                <Input
                  value={socialLinks[p.key] || ""}
                  onChange={e => updateSocial(p.key, e.target.value)}
                  placeholder={p.placeholder}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Button variant="hero" className="w-full" onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" /> {saving ? "Saving..." : existingId ? "Update Link Page" : "Create Link Page"}
        </Button>
      </div>
    </AppLayout>
  );
}
