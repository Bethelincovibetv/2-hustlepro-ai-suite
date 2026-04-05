import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { User, Zap, History, LogIn, ShoppingBag, Link as LinkIcon, ArrowRight, CreditCard, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function ProfilePage() {
  const { user, profile, credits } = useAuth();
  const [paystackKey, setPaystackKey] = useState("");
  const [savingKey, setSavingKey] = useState(false);

  useEffect(() => {
    if (user) {
      supabase.from("profiles").select("paystack_public_key").eq("user_id", user.id).single().then(({ data }) => {
        if (data?.paystack_public_key) setPaystackKey(data.paystack_public_key);
      });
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

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <h1 className="text-2xl font-display font-bold mb-6">My Profile</h1>
        <div className="grid gap-4">
          <Card>
            <CardContent className="flex items-center gap-4 py-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <User className="h-7 w-7 text-primary" />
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

          {/* Paystack Settings */}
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
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><LinkIcon className="h-5 w-5 text-primary" /> My Link Tree</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">Create and manage your link-in-bio page</p>
              <Link to="/tools/linktree">
                <Button variant="outline" className="w-full">Manage Link Tree <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><History className="h-5 w-5" /> Recent Activity</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">No activity yet. Start generating content!</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
