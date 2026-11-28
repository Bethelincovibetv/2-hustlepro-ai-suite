import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { resolveAuthMode } from "@/lib/authGuards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  RefreshCw,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { HustleProLogo } from "@/components/brand/HustleProLogo";

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialMode = resolveAuthMode(location.pathname, location.search);

  const [isLogin, setIsLogin] = useState(initialMode === "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();

  useEffect(() => {
    const nextMode = resolveAuthMode(location.pathname, location.search);
    setIsLogin(nextMode === "login");
  }, [location.pathname, location.search]);

  const handleToggleMode = () => {
    const nextIsLogin = !isLogin;
    setIsLogin(nextIsLogin);
    navigate(nextIsLogin ? "/auth" : "/auth?mode=signup", { replace: true });
  };

  const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
  const postAuthDestination =
    fromState?.pathname && fromState.pathname !== "/auth" && fromState.pathname !== "/signup"
      ? `${fromState.pathname}${fromState.search || ""}`
      : "/dashboard";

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
          navigate(postAuthDestination, { replace: true });
        }
      } else {
        if (!displayName.trim()) {
          toast.error("Please enter your full name or display name");
          setLoading(false);
          return;
        }
        const { error, confirmationRequired } = await signUp(email, password, displayName);
        if (error) {
          toast.error(error.message || "Failed to create account. Please try again.");
        } else if (confirmationRequired) {
          toast.success("Your account was created. Check your email to confirm before signing in.");
        } else {
          toast.success("Account created successfully! Welcome to HustlePro AI");
          navigate("/dashboard", { replace: true });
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
        {/* Standard User Authentication Card */}
        <Card className="w-full border-border/80 shadow-2xl rounded-2xl overflow-hidden backdrop-blur-md bg-card/95">
          <CardHeader className="text-center pb-3 pt-6">
            <div className="flex justify-center mb-3">
              <HustleProLogo size="lg" />
            </div>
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
                  <Label className="text-xs font-semibold flex items-center gap-1.5" htmlFor="auth-display-name">
                    <User className="h-3.5 w-3.5 text-muted-foreground" /> Full Name / Display Name
                  </Label>
                  <Input
                    id="auth-display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    required
                    className="h-10 rounded-xl bg-background/50"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5" htmlFor="auth-email">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Email Address
                </Label>
                <Input
                  id="auth-email"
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
                  <Label className="text-xs font-semibold flex items-center gap-1.5" htmlFor="auth-password">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" /> Password
                  </Label>
                  {isLogin && (
                    <span className="text-[11px] text-muted-foreground">
                      Minimum 6 characters
                    </span>
                  )}
                </div>
                <Input
                  id="auth-password"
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
                  "Create Account"
                )}
              </Button>
            </form>

            <div className="text-center pt-2 border-t border-border">
              <p className="text-xs text-muted-foreground">
                {isLogin ? "New to HustlePro AI?" : "Already have an account?"}{" "}
                <button
                  type="button"
                  onClick={handleToggleMode}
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


      </div>
    </div>
  );
}
