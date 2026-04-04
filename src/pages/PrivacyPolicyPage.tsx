export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-3xl py-12 px-4">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: April 4, 2026</p>

        <div className="prose prose-sm max-w-none text-foreground/90 space-y-6">
          <section>
            <h2 className="text-xl font-semibold text-foreground">1. Information We Collect</h2>
            <p>When you create an account, we collect your email address and display name. When you use our AI tools, we process the input you provide to generate content. We also collect usage data such as which tools you use and how often.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">2. How We Use Your Information</h2>
            <p>We use your information to provide and improve our services, including generating AI content, managing your account, processing transactions through third-party payment providers (such as Paystack), and communicating important updates about the platform.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">3. Data Storage & Security</h2>
            <p>Your data is stored securely using industry-standard encryption and access controls. We use Lovable Cloud infrastructure to ensure your information is protected. We do not sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">4. AI-Generated Content</h2>
            <p>Content generated using our AI tools belongs to you. We do not claim ownership over any content you create. However, we may use anonymized usage patterns to improve our AI models and services.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">5. Third-Party Services</h2>
            <p>We integrate with third-party services including payment processors (Paystack) and AI providers. These services have their own privacy policies, and we encourage you to review them. We only share the minimum data necessary for these services to function.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">6. Cookies & Tracking</h2>
            <p>We use essential cookies to maintain your session and preferences. We do not use third-party tracking cookies for advertising purposes.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">7. Your Rights</h2>
            <p>You have the right to access, update, or delete your personal data at any time through your profile settings. You may also request a complete export of your data by contacting our support team.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">8. Contact Us</h2>
            <p>If you have questions about this Privacy Policy, please contact us at support@goodgiftdigital.com or through the in-app chat system.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
