import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Wrench, Users, User, MessageCircle, Zap } from "lucide-react";
import logo from "@/assets/logo.jpg";

const navItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/tools", icon: Wrench, label: "Tools" },
  { to: "/vendors", icon: Users, label: "Vendors" },
  { to: "/profile", icon: User, label: "Profile" },
  { to: "/chat", icon: MessageCircle, label: "Chat" },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container flex h-14 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="HustlePro AI" className="h-8 w-auto rounded" />
            <span className="font-display text-lg font-bold hidden sm:inline">HustlePro AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium">
              <Zap className="h-4 w-4 text-accent" />
              <span>5 Credits</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      {/* Footer */}
      <footer className="hidden md:block border-t border-border py-4 text-center text-sm text-muted-foreground">
        Powered by Goodgift Digital
      </footer>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur md:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 text-xs transition-colors ${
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
