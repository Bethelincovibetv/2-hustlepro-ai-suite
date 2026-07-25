import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Phone, Mail, MapPin, MessageCircle, Clock, ShoppingBag, Calendar, Star, Sparkles, ArrowRight } from "lucide-react";

export type SiteTemplate = "default" | "luxe" | "foodie" | "techstartup" | "creative" | "boutique";

export const TEMPLATE_OPTIONS: { value: SiteTemplate; label: string; industry: string; description: string }[] = [
  { value: "default",     label: "Classic",        industry: "Any business",        description: "Clean, versatile layout — the current default style." },
  { value: "luxe",        label: "Luxe",           industry: "Beauty, spa, wellness", description: "Elegant serif type, gold accents, soft fade animations." },
  { value: "foodie",      label: "Foodie",         industry: "Restaurants, catering", description: "Warm palette, big menu cards, slide-in animations." },
  { value: "techstartup", label: "Tech Startup",   industry: "SaaS, agencies",       description: "Dark hero, gradient accents, glassmorphism cards." },
  { value: "creative",    label: "Creative Studio",industry: "Design, media, portfolios", description: "Bold display type, asymmetric layout, marquee bar." },
  { value: "boutique",    label: "Boutique",       industry: "Fashion, accessories", description: "Editorial grid, minimal palette, hover reveals." },
];

interface Props {
  site: any;
  products: any[];
  services: any[];
  slug: string;
}

function waLink(site: any) {
  const wa = site.contact?.whatsapp;
  return wa ? `https://wa.me/${String(wa).replace(/\D/g, "")}` : null;
}

function money(n: number) { return `₦${Number(n || 0).toLocaleString()}`; }

// ============ LUXE ============
function LuxeTemplate({ site, products, services, slug }: Props) {
  const wa = waLink(site);
  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#1a1a1a] font-serif pb-24">
      <header className="relative overflow-hidden">
        {site.hero_image_url && (
          <div className="aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden">
            <motion.img initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 1.6 }} src={site.hero_image_url} alt={site.business_name} className="w-full h-full object-cover" />
          </div>
        )}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.2 }} className="text-center px-6 py-10 border-b" style={{ borderColor: "#d4af37" }}>
          <p className="tracking-[0.4em] text-xs uppercase mb-3" style={{ color: "#d4af37" }}>Est. Premium Experience</p>
          <h1 className="text-4xl sm:text-6xl font-light tracking-wide">{site.business_name}</h1>
          {site.tagline && <p className="mt-4 italic text-lg opacity-80">{site.tagline}</p>}
          <div className="mt-6 flex justify-center gap-3">
            {wa && <a href={wa} target="_blank" rel="noreferrer" className="px-6 py-3 border tracking-widest text-xs uppercase hover:bg-black hover:text-white transition" style={{ borderColor: "#1a1a1a" }}>Book on WhatsApp</a>}
          </div>
        </motion.div>
      </header>

      <main className="max-w-4xl mx-auto px-6 space-y-16 mt-14">
        {site.about && (
          <motion.section id="about" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="text-center">
            <p className="tracking-[0.3em] text-xs uppercase mb-3" style={{ color: "#d4af37" }}>Our Story</p>
            <p className="text-xl leading-relaxed max-w-2xl mx-auto whitespace-pre-line opacity-90">{site.about}</p>
          </motion.section>
        )}

        {products.length > 0 && (
          <section id="products">
            <h2 className="text-center text-3xl font-light mb-8">The Collection</h2>
            <div className="grid sm:grid-cols-2 gap-8">
              {products.map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.08 }}>
                  {p.image_url && <div className="overflow-hidden mb-4"><img src={p.image_url} alt={p.name} className="w-full h-72 object-cover hover:scale-105 transition duration-700" /></div>}
                  <h3 className="text-xl">{p.name}</h3>
                  {p.description && <p className="text-sm opacity-70 mt-1">{p.description}</p>}
                  <p className="mt-2 tracking-widest" style={{ color: "#d4af37" }}>{money(p.price)}</p>
                  <Link to={`/w/${slug}/order/${p.id}`} className="inline-block mt-3 border-b tracking-widest text-xs uppercase pb-1 hover:opacity-60" style={{ borderColor: "#1a1a1a" }}>Reserve →</Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {services.length > 0 && (
          <section id="services">
            <h2 className="text-center text-3xl font-light mb-8">Services</h2>
            <div className="grid sm:grid-cols-2 gap-6">
              {services.map((s, i) => (
                <motion.div key={s.id} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.08 }} className="border p-6 hover:shadow-lg transition" style={{ borderColor: "#e5d9c1" }}>
                  <h3 className="text-lg">{s.name}</h3>
                  {s.description && <p className="text-sm opacity-70 mt-1">{s.description}</p>}
                  <div className="flex items-center justify-between mt-3">
                    <span style={{ color: "#d4af37" }}>{money(s.price)}</span>
                    <span className="text-xs opacity-60">{s.duration_mins} mins</span>
                  </div>
                  <Link to={`/w/${slug}/book/${s.id}`} className="inline-block mt-3 border-b text-xs uppercase tracking-widest pb-1" style={{ borderColor: "#1a1a1a" }}>Book →</Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        <section id="contact" className="text-center border-t pt-10" style={{ borderColor: "#d4af37" }}>
          <p className="tracking-[0.3em] text-xs uppercase mb-3" style={{ color: "#d4af37" }}>Visit Us</p>
          <div className="space-y-2 text-sm opacity-80">
            {site.contact?.phone && <p>{site.contact.phone}</p>}
            {site.contact?.email && <p>{site.contact.email}</p>}
            {site.contact?.address && <p>{site.contact.address}</p>}
          </div>
        </section>
        <p className="text-center text-xs opacity-60 py-6">Powered by Goodgift Digital</p>
      </main>

      {wa && <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t p-3 z-40"><a href={wa} target="_blank" rel="noreferrer" className="block text-center py-3 bg-black text-white tracking-widest text-xs uppercase">Chat on WhatsApp</a></div>}
    </div>
  );
}

// ============ FOODIE ============
function FoodieTemplate({ site, products, services, slug }: Props) {
  const wa = waLink(site);
  return (
    <div className="min-h-screen bg-orange-50 text-neutral-900 pb-24">
      <header className="relative overflow-hidden bg-gradient-to-br from-orange-500 to-red-600 text-white">
        {site.hero_image_url && (
          <div className="absolute inset-0 opacity-40">
            <img src={site.hero_image_url} alt={site.business_name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="relative px-6 py-20 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-sm uppercase tracking-widest opacity-90">🍽️ Fresh & Delicious</p>
            <h1 className="mt-3 text-5xl sm:text-7xl font-black drop-shadow-lg">{site.business_name}</h1>
            {site.tagline && <p className="mt-4 text-xl opacity-95 max-w-xl mx-auto">{site.tagline}</p>}
            <div className="mt-6 flex justify-center gap-3 flex-wrap">
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="px-6 py-3 rounded-full bg-white text-orange-600 font-bold shadow-lg hover:scale-105 transition">Order via WhatsApp</a>}
              {site.contact?.phone && <a href={`tel:${site.contact.phone}`} className="px-6 py-3 rounded-full bg-black/30 backdrop-blur font-bold border border-white/40">Call Now</a>}
            </div>
          </motion.div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 space-y-14 mt-10">
        {site.about && (
          <motion.section id="about" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="bg-white p-6 rounded-3xl shadow-xl">
            <h2 className="text-3xl font-black text-orange-600 mb-2">Our Story</h2>
            <p className="whitespace-pre-line text-lg">{site.about}</p>
          </motion.section>
        )}

        {products.length > 0 && (
          <section id="products">
            <h2 className="text-4xl font-black text-center mb-6">🥘 The Menu</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="bg-white rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-1 transition">
                  {p.image_url && <img src={p.image_url} alt={p.name} className="w-full h-56 object-cover" />}
                  <div className="p-5">
                    <h3 className="text-xl font-bold">{p.name}</h3>
                    {p.description && <p className="text-sm text-neutral-600 mt-1">{p.description}</p>}
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-2xl font-black text-orange-600">{money(p.price)}</span>
                      <Button asChild size="sm" className="bg-orange-600 hover:bg-orange-700 rounded-full"><Link to={`/w/${slug}/order/${p.id}`}>Order</Link></Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {services.length > 0 && (
          <section id="services">
            <h2 className="text-3xl font-black text-center mb-6">Catering & Services</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {services.map((s) => (
                <div key={s.id} className="bg-white rounded-3xl p-5 shadow-lg">
                  <h3 className="font-bold text-lg">{s.name}</h3>
                  {s.description && <p className="text-sm text-neutral-600 mt-1">{s.description}</p>}
                  <div className="flex justify-between items-center mt-3">
                    <span className="font-black text-orange-600">{money(s.price)} · {s.duration_mins}m</span>
                    <Button asChild size="sm" className="bg-orange-600 hover:bg-orange-700 rounded-full"><Link to={`/w/${slug}/book/${s.id}`}>Book</Link></Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="contact" className="bg-white p-6 rounded-3xl shadow-lg">
          <h2 className="text-2xl font-black mb-3">Find Us</h2>
          <div className="space-y-2 text-sm">
            {site.contact?.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-orange-600" />{site.contact.phone}</p>}
            {site.contact?.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-orange-600" />{site.contact.email}</p>}
            {site.contact?.address && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-orange-600" />{site.contact.address}</p>}
          </div>
        </section>
        <p className="text-center text-xs text-neutral-500 py-6">Powered by Goodgift Digital</p>
      </main>

      {wa && <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t p-3 z-40"><a href={wa} target="_blank" rel="noreferrer" className="block text-center py-3 bg-orange-600 text-white rounded-full font-bold">🍽️ Order via WhatsApp</a></div>}
    </div>
  );
}

// ============ TECH STARTUP ============
function TechStartupTemplate({ site, products, services, slug }: Props) {
  const wa = waLink(site);
  const primary = site.theme?.primary || "#6366f1";
  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(circle at 20% 20%, ${primary}, transparent 50%), radial-gradient(circle at 80% 60%, #10b981, transparent 50%)` }} />
        <div className="relative px-6 py-20 max-w-5xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <span className="inline-flex items-center gap-2 px-4 py-1 rounded-full border border-white/10 bg-white/5 text-xs backdrop-blur"><Sparkles className="h-3 w-3" style={{ color: primary }} /> Now shipping</span>
            <h1 className="mt-6 text-4xl sm:text-6xl font-bold tracking-tight bg-gradient-to-br from-white to-white/50 bg-clip-text text-transparent">{site.business_name}</h1>
            {site.tagline && <p className="mt-5 text-lg text-white/70 max-w-2xl mx-auto">{site.tagline}</p>}
            <div className="mt-8 flex justify-center gap-3 flex-wrap">
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="px-6 py-3 rounded-lg font-medium flex items-center gap-2 hover:opacity-90 transition" style={{ background: primary }}>Get Started <ArrowRight className="h-4 w-4" /></a>}
              <a href="#products" className="px-6 py-3 rounded-lg font-medium border border-white/20 hover:bg-white/5 transition">Explore</a>
            </div>
          </motion.div>
          {site.hero_image_url && (
            <motion.img initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3 }} src={site.hero_image_url} alt={site.business_name} className="mt-12 rounded-2xl border border-white/10 shadow-2xl max-w-full mx-auto" />
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 space-y-16 mt-10">
        {site.about && (
          <section id="about" className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold mb-3">Built for outcomes</h2>
            <p className="text-white/70 whitespace-pre-line">{site.about}</p>
          </section>
        )}

        {products.length > 0 && (
          <section id="products">
            <h2 className="text-3xl font-bold text-center mb-8">Products</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-5 hover:border-white/30 transition">
                  {p.image_url && <img src={p.image_url} alt={p.name} className="w-full h-40 object-cover rounded-lg mb-3" />}
                  <h3 className="font-semibold">{p.name}</h3>
                  {p.description && <p className="text-sm text-white/60 mt-1">{p.description}</p>}
                  <div className="flex items-center justify-between mt-4">
                    <span className="font-bold" style={{ color: primary }}>{money(p.price)}</span>
                    <Link to={`/w/${slug}/order/${p.id}`} className="text-sm inline-flex items-center gap-1 hover:underline">Buy <ArrowRight className="h-3 w-3" /></Link>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {services.length > 0 && (
          <section id="services">
            <h2 className="text-3xl font-bold text-center mb-8">Services</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {services.map((s) => (
                <div key={s.id} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <h3 className="font-semibold">{s.name}</h3>
                  {s.description && <p className="text-sm text-white/60 mt-1">{s.description}</p>}
                  <div className="flex items-center justify-between mt-3">
                    <span style={{ color: primary }}>{money(s.price)} · {s.duration_mins}m</span>
                    <Link to={`/w/${slug}/book/${s.id}`} className="text-sm hover:underline">Book →</Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="contact" className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-2xl font-bold mb-3">Contact</h2>
          <div className="space-y-2 text-sm text-white/80">
            {site.contact?.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{site.contact.phone}</p>}
            {site.contact?.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{site.contact.email}</p>}
            {site.contact?.address && <p className="flex items-center gap-2"><MapPin className="h-4 w-4" />{site.contact.address}</p>}
          </div>
        </section>
        <p className="text-center text-xs text-white/50 py-6">Powered by Goodgift Digital</p>
      </main>

      {wa && <div className="fixed bottom-0 inset-x-0 bg-slate-950/95 backdrop-blur border-t border-white/10 p-3 z-40"><a href={wa} target="_blank" rel="noreferrer" className="block text-center py-3 rounded-lg font-medium" style={{ background: primary }}>Chat on WhatsApp</a></div>}
    </div>
  );
}

// ============ CREATIVE ============
function CreativeTemplate({ site, products, services, slug }: Props) {
  const wa = waLink(site);
  const primary = site.theme?.primary || "#000";
  return (
    <div className="min-h-screen bg-[#f5f5f0] text-black pb-24">
      <div className="overflow-hidden bg-black text-white py-2">
        <motion.div className="flex gap-8 whitespace-nowrap text-sm tracking-widest uppercase" animate={{ x: [0, -1000] }} transition={{ duration: 25, repeat: Infinity, ease: "linear" }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="flex items-center gap-8"><Star className="h-3 w-3" /> {site.business_name} · Available for projects · Get in touch</span>
          ))}
        </motion.div>
      </div>

      <header className="px-6 py-16 max-w-6xl mx-auto grid md:grid-cols-2 gap-8 items-center">
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
          <h1 className="text-6xl sm:text-8xl font-black leading-none tracking-tighter">{site.business_name}</h1>
          {site.tagline && <p className="mt-6 text-xl max-w-md">{site.tagline}</p>}
          <div className="mt-6 flex gap-3 flex-wrap">
            {wa && <a href={wa} target="_blank" rel="noreferrer" className="px-6 py-3 bg-black text-white font-bold hover:bg-neutral-800">Start a project →</a>}
          </div>
        </motion.div>
        {site.hero_image_url && (
          <motion.img initial={{ opacity: 0, scale: 0.9, rotate: 3 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9 }} src={site.hero_image_url} alt={site.business_name} className="w-full aspect-square object-cover" />
        )}
      </header>

      <main className="max-w-6xl mx-auto px-6 space-y-16">
        {site.about && (
          <section id="about" className="border-t-2 border-black pt-8">
            <p className="text-xs uppercase tracking-widest mb-3 opacity-60">About</p>
            <p className="text-2xl font-medium whitespace-pre-line max-w-3xl">{site.about}</p>
          </section>
        )}

        {products.length > 0 && (
          <section id="products" className="border-t-2 border-black pt-8">
            <p className="text-xs uppercase tracking-widest mb-6 opacity-60">Products / Work</p>
            <div className="grid sm:grid-cols-2 gap-8">
              {products.map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="group">
                  {p.image_url && <div className="overflow-hidden aspect-[4/3]"><img src={p.image_url} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" /></div>}
                  <div className="flex justify-between items-baseline mt-4">
                    <h3 className="text-2xl font-black">{p.name}</h3>
                    <span style={{ color: primary }} className="font-bold">{money(p.price)}</span>
                  </div>
                  {p.description && <p className="text-sm opacity-70 mt-1">{p.description}</p>}
                  <Link to={`/w/${slug}/order/${p.id}`} className="mt-2 inline-block underline underline-offset-4 text-sm">Enquire →</Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {services.length > 0 && (
          <section id="services" className="border-t-2 border-black pt-8">
            <p className="text-xs uppercase tracking-widest mb-6 opacity-60">Services</p>
            <div className="divide-y-2 divide-black">
              {services.map((s) => (
                <div key={s.id} className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:pl-3 transition-all">
                  <div>
                    <h3 className="text-xl font-black">{s.name}</h3>
                    {s.description && <p className="text-sm opacity-70">{s.description}</p>}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold">{money(s.price)}</span>
                    <Link to={`/w/${slug}/book/${s.id}`} className="px-4 py-2 bg-black text-white text-xs uppercase tracking-widest">Book</Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="contact" className="border-t-2 border-black pt-8">
          <p className="text-xs uppercase tracking-widest mb-3 opacity-60">Contact</p>
          <div className="space-y-1 text-lg">
            {site.contact?.phone && <p>{site.contact.phone}</p>}
            {site.contact?.email && <p>{site.contact.email}</p>}
            {site.contact?.address && <p>{site.contact.address}</p>}
          </div>
        </section>
        <p className="text-center text-xs opacity-60 py-6">Powered by Goodgift Digital</p>
      </main>

      {wa && <div className="fixed bottom-0 inset-x-0 bg-black text-white p-3 z-40"><a href={wa} target="_blank" rel="noreferrer" className="block text-center py-3 uppercase tracking-widest text-sm">Start a project →</a></div>}
    </div>
  );
}

// ============ BOUTIQUE ============
function BoutiqueTemplate({ site, products, services, slug }: Props) {
  const wa = waLink(site);
  return (
    <div className="min-h-screen bg-white text-neutral-900 pb-24">
      <header className="relative">
        {site.hero_image_url && (
          <div className="aspect-[3/2] w-full overflow-hidden">
            <motion.img initial={{ scale: 1.05 }} animate={{ scale: 1 }} transition={{ duration: 1.4 }} src={site.hero_image_url} alt={site.business_name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="text-center py-10 px-6">
          <p className="text-xs tracking-[0.4em] uppercase text-neutral-500">Boutique</p>
          <h1 className="text-4xl sm:text-5xl font-light mt-2 tracking-wide">{site.business_name}</h1>
          {site.tagline && <p className="mt-3 text-neutral-600 max-w-lg mx-auto">{site.tagline}</p>}
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="mt-6 inline-block px-8 py-3 border border-black tracking-[0.2em] text-xs uppercase hover:bg-black hover:text-white transition">Shop on WhatsApp</a>}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
        {site.about && (
          <section id="about" className="text-center max-w-2xl mx-auto">
            <p className="text-xs uppercase tracking-widest text-neutral-500 mb-3">Our Story</p>
            <p className="whitespace-pre-line text-neutral-700">{site.about}</p>
          </section>
        )}

        {products.length > 0 && (
          <section id="products">
            <p className="text-xs uppercase tracking-widest text-neutral-500 mb-6 text-center">The Edit</p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {products.map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="group">
                  {p.image_url ? (
                    <div className="aspect-[3/4] overflow-hidden bg-neutral-100">
                      <img src={p.image_url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                    </div>
                  ) : <div className="aspect-[3/4] bg-neutral-100" />}
                  <h3 className="mt-3 text-sm">{p.name}</h3>
                  <p className="text-sm text-neutral-700">{money(p.price)}</p>
                  <Link to={`/w/${slug}/order/${p.id}`} className="mt-1 inline-block text-xs uppercase tracking-widest border-b border-black pb-0.5">Buy</Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {services.length > 0 && (
          <section id="services">
            <p className="text-xs uppercase tracking-widest text-neutral-500 mb-6 text-center">Services</p>
            <div className="grid sm:grid-cols-2 gap-4">
              {services.map((s) => (
                <div key={s.id} className="border border-neutral-200 p-5 hover:border-black transition">
                  <h3 className="text-sm">{s.name}</h3>
                  {s.description && <p className="text-xs text-neutral-500 mt-1">{s.description}</p>}
                  <div className="flex justify-between items-center mt-3">
                    <span className="text-sm">{money(s.price)} · {s.duration_mins}m</span>
                    <Link to={`/w/${slug}/book/${s.id}`} className="text-xs uppercase tracking-widest border-b border-black pb-0.5">Book</Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="contact" className="text-center border-t border-neutral-200 pt-10">
          <p className="text-xs uppercase tracking-widest text-neutral-500 mb-3">Contact</p>
          <div className="space-y-1 text-sm text-neutral-700">
            {site.contact?.phone && <p>{site.contact.phone}</p>}
            {site.contact?.email && <p>{site.contact.email}</p>}
            {site.contact?.address && <p>{site.contact.address}</p>}
          </div>
        </section>
        <p className="text-center text-xs text-neutral-400 py-6">Powered by Goodgift Digital</p>
      </main>

      {wa && <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t p-3 z-40"><a href={wa} target="_blank" rel="noreferrer" className="block text-center py-3 border border-black uppercase tracking-widest text-xs">Shop on WhatsApp</a></div>}
    </div>
  );
}

export default function WebsiteTemplateRenderer(props: Props & { template: SiteTemplate }) {
  switch (props.template) {
    case "luxe": return <LuxeTemplate {...props} />;
    case "foodie": return <FoodieTemplate {...props} />;
    case "techstartup": return <TechStartupTemplate {...props} />;
    case "creative": return <CreativeTemplate {...props} />;
    case "boutique": return <BoutiqueTemplate {...props} />;
    default: return null;
  }
}