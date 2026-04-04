import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Store, Users, Search, Zap } from "lucide-react";

interface UserProfile {
  user_id: string;
  display_name: string | null;
}

interface Wallet {
  user_id: string;
  balance: number;
}

export default function VendorPortalPage() {
  const { user } = useAuth();
  const [isVendor, setIsVendor] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [search, setSearch] = useState("");
  const [creditAmounts, setCreditAmounts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user) return;
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "vendor")
      .single()
      .then(({ data }) => setIsVendor(!!data));
  }, [user]);

  useEffect(() => {
    if (!isVendor) return;
    Promise.all([
      supabase.from("profiles").select("user_id, display_name"),
      supabase.from("credit_wallets").select("user_id, balance"),
    ]).then(([p, w]) => {
      if (p.data) setUsers(p.data);
      if (w.data) setWallets(w.data);
    });
  }, [isVendor]);

  const getBalance = (userId: string) => wallets.find((w) => w.user_id === userId)?.balance ?? 0;

  const creditUser = async (userId: string) => {
    const amt = parseInt(creditAmounts[userId] || "0");
    if (isNaN(amt) || amt <= 0) return toast.error("Enter a valid amount");
    const current = getBalance(userId);
    const { error } = await supabase
      .from("credit_wallets")
      .update({ balance: current + amt })
      .eq("user_id", userId);
    if (!error) {
      setWallets((prev) => prev.map((w) => (w.user_id === userId ? { ...w, balance: current + amt } : w)));
      setCreditAmounts((prev) => ({ ...prev, [userId]: "" }));
      toast.success(`Added ${amt} credits`);
    } else toast.error("Failed to credit user");
  };

  if (!user) return <Navigate to="/auth" replace />;
  if (isVendor === null) return <AppLayout><div className="container py-8 text-center">Loading...</div></AppLayout>;
  if (!isVendor) return <Navigate to="/" replace />;

  const filtered = users.filter((u) =>
    (u.display_name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="container py-6 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Store className="h-8 w-8 text-accent" />
          <div>
            <h1 className="text-2xl font-display font-bold">Vendor Portal</h1>
            <p className="text-sm text-muted-foreground">Credit users and manage your sales</p>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search users..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="space-y-3">
          {filtered.map((u) => (
            <Card key={u.user_id}>
              <CardContent className="py-4 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="font-semibold">{u.display_name || "Unnamed"}</p>
                  <p className="text-sm text-muted-foreground">
                    <Zap className="h-3 w-3 inline mr-1" />
                    {getBalance(u.user_id)} credits
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    className="w-20 h-8"
                    placeholder="Add"
                    value={creditAmounts[u.user_id] || ""}
                    onChange={(e) => setCreditAmounts((prev) => ({ ...prev, [u.user_id]: e.target.value }))}
                  />
                  <Button size="sm" onClick={() => creditUser(u.user_id)}>
                    Credit
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p>No users found</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
