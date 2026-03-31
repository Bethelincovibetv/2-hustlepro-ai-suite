import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { User, Zap, History, LogIn, ShoppingBag, Link as LinkIcon, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export default function ProfilePage() {
  const { user, profile, credits } = useAuth();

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
                {user ? (
                  <>
                    <p className="font-semibold">{profile?.display_name || "User"}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">Guest User</p>
                    <p className="text-sm text-muted-foreground">Sign in to save your content</p>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {!user && (
            <Link to="/auth">
              <Button variant="hero" className="w-full">
                <LogIn className="h-4 w-4 mr-2" /> Sign In / Sign Up
              </Button>
            </Link>
          )}

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Zap className="h-5 w-5 text-accent" /> Credit Wallet</CardTitle></CardHeader>
            <CardContent>
              <p className="text-3xl font-display font-bold mb-1">{user ? credits : 0}</p>
              <p className="text-sm text-muted-foreground mb-4">Credits remaining today</p>
              <Button variant="accent">Get More Credits</Button>
            </CardContent>
          </Card>

          {/* My Pages */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><ShoppingBag className="h-5 w-5 text-pink-500" /> My Sales Pages</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">Manage your published sales pages</p>
              <Link to="/profile/sales-pages">
                <Button variant="outline" className="w-full">View Sales Pages <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><LinkIcon className="h-5 w-5 text-primary" /> My Link Tree</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">Create and manage your link-in-bio page</p>
              <Link to="/tools/linktree">
                <Button variant="outline" className="w-full">Manage Link Tree <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </Link>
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
