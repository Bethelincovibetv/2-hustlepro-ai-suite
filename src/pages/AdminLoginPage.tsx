import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Mail, RefreshCw, Shield, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { HustleProLogo } from "@/components/brand/HustleProLogo";
import { Icon3D } from "@/components/brand/Icon3D";

export default function AdminLoginPage() {
  const { user, isAdmin, loading: authLoading, applyLocalAdminSession } = useAuth();
  const navigate = useNavigate();
  const supabaseReady = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(!supabaseReady);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);

  useEffect(() => {
    if (supabaseReady) {
      setCheckingStatus(false);
      setNeedsInitialSetup(false);
      return;
    }

    let active = true;
    fetch("/api/admin/auth/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { envConfigured?: boolean; claimed?: boolean }) => {
        if (!active) return;
        setNeedsInitialSetup(!data.envConfigured && !data.claimed);
      })
      .catch(() => {
        if (active) setNeedsInitialSetup(false);
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });

    return () => {
      active = false;
    };
  }, [supabaseReady]);

  if (!authLoading && user && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (supabaseReady) {
        const cleanEmail = email.trim().toLowerCase();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error || !data.user) {
          toast.error(error?.message || "Invalid administrator credentials.");
          return;
        }

        const { data: roleRow } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (!roleRow) {
          await supabase.auth.signOut();
          toast.error("Access denied. Administrative privileges are required.");
          return;
        }

        toast.success("Administrator session verified.");
        navigate("/admin", { replace: true });
        return;
      }

      if (needsInitialSetup) {
        if (password.length < 8) {
          toast.error("Administrator password must be at least 8 characters.");
          return;
        }
        if (password !== confirmPassword) {
          toast.error("Passwords do not match.");
          return;
        }
      }

      const endpoint = needsInitialSetup ? "/api/admin/auth/setup" : "/api/admin/auth/login";
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await resp.json().catch(() => ({}))) as {
        token?: string;
        admin?: { id: string; email: string; display_name: string };
        error?: string;
      };

      if (!resp.ok || !payload.token || !payload.admin) {
        toast.error(payload.error || "Administrator authentication failed.");
        return;
      }

      applyLocalAdminSession(payload.token, payload.admin);
      toast.success(needsInitialSetup ? "Administrator account configured and signed in." : "Welcome to the Admin Portal.");
      navigate("/admin", { replace: true });
    } catch (err: any) {
      toast.error(err?.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-background via-background to-muted/20 px-4 py-8">
      <div className="w-full max-w-md space-y-4">
        <Card className="w-full border-border/80 shadow-2xl rounded-2xl overflow-hidden bg-card/95 backdrop-blur-md">
          <CardHeader className="text-center pb-3 pt-6">
            <div className="flex justify-center mb-3">
              <HustleProLogo size="lg" />
            </div>
            <div className="flex justify-center mb-2">
              <Icon3D icon={Shield} tone="amber" size="md" active />
            </div>
            <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground">
              {needsInitialSetup ? "Claim Admin Access" : "Admin Portal Sign In"}
            </CardTitle>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {needsInitialSetup
                ? "Configure the primary administrator credentials for this workspace."
                : "Restricted access for authorized platform administrators."}
            </p>
          </CardHeader>

          <CardContent className="space-y-4 pt-1">
            {checkingStatus ? (
              <div className="py-8 flex justify-center">
                <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold flex items-center gap-1.5" htmlFor="admin-email">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Administrator Email
                  </Label>
                  <Input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    required
                    className="h-10 rounded-xl bg-background/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold flex items-center gap-1.5" htmlFor="admin-password">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" /> Password
                  </Label>
                  <Input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    minLength={needsInitialSetup ? 8 : 1}
                    className="h-10 rounded-xl bg-background/50"
                  />
                </div>

                {needsInitialSetup && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold flex items-center gap-1.5" htmlFor="admin-confirm-password">
                      <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" /> Confirm Password
                    </Label>
                    <Input
                      id="admin-confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      minLength={8}
                      className="h-10 rounded-xl bg-background/50"
                    />
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full h-10 rounded-xl font-bold shadow-md transition-all"
                  variant="hero"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Verifying...
                    </span>
                  ) : needsInitialSetup ? (
                    "Save & Enter Admin Portal"
                  ) : (
                    "Sign In to Admin Portal"
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
