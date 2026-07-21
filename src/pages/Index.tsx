import { useAuth } from "@/contexts/AuthContext";
import PublicLanding from "@/components/landing/PublicLanding";
import DashboardPage from "@/pages/DashboardPage";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";

export default function Index() {
  const { user, loading } = useAuth();
  const [checking, setChecking] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    if (!user) { setChecking(false); return; }
    (async () => {
      const [{ data: prof }, { data: toggle }] = await Promise.all([
        supabase.from("profiles").select("onboarding_completed").eq("user_id", user.id).single(),
        supabase.from("feature_toggles").select("is_enabled").eq("feature_key", "ai_onboarding").maybeSingle(),
      ]);
      const enabled = !!toggle?.is_enabled;
      setNeedsOnboarding(enabled && !prof?.onboarding_completed);
      setChecking(false);
    })();
  }, [user]);

  if (loading || (user && checking)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (user && needsOnboarding) return <Navigate to="/onboarding" replace />;

  return user ? <DashboardPage /> : <PublicLanding />;
}
