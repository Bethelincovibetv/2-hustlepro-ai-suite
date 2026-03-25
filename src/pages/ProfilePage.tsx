import AppLayout from "@/components/layout/AppLayout";
import { User, Zap, CreditCard, History } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function ProfilePage() {
  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <h1 className="text-2xl font-display font-bold mb-6">My Profile</h1>
        <div className="grid gap-4">
          <Card>
            <CardContent className="flex items-center gap-4 py-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <User className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="font-semibold">Guest User</p>
                <p className="text-sm text-muted-foreground">Sign in to save your content</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Zap className="h-5 w-5 text-accent" /> Credit Wallet</CardTitle></CardHeader>
            <CardContent>
              <p className="text-3xl font-display font-bold mb-1">5</p>
              <p className="text-sm text-muted-foreground mb-4">Credits remaining today</p>
              <Button variant="accent">Get More Credits</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><History className="h-5 w-5" /> Recent Activity</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">No activity yet. Start generating content!</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
