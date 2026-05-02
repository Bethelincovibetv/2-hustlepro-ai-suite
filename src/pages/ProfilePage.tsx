import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { User, Zap, History, LogIn, ShoppingBag, Link as LinkIcon, ArrowRight, CreditCard, Save, Camera, Megaphone, Trophy } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface SavedItem {
  id: string;
  title: string | null;
  tool_type: string;
  created_at: string;
  content: string;
}

export default function ProfilePage() {
  const { user, profile, credits } = useAuth();
  const [paystackKey, setPaystackKey] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [recentActivity, setRecentActivity] = useState<SavedItem[]>([]);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [optInEarners, setOptInEarners] = useState(false);

  useEffect(() => {
    if (user) {
      supabase.from("profiles").select("paystack_public_key, avatar_url, opt_in_top_earners").eq("user_id", user.id).single().then(({ data }) => {
        if (data?.paystack_public_key) setPaystackKey(data.paystack_public_key);
        if (data?.avatar_url) setAvatarUrl(data.avatar_url);
        if ((data as any)?.opt_in_top_earners) setOptInEarners(true);
      });
      // Load recent saved content
      supabase.from("saved_content").select("id, title, tool_type, created_at, content")
        .eq("user_id", user.id).order("created_at", { ascending: false }).limit(10)
        .then(({ data }) => { if (data) setRecentActivity(data); });
    }
  }, [user]);

  const savePaystackKey = async () => {
    if (!user) return;
    setSavingKey(true);
    const { error } = await supabase.from("profiles").update({ paystack_public_key: paystackKey } as any).eq("user_id", user.id);
    setSavingKey(false);
    if (error) { toast.error("Failed to save"); return; }
    toast.success("Paystack key saved!");
  };

  const toggleOptIn = async (val: boolean) => {
    if (!user) return;
    setOptInEarners(val);
    await supabase.from("profiles").update({ opt_in_top_earners: val } as any).eq("user_id", user.id);
    toast.success(val ? "You're on the Top Earners leaderboard" : "Removed from Top Earners");
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Max 2MB");
    setUploadingAvatar(true);
    const ext = file.name.split(".").pop();
    const path = `avatars/${user.id}.${ext}`;
    const { error: uploadErr } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
    if (uploadErr) { setUploadingAvatar(false); return toast.error("Upload failed"); }
    const { data: urlData } = supabase.storage.from("app-uploads").getPublicUrl(path);
    const publicUrl = urlData.publicUrl;
    await supabase.from("profiles").update({ avatar_url: publicUrl } as any).eq("user_id", user.id);
    setAvatarUrl(publicUrl);
    setUploadingAvatar(false);
    toast.success("Profile picture updated!");
  };

  const copyContent = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <h1 className="text-2xl font-display font-bold mb-6">My Profile</h1>
        <div className="grid gap-4">
          <Card>
            <CardContent className="flex items-center gap-4 py-6">
              <div className="relative">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="h-14 w-14 rounded-full object-cover border-2 border-border" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-7 w-7 text-primary" />
                  </div>
                )}
                {user && (
                  <label className="absolute -bottom-1 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                    <Camera className="h-3 w-3" />
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={uploadingAvatar} />
                  </label>
                )}
              </div>
              <div>
                {user ? (
                  <>
                    <p className="font-semibold">{profile?.display_name || "User"}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">Guest User</p>
                    <p className="text-sm text-muted-foreground">Sign in to save your content</p>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {!user && (
            <Link to="/auth">
              <Button variant="hero" className="w-full">
                <LogIn className="h-4 w-4 mr-2" /> Sign In / Sign Up
              </Button>
            </Link>
          )}

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Zap className="h-5 w-5 text-accent" /> Credit Wallet</CardTitle></CardHeader>
            <CardContent>
              <p className="text-3xl font-display font-bold mb-1">{user ? credits : 0}</p>
              <p className="text-sm text-muted-foreground mb-4">Credits remaining today</p>
              <Link to="/vendors">
                <Button variant="accent">Get More Credits</Button>
              </Link>
            </CardContent>
          </Card>

          {user && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><CreditCard className="h-5 w-5 text-green-500" /> Payment Settings</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">Your Paystack public key is used for receiving payments on your digital product sales pages.</p>
                <div>
                  <Label>Paystack Public Key</Label>
                  <Input value={paystackKey} onChange={e => setPaystackKey(e.target.value)} placeholder="pk_live_xxxxxxxxxxxxxxxx" className="mt-1" />
                  <p className="text-xs text-muted-foreground mt-1">Find this in your Paystack Dashboard → Settings → API Keys</p>
                </div>
                <Button onClick={savePaystackKey} disabled={savingKey} variant="outline" size="sm">
                  <Save className="h-4 w-4 mr-1" /> {savingKey ? "Saving..." : "Save Key"}
                </Button>
              </CardContent>
            </Card>
          )}

          {user && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Trophy className="h-5 w-5 text-accent" /> Leaderboard Settings</CardTitle></CardHeader>
              <CardContent className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Show on Top Earners</p>
                  <p className="text-xs text-muted-foreground">Opt in to display your weekly revenue on the public leaderboard.</p>
                </div>
                <Switch checked={optInEarners} onCheckedChange={toggleOptIn} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><ShoppingBag className="h-5 w-5 text-pink-500" /> My Sales Pages</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">Manage your published sales pages</p>
              <Link to="/profile/sales-pages">
                <Button variant="outline" className="w-full">View Sales Pages <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Megaphone className="h-5 w-5 text-primary" /> My Ads</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">View and manage your ad campaigns</p>
              <Link to="/ads">
                <Button variant="outline" className="w-full">View My Ads <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><LinkIcon className="h-5 w-5 text-primary" /> My Link Tree</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">Create and manage your link-in-bio page</p>
              <Link to="/tools/linktree">
                <Button variant="outline" className="w-full">Manage Link Tree <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Activity (saved content) */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><History className="h-5 w-5" /> Recent Activity</CardTitle></CardHeader>
            <CardContent>
              {recentActivity.length === 0 ? (
                <p className="text-sm text-muted-foreground">No saved content yet. Generate and save content from any tool!</p>
              ) : (
                <div className="space-y-3">
                  {recentActivity.map(item => (
                    <div key={item.id} className="flex items-start justify-between gap-2 rounded-lg border border-border p-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.title || item.tool_type}</p>
                        <p className="text-xs text-muted-foreground">{item.tool_type} · {new Date(item.created_at).toLocaleDateString()}</p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.content.slice(0, 100)}...</p>
                      </div>
                      <Button size="sm" variant="ghost" className="shrink-0 h-7 text-xs" onClick={() => copyContent(item.content)}>
                        Copy
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
