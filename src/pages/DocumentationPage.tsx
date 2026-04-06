import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, User, ShoppingBag, Zap, Megaphone, CreditCard, Users, Link as LinkIcon, Building2, Video, DollarSign } from "lucide-react";

export default function DocumentationPage() {
  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <BookOpen className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-display font-bold">Documentation</h1>
            <p className="text-sm text-muted-foreground">Learn how to use HustlePro AI</p>
          </div>
        </div>

        <Tabs defaultValue="users">
          <TabsList className="w-full mb-4">
            <TabsTrigger value="users"><User className="h-4 w-4 mr-1" /> Users</TabsTrigger>
            <TabsTrigger value="vendors"><Users className="h-4 w-4 mr-1" /> Vendors</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-accent" /> Getting Started</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p><strong>1. Create an account</strong> — Sign up with your email and password. You'll receive 5 free credits daily.</p>
                <p><strong>2. Explore tools</strong> — Visit the Tools page to find AI-powered generators for ad copy, proposals, emails, social captions, video scripts, and more.</p>
                <p><strong>3. Generate content</strong> — Each AI generation costs 1 credit. Fill in the form, click generate, and copy your results.</p>
                <p><strong>4. Save content</strong> — Click the save button on any generated content to store it in your profile's Recent Activity for later use.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5 text-green-500" /> Credits & Payments</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p><strong>Daily Credits:</strong> Every user receives 5 free credits at midnight. These reset automatically.</p>
                <p><strong>Buying Credits:</strong> Need more? Visit the Vendors page to chat with verified credit sellers and purchase additional credits.</p>
                <p><strong>Paystack Integration:</strong> If you sell digital products, add your Paystack public key in Profile → Payment Settings. This enables direct payments on your sales pages.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><ShoppingBag className="h-5 w-5 text-pink-500" /> Sales Page Builder</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p><strong>Create sales pages:</strong> Go to Tools → Sales Page Builder. Fill in your product details, upload images, and add a YouTube video if you have one.</p>
                <p><strong>Digital Products:</strong> Toggle "Digital Product" to enable Paystack checkout. Set your price and the product access link customers receive after payment.</p>
                <p><strong>Physical Products:</strong> Use a redirect link (WhatsApp, external checkout) for non-digital items.</p>
                <p><strong>Publish:</strong> Your page gets a unique shareable link at /s/your-slug.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><LinkIcon className="h-5 w-5 text-primary" /> Link Tree</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p>Create a free link-in-bio page with multiple templates (Minimal, Neon, Gradient). Add all your social links and custom URLs. Share your page at /l/your-slug.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="h-5 w-5 text-primary" /> Advertising</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p><strong>Create campaigns:</strong> Go to Ads → Create Ad. Upload a banner, set your target link, choose a duration (1-30 days), and pay with credits.</p>
                <p><strong>Track performance:</strong> View impressions, clicks, and CTR on your My Ads page.</p>
                <p>Ads are published to the GGD Ad Network and displayed across the platform.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /> Business Listings</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p>List your business in the directory for free. Click "List Business", fill in your details, and submit for admin approval. Once approved, your business appears in the public directory.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Video className="h-5 w-5 text-red-500" /> Video Script Generator</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p>Generate detailed scene-by-scene video scripts ready for AI video tools like Grok. Each scene includes visual description, narration, and duration. Copy individual scenes or the full script.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5 text-green-600" /> Online Money Guide</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p>Enter any skill, hobby, or idea and get a detailed guide on how to monetize it online. The AI provides step-by-step strategies, platforms to use, and estimated earnings potential.</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="vendors" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> Becoming a Vendor</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p><strong>Upgrade:</strong> Visit the Vendors page and click "Upgrade" — it costs a set amount of credits (configured by admin). Once upgraded, you're instantly approved as a vendor.</p>
                <p><strong>Admin Promotion:</strong> Admins can also upgrade any user to vendor status from the admin panel.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-accent" /> Vendor Portal</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p><strong>Access:</strong> Once you're a vendor, visit the Vendor Portal from the Vendors page or the bottom navigation.</p>
                <p><strong>Search Users:</strong> Use the search bar to find any user by their display name.</p>
                <p><strong>Credit Users:</strong> Enter the number of credits and click "Add" to credit a user's wallet. This is how you fulfill credit purchases.</p>
                <p><strong>Important:</strong> You can only view and credit users — no other administrative actions are available to vendors.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5 text-green-500" /> Selling Credits</CardTitle></CardHeader>
              <CardContent className="prose prose-sm max-w-none text-muted-foreground">
                <p><strong>1.</strong> Set your availability (Active/Offline) on your vendor profile.</p>
                <p><strong>2.</strong> Users will find you in the Vendors directory and contact you via WhatsApp, Telegram, or in-app chat.</p>
                <p><strong>3.</strong> Agree on a price and receive payment externally (bank transfer, mobile money, etc.).</p>
                <p><strong>4.</strong> Go to Vendor Portal, search for the user, and add the agreed credits to their wallet.</p>
                <p><strong>5.</strong> Your sales count increases automatically.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
