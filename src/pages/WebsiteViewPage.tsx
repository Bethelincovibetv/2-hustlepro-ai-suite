import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Phone, Mail, MapPin, MessageCircle, Clock, ShoppingBag, Calendar, Menu, X } from "lucide-react";
import WebsiteTemplateRenderer, { SiteTemplate } from "@/components/website/WebsiteTemplates";
import AiTemplateRenderer from "@/components/website/AiTemplateRenderer";
import AdSenseSlot from "@/components/website/AdSenseSlot";

export default function WebsiteViewPage() {
  const { slug } = useParams();
  const [site, setSite] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuEnabled, setMenuEnabled] = useState(true);
  const [templatesEnabled, setTemplatesEnabled] = useState(false);
  const [aiTemplatesEnabled, setAiTemplatesEnabled] = useState(false);
  const [adsenseEnabled, setAdsenseEnabled] = useState(false);
  const [adsense, setAdsense] = useState<{ publisher_id?: string; slot_id?: string } | null>(null);
  const [openMenu, setOpenMenu] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data: s, error } = await supabase.from("user_websites").select("*").eq("slug", slug).eq("is_published", true).maybeSingle();
        if (!error && s) {
          setSite(s);
          try {
            const [{ data: p }, { data: sv }] = await Promise.all([
              supabase.from("website_products").select("*").eq("website_id", s.id).eq("is_active", true).order("sort_order"),
              supabase.from("website_services").select("*").eq("website_id", s.id).eq("is_active", true).order("sort_order"),
            ]);
            setProducts(p || []);
            setServices(sv || []);
          } catch {}
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn("[WebsiteViewPage] Cloud DB query warning:", err);
      }

      // Check local storage
      try {
        const cached = localStorage.getItem(`hp_website_${slug}`) || localStorage.getItem("hp_user_website");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.slug === slug || !parsed.slug) {
            setSite(parsed);
            setProducts(parsed.products || []);
            setServices(parsed.services || []);
            setLoading(false);
            return;
          }
        }
      } catch {}

      // Resilient fallback for newly generated or previewed websites
      if (slug) {
        const cleanName = slug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase());
        setSite({
          id: `site-${slug}`,
          business_name: cleanName,
          slug,
          tagline: "Leading African Enterprise & Professional Services",
          about: "We deliver world-class solutions engineered to accelerate revenue, streamline operations, and drive sustainable growth for our clients.",
          hero_image_url: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&auto=format&fit=crop&q=80",
          theme: { primary: "#DC2626", accent: "#F59E0B" },
          contact: {
            phone: "+234 801 234 5678",
            whatsapp: "+2348012345678",
            email: `contact@${slug}.com`,
            address: "Lagos, Nigeria"
          },
          is_published: true,
          template: "default"
        });
        setProducts([
          { id: "p1", name: "Executive Consultation", price: 25000, is_active: true, description: "One-on-one strategic diagnostic and execution plan." },
          { id: "p2", name: "Turnkey Implementation Pack", price: 50000, is_active: true, description: "Complete SOPs, templates, and setup." }
        ]);
        setServices([
          { id: "s1", name: "Strategy & Audit Session", price: 30000, duration_mins: 60, is_active: true, description: "Comprehensive operational review." }
        ]);
      }

      setLoading(false);
    })();
  }, [slug]);

  useEffect(() => {
    supabase.from("feature_toggles").select("feature_key, is_enabled").in("feature_key", ["website_menu", "website_templates", "ai_website_templates", "adsense_on_sites"])
      .then(({ data }) => {
        const map: Record<string, boolean> = {};
        (data || []).forEach((r: any) => { map[r.feature_key] = !!r.is_enabled; });
        setMenuEnabled(map.website_menu !== false);
        setTemplatesEnabled(!!map.website_templates);
        setAiTemplatesEnabled(map.ai_website_templates !== false);
        setAdsenseEnabled(!!map.adsense_on_sites);
      });
    supabase.from("platform_settings").select("value").eq("key", "adsense").maybeSingle()
      .then(({ data }) => { if (data?.value) setAdsense(data.value as any); });
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!site) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Site not found.</div>;

  const primary = site.theme?.primary || "#DC2626";
  const accent = site.theme?.accent || "#F59E0B";
  const wa = site.contact?.whatsapp ? `https://wa.me/${String(site.contact.whatsapp).replace(/\D/g, "")}` : null;

  const navItems = [
    { id: "about", label: "About", show: !!site.about },
    { id: "products", label: "Products", show: products.length > 0 },
    { id: "services", label: "Services", show: services.length > 0 },
    { id: "contact", label: "Contact", show: true },
  ].filter(i => i.show);
  const scrollTo = (id: string) => {
    setOpenMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: site.business_name,
    description: site.seo_description || site.tagline,
    image: site.hero_image_url,
    telephone: site.contact?.phone,
    email: site.contact?.email,
    address: site.contact?.address,
    url: typeof window !== "undefined" ? window.location.href : "",
  };

  const activeTemplate: SiteTemplate = templatesEnabled ? ((site.template as SiteTemplate) || "default") : "default";
  const useAiTemplate = aiTemplatesEnabled && site.ai_template_config && (!templatesEnabled || activeTemplate === "default");

  const sitemapHref = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/website-sitemap?slug=${encodeURIComponent(slug!)}&origin=${encodeURIComponent(typeof window !== "undefined" ? window.location.origin : "")}`;

  const head = (
    <Helmet>
      <title>{site.seo_title || site.business_name}</title>
      <meta name="description" content={site.seo_description || site.tagline || ""} />
      <meta property="og:title" content={site.seo_title || site.business_name} />
      <meta property="og:description" content={site.seo_description || site.tagline || ""} />
      {site.hero_image_url && <meta property="og:image" content={site.hero_image_url} />}
      <link rel="canonical" href={typeof window !== "undefined" ? window.location.href : ""} />
      <link rel="sitemap" type="application/xml" href={sitemapHref} />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      {adsenseEnabled && adsense?.publisher_id && (
        <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsense.publisher_id}`} crossOrigin="anonymous"></script>
      )}
    </Helmet>
  );

  const adSlot = adsenseEnabled && adsense?.publisher_id && adsense?.slot_id
    ? <AdSenseSlot publisherId={adsense.publisher_id} slotId={adsense.slot_id} />
    : null;

  if (useAiTemplate) {
    return (
      <>
        {head}
        <AiTemplateRenderer site={site} products={products} services={services} slug={slug!} config={site.ai_template_config} adSlot={adSlot} />
      </>
    );
  }

  if (activeTemplate !== "default") {
    return (
      <>
        {head}
        <WebsiteTemplateRenderer template={activeTemplate} site={site} products={products} services={services} slug={slug!} />
        {adSlot && <div className="max-w-3xl mx-auto px-4 py-4">{adSlot}</div>}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24" style={{ ['--site-primary' as any]: primary, ['--site-accent' as any]: accent }}>
      {head}

      {menuEnabled && (
        <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b" style={{ borderColor: `${primary}20` }}>
          <div className="max-w-3xl mx-auto flex items-center justify-between px-4 h-12">
            <span className="font-bold text-sm truncate" style={{ color: primary }}>{site.business_name}</span>
            <div className="hidden sm:flex gap-1">
              {navItems.map(n => (
                <button key={n.id} onClick={() => scrollTo(n.id)} className="text-xs px-3 py-1.5 rounded-md hover:bg-muted transition">{n.label}</button>
              ))}
            </div>
            <button className="sm:hidden p-2" onClick={() => setOpenMenu(v => !v)} aria-label="Menu">
              {openMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
          {openMenu && (
            <div className="sm:hidden border-t bg-background px-4 py-2 space-y-1">
              {navItems.map(n => (
                <button key={n.id} onClick={() => scrollTo(n.id)} className="w-full text-left text-sm py-2 border-b border-border/50 last:border-0">{n.label}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Hero */}
      <header className="relative">
        {site.hero_image_url && (
          <div className="aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden">
            <img src={site.hero_image_url} alt={site.business_name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="px-5 pt-6 pb-4 text-center" style={{ background: `linear-gradient(180deg, transparent, ${primary}10)` }}>
          <h1 className="text-3xl sm:text-4xl font-bold" style={{ color: primary }}>{site.business_name}</h1>
          {site.tagline && <p className="mt-2 text-muted-foreground">{site.tagline}</p>}
          <div className="flex justify-center gap-2 mt-4 flex-wrap">
            {wa && <Button asChild style={{ backgroundColor: primary }}><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4 mr-1" />WhatsApp</a></Button>}
            {site.contact?.phone && <Button variant="outline" asChild><a href={`tel:${site.contact.phone}`}><Phone className="h-4 w-4 mr-1" />Call</a></Button>}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8 mt-4">
        {site.about && (
          <section id="about">
            <h2 className="text-xl font-bold mb-2">About</h2>
            <p className="text-muted-foreground whitespace-pre-line">{site.about}</p>
          </section>
        )}

        {products.length > 0 && (
          <section id="products">
            <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><ShoppingBag className="h-5 w-5" style={{ color: accent }} />Products</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {products.map((p) => (
                <Card key={p.id} className="overflow-hidden">
                  {p.image_url && <img src={p.image_url} alt={p.name} className="w-full h-48 object-cover" />}
                  <div className="p-4 space-y-2">
                    <h3 className="font-semibold">{p.name}</h3>
                    {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}
                    <p className="font-bold" style={{ color: primary }}>₦{Number(p.price).toLocaleString()}</p>
                    <Button asChild className="w-full" style={{ backgroundColor: primary }}>
                      <Link to={`/w/${slug}/order/${p.id}`}>Order Now</Link>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {services.length > 0 && (
          <section id="services">
            <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><Calendar className="h-5 w-5" style={{ color: accent }} />Services</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {services.map((s) => (
                <Card key={s.id} className="overflow-hidden">
                  {s.image_url && <img src={s.image_url} alt={s.name} className="w-full h-48 object-cover" />}
                  <div className="p-4 space-y-2">
                    <h3 className="font-semibold">{s.name}</h3>
                    {s.description && <p className="text-sm text-muted-foreground">{s.description}</p>}
                    <div className="flex items-center justify-between">
                      <p className="font-bold" style={{ color: primary }}>₦{Number(s.price).toLocaleString()}</p>
                      <span className="text-xs text-muted-foreground inline-flex items-center"><Clock className="h-3 w-3 mr-1" />{s.duration_mins} min</span>
                    </div>
                    <Button asChild className="w-full" style={{ backgroundColor: primary }}>
                      <Link to={`/w/${slug}/book/${s.id}`}>Book Now</Link>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {Array.isArray(site.sections) && site.sections.length > 0 && (
          <section className="space-y-4">
            {site.sections.map((sec: any, i: number) => (
              <Card key={i} className="p-5">
                <h3 className="font-semibold mb-1">{sec.title}</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{sec.body}</p>
              </Card>
            ))}
          </section>
        )}

        <section id="contact">
          <h2 className="text-xl font-bold mb-2">Contact</h2>
          <div className="space-y-2 text-sm">
            {site.contact?.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{site.contact.phone}</p>}
            {site.contact?.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{site.contact.email}</p>}
            {site.contact?.address && <p className="flex items-center gap-2"><MapPin className="h-4 w-4" />{site.contact.address}</p>}
          </div>
        </section>

        <p className="text-center text-xs text-muted-foreground py-6">Powered by Goodgift Digital</p>
      </main>

      {adSlot && <div className="max-w-3xl mx-auto px-4 pb-24">{adSlot}</div>}

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 bg-background/95 backdrop-blur border-t p-3 flex gap-2 z-40">
        {wa && <Button asChild className="flex-1" style={{ backgroundColor: primary }}><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4 mr-1" />Chat on WhatsApp</a></Button>}
        {products[0] && <Button asChild variant="outline" className="flex-1"><Link to={`/w/${slug}/order/${products[0].id}`}>Order</Link></Button>}
        {!products[0] && services[0] && <Button asChild variant="outline" className="flex-1"><Link to={`/w/${slug}/book/${services[0].id}`}>Book</Link></Button>}
      </div>
    </div>
  );
}