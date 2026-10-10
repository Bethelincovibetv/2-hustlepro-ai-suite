import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
const logo = "/favicon.jpg";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top nav */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-secondary/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="HustlePro AI" className="h-9 w-auto rounded" />
            <span className="font-display text-lg font-bold text-primary-foreground">HustlePro AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/autonomous-agent">
              <Button variant="ghost" className="text-primary-foreground/90 hover:text-primary-foreground hover:bg-primary-foreground/10 text-xs">
                Autonomous Agent
              </Button>
            </Link>
            <Link to="/auth">
              <Button variant="ghost" className="text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10">
                Sign In
              </Button>
            </Link>
            <Link to="/auth">
              <Button variant="hero" size="sm">
                Get Started <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-secondary text-primary-foreground/70">
        <div className="container py-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <img src={logo} alt="HustlePro AI" className="h-8 w-auto rounded" />
                <span className="font-display font-bold text-primary-foreground">HustlePro AI</span>
              </div>
              <p className="text-sm">Your AI-powered marketing assistant for freelancers and side hustlers.</p>
            </div>
            <div>
              <h4 className="font-display font-semibold text-primary-foreground mb-3">Tools</h4>
              <ul className="space-y-2 text-sm">
                <li>Ad Copy Generator</li>
                <li>Proposal Writer</li>
                <li>Email Marketing</li>
                <li>Sales Page Builder</li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-semibold text-primary-foreground mb-3">Platform</h4>
              <ul className="space-y-2 text-sm">
                <li>GGD Ad Network</li>
                <li>Credit Vendors</li>
                <li>Pricing</li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-semibold text-primary-foreground mb-3">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>Goodgift Digital</li>
                <li><Link to="/terms" className="hover:text-primary-foreground transition-colors">Terms of Service</Link></li>
                <li><Link to="/privacy" className="hover:text-primary-foreground transition-colors">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-primary-foreground/10 text-center text-sm">
            © {new Date().getFullYear()} HustlePro AI — Powered by Goodgift Digital
          </div>
        </div>
      </footer>
    </div>
  );
}
