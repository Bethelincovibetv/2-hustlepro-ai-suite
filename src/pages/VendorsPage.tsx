import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Users, Search, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";

interface Vendor {
  id: string;
  vendor_name: string;
  rating: number | null;
  total_sales: number | null;
  is_active: boolean;
  response_time: string | null;
  whatsapp: string | null;
  telegram: string | null;
  email: string | null;
  user_id: string;
  approved: boolean;
}

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchVendors = async () => {
      const { data } = await supabase.from("credit_vendors").select("*").eq("approved", true);
      if (data) setVendors(data);
      setLoading(false);
    };
    fetchVendors();

    // Real-time subscription
    const channel = supabase
      .channel("vendors-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "credit_vendors" }, () => {
        fetchVendors();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = vendors.filter(v =>
    v.vendor_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Credit Vendors</h1>
            <p className="text-sm text-muted-foreground">Buy credits from trusted vendors</p>
          </div>
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search vendors..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="space-y-3">
          {loading ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground">Loading vendors...</CardContent></Card>
          ) : filtered.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p>No vendors available yet</p>
              <p className="text-xs mt-1">Contact admin to become a vendor</p>
            </CardContent></Card>
          ) : (
            filtered.map((v) => (
              <Card key={v.id} className="card-hover">
                <CardContent className="flex items-center justify-between py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{v.vendor_name}</span>
                      {v.is_active && <Badge variant="default" className="text-xs bg-green-500 hover:bg-green-600">Active</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      ⭐ {v.rating || 0} · {v.total_sales || 0} sales · Response: {v.response_time || "N/A"}
                    </p>
                    <div className="flex gap-2 mt-1">
                      {v.whatsapp && <a href={`https://wa.me/${v.whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-xs text-green-500 hover:underline">WhatsApp</a>}
                      {v.telegram && <a href={`https://t.me/${v.telegram}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline">Telegram</a>}
                    </div>
                  </div>
                  {user && (
                    <Link to={`/chat?to=${v.user_id}`}>
                      <Button size="sm" variant="outline">
                        <MessageCircle className="h-4 w-4 mr-1" /> Chat
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
