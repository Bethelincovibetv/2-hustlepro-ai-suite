import AppLayout from "@/components/layout/AppLayout";
import { Link } from "react-router-dom";
import { FileText, ArrowLeft, Scale, CheckCircle2, ShieldAlert, Zap, Store, Megaphone, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function TermsOfServicePage() {
  return (
    <AppLayout>
      <div className="container max-w-4xl py-6 sm:py-10 space-y-8">
        {/* Navigation & Header */}
        <div className="space-y-4">
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-xs -ml-2 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Dashboard
            </Button>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20">
                <Scale className="h-3.5 w-3.5" />
                <span>Platform Governance & Terms</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-foreground">
                Terms of Service
              </h1>
              <p className="text-sm text-muted-foreground">
                Terms and conditions governing the use of HustlePro AI applications, credit economy, and services.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs px-3 py-1 font-medium bg-card">
                Updated: April 2026
              </Badge>
            </div>
          </div>
        </div>

        {/* Terms Body */}
        <div className="space-y-8 text-foreground/90 leading-relaxed text-sm sm:text-base">
          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              <h2>1. Agreement & Acceptance</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              By accessing, browsing, or utilizing HustlePro AI ("the Platform"), operated by Goodgift Digital, you agree to comply with and be bound by these Terms of Service. If you do not agree with any part of these terms, you must discontinue your use of the platform immediately.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Zap className="h-5 w-5 text-primary" />
              <h2>2. Credit Wallet Economy & Resource Quotas</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              HustlePro AI operates an on-demand credit economy for compute-heavy AI tasks, ad campaigns, and marketplace unlocks. New accounts receive daily bonus credits, and additional credits can be acquired from verified platform vendors or peer transfers. Credits are digital utility tokens within the app and do not constitute legal tender or refundable cash balances.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <FileText className="h-5 w-5 text-primary" />
              <h2>3. AI Execution & Commercial Content Rights</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              You maintain full commercial rights to monetize, publish, distribute, and execute strategies, sales copy, business proposals, and design assets generated on the platform. Users are responsible for evaluating AI outputs for domain accuracy and ensuring generated materials comply with local regulations.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Store className="h-5 w-5 text-primary" />
              <h2>4. Digital Marketplace & Seller Guidelines</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              Creators and business owners publishing templates, applications, or consulting services to the App Store marketplace warrant that their listings contain authentic materials, active fulfillment links, and adhere to intellectual property standards. HustlePro AI reserves the right to moderate or remove non-compliant listings.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Megaphone className="h-5 w-5 text-primary" />
              <h2>5. Advertising Network & Campaign Standards</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              Sponsored banner campaigns submitted to the GGD Ad Network must meet truth-in-advertising guidelines. Campaigns promoting fraudulent schemes, deceptive claims, malicious software, or restricted goods will be rejected without credit reimbursement.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <ShieldAlert className="h-5 w-5 text-primary" />
              <h2>6. Prohibited Activities & Account Integrity</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              Users may not engage in automated scraping, unauthorized reverse engineering, abusive traffic generation, or systematic bypassing of credit consumption boundaries. Violations will result in immediate suspension and loss of platform access.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <HelpCircle className="h-5 w-5 text-primary" />
              <h2>7. Customer Inquiries & Dispute Resolution</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              For billing questions, vendor disputes, or terms clarification, please contact our support desk at{" "}
              <a href="mailto:support@goodgiftdigital.com" className="text-primary font-medium underline underline-offset-4">
                support@goodgiftdigital.com
              </a>{" "}
              or message the 24/7 in-app support team.
            </p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
