import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HustleProLogo } from "@/components/brand/HustleProLogo";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top nav */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-secondary/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center">
            <HustleProLogo size="md" darkText />
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" className="text-primary-foreground/85 hover:text-primary-foreground hover:bg-primary-foreground/10 rounded-xl">
                Sign In
              </Button>
            </Link>
            <Link to="/auth?mode=signup">
              <Button variant="hero" size="sm" className="rounded-xl shadow-[0_3px_0_0_hsl(0_77%_32%)]">
                Get Started <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border/40 bg-secondary text-primary-foreground/70">
        <div className="container py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <HustleProLogo size="sm" darkText />
          <div className="flex items-center gap-5">
            <Link to="/terms" className="hover:text-primary-foreground transition-colors">Terms</Link>
            <Link to="/privacy" className="hover:text-primary-foreground transition-colors">Privacy</Link>
            <span className="text-primary-foreground/50">© {new Date().getFullYear()} HustlePro AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
