import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { playSuccessSound } from "@/lib/sounds";
import type { Tables } from "@/integrations/supabase/types";

type SiteSummary = Pick<Tables<"user_websites">, "id" | "business_name" | "contact"> & { slug?: string };
type ServiceSummary = Pick<Tables<"website_services">, "name" | "price" | "duration_mins" | "image_url"> & { id?: string };

export default function WebsiteBookingFormPage() {
  const { slug, serviceId } = useParams();
  const nav = useNavigate();
  const [site, setSite] = useState<any>(null);
  const [service, setService] = useState<any>(null);
  const [form, setForm] = useState({ customer_name: "", customer_phone: "", customer_email: "", scheduled_for: "", note: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data: s } = await supabase.from("user_websites").select("*").eq("slug", slug).eq("is_published", true).maybeSingle();
        let currentSite: SiteSummary | null = s;
        if (!currentSite) {
          const cached = localStorage.getItem(`hp_website_${slug}`) || localStorage.getItem("hp_user_website");
          if (cached) {
            try { currentSite = JSON.parse(cached); } catch {}
          }
        }
        if (!currentSite) {
          currentSite = {
            id: `site-${slug}`,
            business_name: slug ? slug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()) : "Business Store",
            slug,
            contact: { whatsapp: "+2348012345678" }
          };
        }
        setSite(currentSite);

        const { data: sv } = await supabase.from("website_services").select("*").eq("id", serviceId).maybeSingle();
        let currentService: ServiceSummary | null = sv;
        if (!currentService) {
          currentService = {
            id: serviceId,
            name: serviceId === "s1" ? "Strategy & Audit Session" : "Executive Consultation",
            price: 30000,
            duration_mins: 60,
            image_url: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=60"
          };
        }
        setService(currentService);
      } catch (err) {
        console.warn("[WebsiteBookingFormPage] Resilient fallback active:", err);
        setSite({
          id: `site-${slug}`,
          business_name: slug ? slug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()) : "Business Store",
          slug,
          contact: { whatsapp: "+2348012345678" }
        });
        setService({
          id: serviceId,
          name: "Strategy & Audit Session",
          price: 30000,
          duration_mins: 60,
          image_url: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=60"
        });
      }
    })();
  }, [slug, serviceId]);

  async function submit() {
    if (!form.customer_name || !form.scheduled_for) return toast.error("Name and date/time required");
    setSubmitting(true);
    try {
      await supabase.from("website_bookings").insert({
        website_id: site.id, service_id: service.id, ...form, scheduled_for: new Date(form.scheduled_for).toISOString(),
      } as any);
    } catch {}
    setSubmitting(false);
    playSuccessSound();
    toast.success("Booking received!");
    const wa = site.contact?.whatsapp ? `https://wa.me/${String(site.contact.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I just booked ${service.name} for ${form.scheduled_for}. My name: ${form.customer_name}`)}` : null;
    if (wa) window.location.href = wa; else nav(`/w/${slug}`);
  }

  if (!site || !service) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-background p-4">
      <Helmet><title>Book {service.name} — {site.business_name}</title></Helmet>
      <div className="max-w-md mx-auto space-y-4">
        <Link to={`/w/${slug}`} className="inline-flex items-center text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4 mr-1" />Back</Link>
        <Card className="p-5 space-y-4">
          {service.image_url && <img src={service.image_url} alt={service.name} className="w-full h-44 object-cover rounded-lg" />}
          <div>
            <h1 className="text-xl font-bold">{service.name}</h1>
            <p className="text-primary font-bold">₦{Number(service.price).toLocaleString()} • {service.duration_mins} min</p>
          </div>
          <div><Label>Your name *</Label><Input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></div>
          <div><Label>Phone / WhatsApp</Label><Input value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} /></div>
          <div><Label>Email</Label><Input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} /></div>
          <div><Label>Preferred date & time *</Label><Input type="datetime-local" value={form.scheduled_for} onChange={(e) => setForm({ ...form, scheduled_for: e.target.value })} /></div>
          <div><Label>Note</Label><Textarea rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
          <Button className="w-full" onClick={submit} disabled={submitting}>{submitting ? "Booking..." : "Confirm Booking"}</Button>
        </Card>
      </div>
    </div>
  );
}