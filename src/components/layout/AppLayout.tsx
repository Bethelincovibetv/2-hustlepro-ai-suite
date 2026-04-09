import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Wrench, Users, User, MessageCircle, Zap, LogOut, Shield, Store, Globe } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import NotificationBell from "./NotificationBell";
import logo from "@/assets/logo.jpg";

const navItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/tools", icon: Wrench, label: "Tools" },
  { to: "/community", icon: Globe, label: "Community" },
  { to: "/vendors", icon: Users, label: "Vendors" },
  { to: "/profile", icon: User, label: "Profile" },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, credits, signOut, isAdmin } = useAuth();

  const allNavItems = isAdmin
    ? [...navItems, { to: "/admin", icon: Shield, label: "Admin" }]
    : navItems;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container flex h-14 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="HustlePro AI" className="h-8 w-auto rounded" />
            <span className="font-display text-lg font-bold hidden sm:inline">HustlePro AI</span>
          </Link>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link to="/admin" className="text-xs font-medium text-primary hover:underline hidden sm:inline">
                <Shield className="h-4 w-4 inline mr-1" />Admin
              </Link>
            )}
            <NotificationBell />
            <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium">
              <Zap className="h-4 w-4 text-accent" />
              <span>{user ? credits : 0}</span>
            </div>
            {user ? (
              <button onClick={signOut} className="text-muted-foreground hover:text-foreground transition-colors">
                <LogOut className="h-5 w-5" />
              </button>
            ) : (
              <Link to="/auth" className="text-sm font-medium text-primary hover:underline">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      <footer className="hidden md:block border-t border-border py-4 text-center text-sm text-muted-foreground">
        Powered by Goodgift Digital
      </footer>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur md:hidden">
        <div className="flex items-center justify-around py-2">
          {allNavItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs transition-colors ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
