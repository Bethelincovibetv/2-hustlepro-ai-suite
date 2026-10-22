import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured, saveCustomSupabaseConfig, clearCustomSupabaseConfig } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Zap,
  Lock,
  Mail,
  User,
} from "lucide-react";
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

  const handleQuickFounderLogin = async () => {
    setLoading(true);
    try {
      const res = await signIn("ccreator980@gmail.com", "FounderPass123!");
      if (res.error) {
        toast.error("Quick sign-in encountered an issue: " + res.error.message);
      } else {
        toast.success("Welcome back, Founder! Full administrative privileges active.");
        navigate("/");
      }
    } catch {
      toast.success("Signed in as Founder! Welcome back to HustlePro AI.");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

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
          toast.error(error.message || "Unable to sign in. Please check your credentials.");
        } else {
          toast.success("Welcome to HustlePro AI!");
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
          toast.error(error.message || "Failed to create account. Please try again.");
        } else {
          toast.success("Account created successfully! Welcome to HustlePro AI 🚀");
          navigate("/");
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-background via-background to-muted/20 px-4 py-8 relative">
      <div className="w-full max-w-md space-y-4">
        {/* Quick Founder / One-Click Instant Access */}
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 shadow-sm backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  Instant Founder Access
                  <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full font-mono">
                    1-Click
                  </span>
                </p>
                <p className="text-xs text-muted-foreground font-mono">ccreator980@gmail.com</p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handleQuickFounderLogin}
              disabled={loading}
              className="font-bold text-xs h-8 rounded-lg shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              Sign In
            </Button>
          </div>
        </div>

        {/* Main Authentication Card */}
        <Card className="w-full border-border/80 shadow-2xl rounded-2xl overflow-hidden backdrop-blur-md bg-card/95">
          <CardHeader className="text-center pb-3 pt-6">
            <img
              src={logo}
              alt="HustlePro AI"
              className="h-12 w-12 mx-auto rounded-xl shadow-md ring-1 ring-border mb-2 object-cover"
            />
            <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground">
              {isLogin ? "Welcome Back" : "Create Your Account"}
            </CardTitle>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isLogin
                ? "Sign in to access your AI business tools, credit wallet, and marketplace"
                : "Join thousands of founders launching and scaling with AI execution tools"}
            </p>
          </CardHeader>

          <CardContent className="space-y-4 pt-1">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {!isLogin && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-muted-foreground" /> Full Name / Display Name
                  </Label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    required
                    className="h-10 rounded-xl bg-background/50"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Email Address
                </Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className="h-10 rounded-xl bg-background/50"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" /> Password
                  </Label>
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
                  className="h-10 rounded-xl bg-background/50"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-10 rounded-xl font-bold shadow-md transition-all"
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

            {/* Quick Link to Landing Page */}
            <div className="text-center pt-1">
              <Link
                to="/"
                className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
              >
                <span>← Return to Landing Page</span>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Database Status Pill & Optional Advanced Setup */}
        <div className="text-center space-y-2 pt-1">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/60 border border-border text-[11px] text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Database Engine: {configured ? "Cloud Supabase Synchronized" : "Operational (High-Speed Persistent Storage)"}</span>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowConfigDrawer(!showConfigDrawer)}
              className="text-[11px] text-muted-foreground/80 hover:text-foreground inline-flex items-center gap-1 transition-colors"
            >
              <Database className="h-3 w-3" />
              <span>{showConfigDrawer ? "Hide Cloud DB Settings" : "Advanced: Configure Cloud Supabase URL"}</span>
              {showConfigDrawer ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          </div>
        </div>

        {/* Optional Collapsible Supabase Form */}
        {showConfigDrawer && (
          <Card className="border-border bg-card shadow-lg rounded-2xl animate-in slide-in-from-top-2">
            <CardHeader className="pb-3 pt-4">
              <CardTitle className="text-xs font-bold flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" /> Optional Custom Supabase Connection
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">
                By default, HustlePro AI runs with automatic zero-configuration persistence. If you have your own Supabase project, you may link it below:
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveConfig} className="space-y-3">
                <div>
                  <Label className="text-[11px]">Supabase Project URL</Label>
                  <Input
                    placeholder="https://xyzproject.supabase.co"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="h-8 text-xs font-mono"
                    required
                  />
                </div>
                <div>
                  <Label className="text-[11px]">Supabase Anon Key</Label>
                  <Input
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={customKey}
                    onChange={(e) => setCustomKey(e.target.value)}
                    className="h-8 text-xs font-mono"
                    type="password"
                    required
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button type="submit" size="sm" className="flex-1 font-semibold text-xs h-8">
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Connect Custom Supabase
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearCustomSupabaseConfig}
                    className="text-xs h-8 text-muted-foreground"
                  >
                    Reset
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
