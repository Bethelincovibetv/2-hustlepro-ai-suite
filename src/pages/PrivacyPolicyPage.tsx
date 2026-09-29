import AppLayout from "@/components/layout/AppLayout";
import { Link } from "react-router-dom";
import { ShieldCheck, ArrowLeft, Lock, FileCheck, Eye, Database, Server, UserCheck, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function PrivacyPolicyPage() {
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
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Legal & Trust Center</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-foreground">
                Privacy Policy
              </h1>
              <p className="text-sm text-muted-foreground">
                How HustlePro AI collects, processes, encrypts, and respects your data.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs px-3 py-1 font-medium bg-card">
                Effective: April 2026
              </Badge>
            </div>
          </div>
        </div>

        {/* Policy Body */}
        <div className="space-y-8 text-foreground/90 leading-relaxed text-sm sm:text-base">
          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Database className="h-5 w-5 text-primary" />
              <h2>1. Information We Collect</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              When you register for an account on HustlePro AI, we collect your authentication credentials (email address, display name, and optional avatar). When utilizing our generative AI tools, execution agents, and marketplace workflows, we securely store your prompt parameters, generated strategies, and transaction records so that you can revisit and execute them seamlessly.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <FileCheck className="h-5 w-5 text-primary" />
              <h2>2. How We Use Your Information</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              Your information is used strictly to deliver and refine the platform capabilities: powering AI goal coaching, managing credit wallet balances, processing digital product access keys, facilitating peer-to-peer collaborator messages, and issuing system alerts. We never sell your personally identifiable data to data brokers or advertising exchanges.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Lock className="h-5 w-5 text-primary" />
              <h2>3. Data Encryption & Cloud Security</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              All data transmitted between your device and HustlePro AI is encrypted in transit using Transport Layer Security (TLS 1.3) and encrypted at rest with industry-standard cryptographic algorithms. Strict Row-Level Security (RLS) policies enforce database isolation, ensuring only authorized owners access private documents, invoices, and wallet tokens.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Server className="h-5 w-5 text-primary" />
              <h2>4. Intellectual Property & AI Generation Ownership</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              You maintain full intellectual property rights and commercial ownership over the business plans, copy, code snippets, marketing proposals, and media generated through your HustlePro AI account. You may freely use, publish, monetize, and distribute the generated artifacts without royalty obligations to HustlePro AI.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Eye className="h-5 w-5 text-primary" />
              <h2>5. Third-Party Integrations & Payment Gateways</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              We interface with trusted third-party providers for critical functions including payment processing (Paystack) and high-performance inference APIs (Google Vertex AI / Gemini). These entities handle your information pursuant to strict enterprise data protection agreements.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <UserCheck className="h-5 w-5 text-primary" />
              <h2>6. User Data Rights & Portability</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              Under applicable data protection regulations (including GDPR and CCPA), you have the right to inspect, export, update, or permanently delete your account data at any time from your Profile & Settings hub.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 text-foreground font-bold text-lg">
              <Mail className="h-5 w-5 text-primary" />
              <h2>7. Privacy Contact & Legal Inquiries</h2>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base">
              If you have any questions regarding this Privacy Policy or require assistance with your account data, please contact our compliance desk at{" "}
              <a href="mailto:support@goodgiftdigital.com" className="text-primary font-medium underline underline-offset-4">
                support@goodgiftdigital.com
              </a>{" "}
              or message our team directly via the in-app Support Chat.
            </p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
