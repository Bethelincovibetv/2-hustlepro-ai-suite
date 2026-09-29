import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured, saveCustomSupabaseConfig, clearCustomSupabaseConfig } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Database, Key, Link as LinkIcon, RefreshCw, Sparkles, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
const logo = "/favicon.jpg";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [customKey, setCustomKey] = useState("");

  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const configured = isSupabaseConfigured();

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim().startsWith("http")) {
      toast.error("Please enter a valid Supabase Project URL (e.g. https://xyz.supabase.co)");
      return;
    }
    if (customKey.trim().length < 20) {
      toast.error("Please enter a valid Supabase Anon / Public Key");
      return;
    }
    saveCustomSupabaseConfig(customUrl.trim(), customKey.trim());
    toast.success("Supabase connection saved! Reloading...");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) {
          if (error.message?.toLowerCase().includes("failed to fetch") || !configured) {
            setShowConfigDrawer(true);
            toast.error("Unable to connect to Supabase database. Please check your Vercel environment variables or enter your Supabase connection credentials below.");
          } else {
            toast.error(error.message || "Failed to sign in. Please check your credentials.");
          }
        } else {
          toast.success("Welcome back to HustlePro AI!");
          navigate("/");
        }
      } else {
        if (!displayName.trim()) {
          toast.error("Please enter your full name or display name");
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, displayName);
        if (error) {
          if (error.message?.toLowerCase().includes("failed to fetch") || !configured) {
            setShowConfigDrawer(true);
            toast.error("Unable to connect to Supabase database. Please configure your Vercel environment variables or enter credentials below.");
          } else {
            toast.error(error.message || "Failed to create account.");
          }
        } else {
          toast.success("Account created successfully! Welcome to HustlePro AI 🚀");
          navigate("/");
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "An unexpected network error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8 relative">
      <div className="w-full max-w-md space-y-4">
        {/* Missing Config Notice on Vercel / Live Deployment */}
        {!configured && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 shadow-sm text-xs space-y-2.5 animate-in fade-in">
            <div className="flex items-start gap-2.5 text-amber-600 dark:text-amber-400 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold">Supabase Environment Setup Required</p>
                <p className="text-xs font-normal text-muted-foreground mt-0.5 leading-relaxed">
                  Your deployed app on Vercel is missing the Supabase connection keys.
                </p>
              </div>
            </div>

            <div className="bg-background/80 rounded-xl p-3 border border-border space-y-1 font-mono text-[11px] text-foreground">
              <p className="font-sans font-bold text-muted-foreground text-[10px] uppercase">Add these in Vercel Project Settings → Environment Variables:</p>
              <div className="text-primary truncate">VITE_SUPABASE_URL = https://your-project.supabase.co</div>
              <div className="text-primary truncate">VITE_SUPABASE_ANON_KEY = your-anon-key</div>
            </div>

            <button
              onClick={() => setShowConfigDrawer(!showConfigDrawer)}
              className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold hover:underline text-xs pt-1"
            >
              <Database className="h-3.5 w-3.5" />
              <span>{showConfigDrawer ? "Hide Direct Connection Form" : "Or Connect Directly in Browser →"}</span>
            </button>
          </div>
        )}

        {/* Custom Supabase Direct Config Form */}
        {showConfigDrawer && (
          <Card className="border-primary/40 bg-card shadow-lg animate-in slide-in-from-top-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" /> Direct Supabase Connection
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Enter your Supabase URL & Anon Key to connect immediately on this browser:
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveConfig} className="space-y-3">
                <div>
                  <Label className="text-xs">Supabase Project URL</Label>
                  <Input
                    placeholder="https://xyzproject.supabase.co"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="h-9 text-xs font-mono"
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs">Supabase Anon Key / Public Key</Label>
                  <Input
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={customKey}
                    onChange={(e) => setCustomKey(e.target.value)}
                    className="h-9 text-xs font-mono"
                    type="password"
                    required
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button type="submit" size="sm" className="flex-1 font-semibold text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Connect Database
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearCustomSupabaseConfig}
                    className="text-xs text-muted-foreground"
                  >
                    Reset
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Main Authentication Card */}
        <Card className="w-full border-border shadow-xl rounded-2xl overflow-hidden">
          <CardHeader className="text-center pb-4 pt-6">
            <img src={logo} alt="HustlePro AI" className="h-12 w-12 mx-auto rounded-xl shadow-md ring-1 ring-border mb-2" />
            <CardTitle className="font-display text-2xl font-bold text-foreground">
              {isLogin ? "Welcome Back" : "Create Your Account"}
            </CardTitle>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isLogin
                ? "Sign in to access your AI business tools, credit wallet, and marketplace"
                : "Join thousands of founders launching and scaling with AI execution tools"}
            </p>
          </CardHeader>

          <CardContent className="space-y-4 pt-2">
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Full Name / Display Name</Label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    required
                    className="h-10 rounded-xl"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Email Address</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className="h-10 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Password</Label>
                  {isLogin && (
                    <span className="text-[11px] text-muted-foreground">
                      Minimum 6 characters
                    </span>
                  )}
                </div>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  minLength={6}
                  className="h-10 rounded-xl"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-10 rounded-xl font-bold shadow-sm"
                variant="hero"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Connecting...
                  </span>
                ) : isLogin ? (
                  "Sign In"
                ) : (
                  "Get Started with Free Daily Credits"
                )}
              </Button>
            </form>

            <div className="text-center pt-2 border-t border-border">
              <p className="text-xs text-muted-foreground">
                {isLogin ? "New to HustlePro AI?" : "Already have an account?"}{" "}
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-primary font-bold hover:underline ml-1"
                >
                  {isLogin ? "Create an account" : "Sign in here"}
                </button>
              </p>
            </div>

            {/* Quick Link to Browse Public Marketplace & Guides */}
            <div className="text-center pt-1">
              <Link
                to="/"
                className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              >
                <span>Return to Landing Page</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
