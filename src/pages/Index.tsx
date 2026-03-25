import { useAuth } from "@/contexts/AuthContext";
import PublicLanding from "@/components/landing/PublicLanding";
import DashboardPage from "@/pages/DashboardPage";

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return user ? <DashboardPage /> : <PublicLanding />;
}
