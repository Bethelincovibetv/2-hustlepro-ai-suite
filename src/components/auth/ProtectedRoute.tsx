import { ReactNode, useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured } from "@/integrations/supabase/client";

function hasLocalSessionMarker(): boolean {
  try {
    return Boolean(window.localStorage.getItem("hp_active_session"));
  } catch {
    return false;
  }
}

function AuthLoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Prevent browser bfcache or Back-button restoration from showing protected pages after logout
  useEffect(() => {
    const verifySessionOnRestore = (event?: PageTransitionEvent) => {
      if (event && !event.persisted) return;
      if (!loading && !user) {
        navigate("/auth", { replace: true });
        return;
      }
      if (!isSupabaseConfigured() && !isAdmin && !hasLocalSessionMarker()) {
        navigate("/auth", { replace: true });
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => verifySessionOnRestore(event);
    const handlePopState = () => verifySessionOnRestore();

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [loading, user, isAdmin, navigate]);

  if (loading) {
    return <AuthLoadingSpinner />;
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleRestore = (event?: PageTransitionEvent) => {
      if (event && !event.persisted) return;
      if (!loading && (!user || !isAdmin)) {
        navigate(!user ? "/admin/login" : "/dashboard", { replace: true });
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => handleRestore(event);
    const handlePopState = () => handleRestore();

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [loading, user, isAdmin, navigate]);

  if (loading) {
    return <AuthLoadingSpinner />;
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export function PublicOnlyAuthRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <AuthLoadingSpinner />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
