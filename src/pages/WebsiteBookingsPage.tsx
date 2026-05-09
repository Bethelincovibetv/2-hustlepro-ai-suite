import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowLeft, Phone, Mail } from "lucide-react";
import { toast } from "sonner";

export default function WebsiteBookingsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { (async () => {
    if (!user) return;
    const { data: site } = await supabase.from("user_websites").select("id").eq("user_id", user.id).maybeSingle();
    if (!site) { setLoading(false); return; }
    const { data } = await supabase.from("website_bookings").select("*, website_services(name)").eq("website_id", site.id).order("scheduled_for", { ascending: true });
    setItems(data || []); setLoading(false);
  })(); }, [user]);

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("website_bookings").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    setItems(items.map((o) => o.id === id ? { ...o, status } : o));
  }

  return (
    <AppLayout>
      <Helmet><title>Website Bookings</title></Helmet>
      <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-3">
        <Link to="/my-website" className="inline-flex items-center text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4 mr-1" />Back</Link>
        <h1 className="text-2xl font-bold">Bookings</h1>
        {loading ? <p>Loading...</p> : items.length === 0 ? <p className="text-muted-foreground text-sm">No bookings yet.</p> : items.map((o) => (
          <Card key={o.id} className="p-4 space-y-2">
            <div className="flex justify-between"><div>
              <p className="font-semibold">{o.website_services?.name || "Service"}</p>
              <p className="text-xs text-muted-foreground">For: {new Date(o.scheduled_for).toLocaleString()}</p>
            </div><span className={`text-xs px-2 py-1 rounded-full ${o.status === "new" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>{o.status}</span></div>
            <div className="text-sm">{o.customer_name}</div>
            {o.note && <p className="text-sm text-muted-foreground">{o.note}</p>}
            <div className="flex gap-2 flex-wrap">
              {o.customer_phone && <Button size="sm" variant="outline" asChild><a href={`tel:${o.customer_phone}`}><Phone className="h-3 w-3 mr-1" />{o.customer_phone}</a></Button>}
              {o.customer_email && <Button size="sm" variant="outline" asChild><a href={`mailto:${o.customer_email}`}><Mail className="h-3 w-3 mr-1" />Email</a></Button>}
              {o.status === "new" && <Button size="sm" onClick={() => setStatus(o.id, "confirmed")}>Confirm</Button>}
              {o.status !== "cancelled" && <Button size="sm" variant="ghost" onClick={() => setStatus(o.id, "cancelled")}>Cancel</Button>}
            </div>
          </Card>
        ))}
      </div>
    </AppLayout>
  );
}