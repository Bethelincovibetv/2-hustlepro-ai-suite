import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Store, Users, Search, Zap, Wallet, Banknote, DollarSign, TrendingUp, Save, MessageCircle } from "lucide-react";

interface UserProfile { user_id: string; display_name: string | null; }
interface WalletRow { user_id: string; balance: number; }
interface VendorRow {
  id: string;
  credit_stock: number;
  price_per_credit: number | null;
  currency: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  vendor_name: string;
  total_sales: number | null;
  rating: number | null;
}

export default function VendorPortalPage() {
  const { user } = useAuth();
  const [isVendor, setIsVendor] = useState<boolean | null>(null);
  const [vendor, setVendor] = useState<VendorRow | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [search, setSearch] = useState("");
  const [creditAmounts, setCreditAmounts] = useState<Record<string, string>>({});
  const [savingBank, setSavingBank] = useState(false);
  const [savingPrice, setSavingPrice] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "vendor").maybeSingle()
      .then(({ data }) => setIsVendor(!!data));
  }, [user]);

  const loadVendor = async () => {
    if (!user) return;
    const { data } = await supabase.from("credit_vendors").select("*").eq("user_id", user.id).maybeSingle();
    if (data) setVendor(data as any);
  };

  useEffect(() => {
    if (!isVendor || !user) return;
    loadVendor();
    Promise.all([
      supabase.from("profiles").select("user_id, display_name"),
      supabase.from("credit_wallets").select("user_id, balance"),
    ]).then(([p, w]) => {
      if (p.data) setUsers(p.data);
      if (w.data) setWallets(w.data);
    });

    // Realtime: keep stock in sync when admin restocks
    const ch = supabase.channel(`vendor-self-${user.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "credit_vendors", filter: `user_id=eq.${user.id}` }, (p: any) => {
        setVendor((v) => v ? { ...v, ...p.new } : p.new);
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [isVendor, user]);

  const getBalance = (uid: string) => wallets.find((w) => w.user_id === uid)?.balance ?? 0;

  const creditUser = async (userId: string) => {
    if (!vendor || !user) return;
    const amt = parseInt(creditAmounts[userId] || "0");
    if (isNaN(amt) || amt <= 0) return toast.error("Enter a valid amount");
    if (amt > (vendor.credit_stock || 0)) {
      return toast.error(`Insufficient stock. You have ${vendor.credit_stock} credits — ask admin to restock.`);
    }
    const current = getBalance(userId);
    const { error } = await supabase.from("credit_wallets").update({ balance: current + amt }).eq("user_id", userId);
    if (error) return toast.error("Failed to credit user");
    // Deduct from vendor stock + bump total_sales
    const newStock = (vendor.credit_stock || 0) - amt;
    await supabase.from("credit_vendors")
      .update({ credit_stock: newStock, total_sales: (vendor.total_sales || 0) + amt } as any)
      .eq("id", vendor.id);
    setVendor({ ...vendor, credit_stock: newStock, total_sales: (vendor.total_sales || 0) + amt });
    setWallets((prev) => prev.map((w) => (w.user_id === userId ? { ...w, balance: current + amt } : w)));
    setCreditAmounts((prev) => ({ ...prev, [userId]: "" }));
    toast.success(`Sold ${amt} credits`);
  };

  const saveBank = async () => {
    if (!vendor) return;
    setSavingBank(true);
    const { error } = await supabase.from("credit_vendors").update({
      bank_name: vendor.bank_name,
      bank_account_name: vendor.bank_account_name,
      bank_account_number: vendor.bank_account_number,
    } as any).eq("id", vendor.id);
    setSavingBank(false);
    if (error) toast.error("Save failed"); else toast.success("Bank details saved — buyers will see them in chat");
  };

  const savePrice = async () => {
    if (!vendor) return;
    setSavingPrice(true);
    const { error } = await supabase.from("credit_vendors").update({
      price_per_credit: vendor.price_per_credit,
      currency: vendor.currency || "NGN",
    } as any).eq("id", vendor.id);
    setSavingPrice(false);
    if (error) toast.error("Save failed"); else toast.success("Price updated");
  };

  if (!user) return <Navigate to="/auth" replace />;
  if (isVendor === null) return <AppLayout><div className="container py-8 text-center">Loading...</div></AppLayout>;
  if (!isVendor) return <Navigate to="/vendors" replace />;

  const filtered = users.filter((u) => (u.display_name || "").toLowerCase().includes(search.toLowerCase())).slice(0, 50);
  const stock = vendor?.credit_stock ?? 0;
  const outOfStock = stock <= 0;
  const currencySymbol = vendor?.currency === "USD" ? "$" : vendor?.currency === "GHS" ? "₵" : "₦";

  return (
    <AppLayout>
      <div className="container py-6 max-w-3xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
            <Store className="h-5 w-5 text-accent" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Vendor Portal</h1>
            <p className="text-sm text-muted-foreground">Your credit stock, price and bank details</p>
          </div>
        </div>

        {/* Stock dashboard */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Card className={outOfStock ? "border-destructive/40 bg-destructive/5" : "border-primary/30 bg-primary/5"}>
            <CardContent className="py-4">
              <div className="flex items-center gap-2 mb-1"><Wallet className="h-4 w-4 text-primary" /><p className="text-xs text-muted-foreground">Credit Stock</p></div>
              <p className={`text-2xl font-display font-bold ${outOfStock ? "text-destructive" : ""}`}>{stock.toLocaleString()}</p>
              {outOfStock && <p className="text-[10px] text-destructive mt-1">Ask admin to restock</p>}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4">
              <div className="flex items-center gap-2 mb-1"><TrendingUp className="h-4 w-4 text-accent" /><p className="text-xs text-muted-foreground">Total Sold</p></div>
              <p className="text-2xl font-display font-bold">{(vendor?.total_sales ?? 0).toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card className="col-span-2 sm:col-span-1">
            <CardContent className="py-4">
              <div className="flex items-center gap-2 mb-1"><DollarSign className="h-4 w-4 text-primary" /><p className="text-xs text-muted-foreground">Your Price</p></div>
              <p className="text-2xl font-display font-bold">{currencySymbol}{Number(vendor?.price_per_credit ?? 0).toLocaleString()}<span className="text-xs text-muted-foreground font-normal"> / credit</span></p>
            </CardContent>
          </Card>
        </div>

        {/* Price setting */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><DollarSign className="h-4 w-4" /> Price per credit</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <Label className="text-xs">Amount</Label>
                <Input type="number" min="0" value={vendor?.price_per_credit ?? ""} onChange={(e) => setVendor((v) => v ? { ...v, price_per_credit: Number(e.target.value) } : v)} />
              </div>
              <div>
                <Label className="text-xs">Currency</Label>
                <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={vendor?.currency || "NGN"} onChange={(e) => setVendor((v) => v ? { ...v, currency: e.target.value } : v)}>
                  <option value="NGN">NGN ₦</option><option value="USD">USD $</option><option value="GHS">GHS ₵</option><option value="KES">KES</option><option value="ZAR">ZAR</option>
                </select>
              </div>
            </div>
            <Button size="sm" onClick={savePrice} disabled={savingPrice}><Save className="h-3.5 w-3.5 mr-1" /> Save price</Button>
          </CardContent>
        </Card>

        {/* Bank details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Banknote className="h-4 w-4" /> Bank account</CardTitle>
            <p className="text-xs text-muted-foreground">Buyers see this automatically in chat — no need to resend.</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label className="text-xs">Bank name</Label><Input value={vendor?.bank_name || ""} onChange={(e) => setVendor((v) => v ? { ...v, bank_name: e.target.value } : v)} placeholder="e.g. GTBank" /></div>
              <div><Label className="text-xs">Account name</Label><Input value={vendor?.bank_account_name || ""} onChange={(e) => setVendor((v) => v ? { ...v, bank_account_name: e.target.value } : v)} placeholder="Your legal name" /></div>
              <div className="sm:col-span-2"><Label className="text-xs">Account number</Label><Input value={vendor?.bank_account_number || ""} onChange={(e) => setVendor((v) => v ? { ...v, bank_account_number: e.target.value } : v)} placeholder="0123456789" /></div>
            </div>
            <Button size="sm" onClick={saveBank} disabled={savingBank}><Save className="h-3.5 w-3.5 mr-1" /> Save bank</Button>
          </CardContent>
        </Card>

        {/* Sell credits */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><Zap className="h-4 w-4" /> Sell credits to a user</CardTitle>
              <Badge variant={outOfStock ? "destructive" : "secondary"}>{stock} in stock</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search users by name..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {filtered.map((u) => (
                <div key={u.user_id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{u.display_name || "Unnamed"}</p>
                    <p className="text-xs text-muted-foreground"><Zap className="h-3 w-3 inline mr-1" />{getBalance(u.user_id)} credits</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20 h-8" placeholder="Add" value={creditAmounts[u.user_id] || ""} onChange={(e) => setCreditAmounts((prev) => ({ ...prev, [u.user_id]: e.target.value }))} />
                    <Button size="sm" className="h-8" disabled={outOfStock} onClick={() => creditUser(u.user_id)}>Sell</Button>
                    <Link to={`/chat?to=${u.user_id}`}><Button size="sm" variant="ghost" className="h-8 w-8 p-0"><MessageCircle className="h-4 w-4" /></Button></Link>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="py-8 text-center text-muted-foreground"><Users className="h-10 w-10 mx-auto mb-3 opacity-30" /><p className="text-sm">No users found</p></div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
