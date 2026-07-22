import { useEffect, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, MapPin, MessageCircle, Mail, Phone, Building2, Loader2, Handshake, Package, Wrench } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface Listing {
  id: string; business_name: string; category: string; description: string | null;
  location: string | null; contact_whatsapp: string | null; contact_email: string | null;
  contact_phone: string | null; image_url: string | null; gallery_images: string[] | null;
  seo_title: string | null; seo_description: string | null; slug: string | null;
  user_id: string;
}

// Category compatibility — same category rarely collaborates; these pairs do.
const COMPLEMENTARY: Record<string, string[]> = {
  "Technology": ["Media", "Services", "Finance", "Education"],
  "Food & Beverage": ["Media", "Services", "Real Estate"],
  "Fashion": ["Media", "Health", "Services"],
  "Health": ["Fashion", "Food & Beverage", "Education"],
  "Education": ["Technology", "Media", "Health"],
  "Finance": ["Real Estate", "Technology", "Services"],
  "Real Estate": ["Finance", "Services", "Media"],
  "Media": ["Technology", "Fashion", "Food & Beverage", "Real Estate"],
  "Services": ["Technology", "Finance", "Real Estate"],
  "General": ["Media", "Services", "Technology"],
};

export default function BusinessDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<Listing[]>([]);
  const [collabEnabled, setCollabEnabled] = useState(true);

  useEffect(() => {
    if (!slug) return;
    supabase.from("business_listings").select("*").eq("slug", slug).eq("is_approved", true).eq("is_active", true).maybeSingle()
      .then(({ data }) => {
        if (!data) setNotFound(true);
        else setListing(data as any);
        setLoading(false);
      });
  }, [slug]);

  useEffect(() => {
    if (!listing) return;
    // Owner's products/services from their website (if any)
    supabase.from("user_websites").select("id").eq("user_id", listing.user_id).eq("is_published", true).maybeSingle()
      .then(async ({ data: site }) => {
        if (!site) return;
        const [{ data: prods }, { data: svcs }] = await Promise.all([
          supabase.from("website_products").select("*").eq("website_id", site.id).eq("is_active", true).limit(6),
          supabase.from("website_services").select("*").eq("website_id", site.id).eq("is_active", true).limit(6),
        ]);
        setProducts(prods || []);
        setServices(svcs || []);
      });

    // Collab toggle + suggestions
    supabase.from("feature_toggles").select("is_enabled").eq("feature_key", "business_collab").maybeSingle()
      .then(({ data }) => setCollabEnabled(data?.is_enabled !== false));

    const compat = COMPLEMENTARY[listing.category] || [];
    if (compat.length > 0) {
      let q = supabase.from("business_listings").select("*")
        .eq("is_approved", true).eq("is_active", true)
        .neq("id", listing.id)
        .in("category", compat)
        .limit(6);
      if (listing.location) q = q.ilike("location", `%${listing.location.split(",")[0].trim()}%`);
      q.then(({ data }) => setSuggestions((data as any) || []));
    }
  }, [listing]);

  if (loading) return <AppLayout><div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div></AppLayout>;
  if (notFound || !listing) return <Navigate to="/businesses" replace />;

  const title = listing.seo_title || `${listing.business_name} — ${listing.category} | HustlePro Directory`;
  const desc = listing.seo_description || listing.description?.slice(0, 155) || `${listing.business_name} listed in ${listing.category} on HustlePro AI Business Directory.`;
  const url = typeof window !== "undefined" ? window.location.href : "";
  const image = listing.image_url || "";
  const isOwner = user?.id === listing.user_id;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: listing.business_name,
    description: listing.description || desc,
    image: image || undefined,
    url,
    telephone: listing.contact_phone || undefined,
    email: listing.contact_email || undefined,
    address: listing.location ? { "@type": "PostalAddress", addressLocality: listing.location } : undefined,
  };
  const gallery = (listing.gallery_images && listing.gallery_images.length > 0)
    ? listing.gallery_images
    : (listing.image_url ? [listing.image_url] : []);

  return (
    <AppLayout>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        {image && <meta property="og:image" content={image} />}
        <meta property="og:type" content="business.business" />
        <meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <div className="container max-w-3xl py-6">
        <Link to="/businesses" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4" /> Back to Directory
        </Link>

        <article>
          <header className="mb-5">
            <Badge variant="secondary" className="mb-2">{listing.category}</Badge>
            <h1 className="text-2xl sm:text-3xl font-display font-bold leading-tight">{listing.business_name}</h1>
            {listing.location && (
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-2">
                <MapPin className="h-4 w-4" /> {listing.location}
              </p>
            )}
          </header>

          {gallery.length > 0 && (
            <div className="space-y-3 mb-6">
              <Card className="overflow-hidden">
                <div className="bg-muted flex items-center justify-center">
                  <img src={gallery[0]} alt={listing.business_name} className="w-full h-auto max-h-[480px] object-contain" />
                </div>
              </Card>
              {gallery.length > 1 && (
                <div className="grid grid-cols-3 gap-2">
                  {gallery.slice(1).map((g, i) => (
                    <img key={i} src={g} alt={`${listing.business_name} photo ${i + 2}`} loading="lazy" className="w-full h-24 object-cover rounded-md border border-border" />
                  ))}
                </div>
              )}
            </div>
          )}

          {listing.description && (
            <Card className="mb-5">
              <CardContent className="pt-5">
                <h2 className="font-display font-semibold mb-2">About</h2>
                <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">{listing.description}</p>
              </CardContent>
            </Card>
          )}

          {(products.length > 0 || services.length > 0) && (
            <Card className="mb-5">
              <CardContent className="pt-5 space-y-4">
                <h2 className="font-display font-semibold">Products & Services</h2>
                {products.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1 mb-2"><Package className="h-3 w-3" /> Products</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {products.map((p) => (
                        <div key={p.id} className="rounded-lg border border-border overflow-hidden">
                          {p.image_url && <img src={p.image_url} alt={p.name} loading="lazy" className="w-full h-24 object-cover" />}
                          <div className="p-2">
                            <p className="text-xs font-semibold line-clamp-1">{p.name}</p>
                            {p.price != null && <p className="text-[11px] text-primary font-bold">₦{Number(p.price).toLocaleString()}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {services.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1 mb-2"><Wrench className="h-3 w-3" /> Services</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {services.map((s) => (
                        <div key={s.id} className="rounded-lg border border-border p-2.5">
                          <p className="text-xs font-semibold line-clamp-1">{s.name}</p>
                          {s.description && <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{s.description}</p>}
                          {s.price != null && <p className="text-[11px] text-primary font-bold mt-1">₦{Number(s.price).toLocaleString()}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="pt-5 space-y-2">
              <h2 className="font-display font-semibold mb-1">Contact</h2>
              {user && !isOwner && collabEnabled && (
                <Link to={`/chat?to=${listing.user_id}`}>
                  <Button variant="hero" className="w-full justify-start">
                    <Handshake className="h-4 w-4 mr-2" /> Start B2B Chat
                  </Button>
                </Link>
              )}
              {listing.contact_whatsapp && (
                <a href={`https://wa.me/${listing.contact_whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="w-full justify-start"><MessageCircle className="h-4 w-4 mr-2" /> WhatsApp: {listing.contact_whatsapp}</Button>
                </a>
              )}
              {listing.contact_email && (
                <a href={`mailto:${listing.contact_email}`}>
                  <Button variant="outline" className="w-full justify-start"><Mail className="h-4 w-4 mr-2" /> {listing.contact_email}</Button>
                </a>
              )}
              {listing.contact_phone && (
                <a href={`tel:${listing.contact_phone}`}>
                  <Button variant="outline" className="w-full justify-start"><Phone className="h-4 w-4 mr-2" /> {listing.contact_phone}</Button>
                </a>
              )}
              {!listing.contact_whatsapp && !listing.contact_email && !listing.contact_phone && (
                <p className="text-sm text-muted-foreground flex items-center gap-2"><Building2 className="h-4 w-4" /> No contact info shared</p>
              )}
            </CardContent>
          </Card>

          {collabEnabled && suggestions.length > 0 && (
            <Card className="mt-5">
              <CardContent className="pt-5">
                <div className="flex items-center gap-2 mb-1">
                  <Handshake className="h-4 w-4 text-primary" />
                  <h2 className="font-display font-semibold">Suggested Collaborators</h2>
                </div>
                <p className="text-xs text-muted-foreground mb-3">Businesses that complement {listing.business_name} — reach out to partner up.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {suggestions.map((s) => (
                    <Link key={s.id} to={`/businesses/${s.slug || s.id}`} className="flex items-center gap-3 rounded-lg border border-border p-2.5 hover:bg-muted/50 transition">
                      {s.image_url ? (
                        <img src={s.image_url} alt={s.business_name} loading="lazy" className="h-12 w-12 rounded-md object-cover shrink-0" />
                      ) : (
                        <div className="h-12 w-12 rounded-md bg-muted flex items-center justify-center shrink-0"><Building2 className="h-5 w-5 text-muted-foreground" /></div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{s.business_name}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{s.category}{s.location ? ` · ${s.location}` : ""}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </article>
      </div>
    </AppLayout>
  );
}
