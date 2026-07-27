import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, MessageCircle, ArrowRight } from "lucide-react";
import { ReactNode } from "react";

// Renders a bespoke website template built by the AI template generator.
// The AI returns colors, fonts, layout hints, and section order which we
// apply as inline styles / conditional layouts so every business gets a
// distinctive site without needing a hand-coded template.

export interface AiTemplateConfig {
  style_name: string;
  palette: { bg: string; surface: string; text: string; muted: string; primary: string; accent: string };
  fonts: { heading: string; body: string };
  hero_style: "split" | "centered" | "fullbleed" | "minimal";
  section_order: ("about" | "products" | "services" | "contact")[];
  animation: "fade" | "slide" | "scale" | "none";
  tagline_prefix?: string;
  cta_label: string;
}

interface Props {
  site: any;
  products: any[];
  services: any[];
  slug: string;
  config: AiTemplateConfig;
  adSlot?: ReactNode;
}

function money(n: number) { return `₦${Number(n || 0).toLocaleString()}`; }

const anim = (kind: AiTemplateConfig["animation"]) => {
  switch (kind) {
    case "slide": return { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 } };
    case "scale": return { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 } };
    case "fade": return { initial: { opacity: 0 }, animate: { opacity: 1 } };
    default: return { initial: false as const, animate: false as const };
  }
};

export default function AiTemplateRenderer({ site, products, services, slug, config, adSlot }: Props) {
  const p = config.palette;
  const wa = site.contact?.whatsapp ? `https://wa.me/${String(site.contact.whatsapp).replace(/\D/g, "")}` : null;
  const a = anim(config.animation);

  const Hero = () => {
    const content = (
      <>
        {config.tagline_prefix && (
          <p className="uppercase tracking-[0.3em] text-xs mb-3" style={{ color: p.accent }}>{config.tagline_prefix}</p>
        )}
        <h1 className={`text-4xl sm:text-6xl font-bold ${config.fonts.heading}`} style={{ color: p.text }}>
          {site.business_name}
        </h1>
        {site.tagline && <p className="mt-4 text-lg opacity-80 max-w-xl" style={{ color: p.muted }}>{site.tagline}</p>}
        <div className="mt-6 flex gap-3 flex-wrap">
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="px-6 py-3 rounded-lg font-semibold inline-flex items-center gap-2" style={{ background: p.primary, color: p.bg }}>
              {config.cta_label || "Chat on WhatsApp"} <ArrowRight className="h-4 w-4" />
            </a>
          )}
          {site.contact?.phone && (
            <a href={`tel:${site.contact.phone}`} className="px-6 py-3 rounded-lg font-semibold border inline-flex items-center gap-2" style={{ borderColor: p.primary, color: p.primary }}>
              <Phone className="h-4 w-4" /> Call
            </a>
          )}
        </div>
      </>
    );

    if (config.hero_style === "split" && site.hero_image_url) {
      return (
        <header className="grid md:grid-cols-2 gap-8 items-center px-6 py-16 max-w-6xl mx-auto">
          <motion.div {...a} transition={{ duration: 0.6 }}>{content}</motion.div>
          <motion.img {...a} transition={{ duration: 0.7, delay: 0.1 }} src={site.hero_image_url} alt={site.business_name} className="w-full aspect-[4/3] object-cover rounded-2xl" />
        </header>
      );
    }
    if (config.hero_style === "fullbleed" && site.hero_image_url) {
      return (
        <header className="relative overflow-hidden">
          <img src={site.hero_image_url} alt={site.business_name} className="w-full aspect-[16/9] object-cover" />
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent, ${p.bg}f0)` }} />
          <motion.div {...a} transition={{ duration: 0.7 }} className="relative -mt-40 pb-16 px-6 max-w-4xl mx-auto text-center">
            {content}
          </motion.div>
        </header>
      );
    }
    if (config.hero_style === "minimal") {
      return (
        <header className="px-6 py-20 max-w-3xl mx-auto">
          <motion.div {...a} transition={{ duration: 0.6 }}>{content}</motion.div>
        </header>
      );
    }
    return (
      <header className="px-6 py-16 max-w-4xl mx-auto text-center">
        <motion.div {...a} transition={{ duration: 0.6 }}>{content}</motion.div>
        {site.hero_image_url && (
          <motion.img {...a} transition={{ duration: 0.7, delay: 0.15 }} src={site.hero_image_url} alt={site.business_name} className="mt-10 w-full rounded-2xl object-cover max-h-96" />
        )}
      </header>
    );
  };

  const About = () => site.about ? (
    <section id="about" className="px-6 py-12 max-w-3xl mx-auto">
      <h2 className={`text-2xl sm:text-3xl mb-4 ${config.fonts.heading}`} style={{ color: p.text }}>About us</h2>
      <p className="whitespace-pre-line leading-relaxed" style={{ color: p.muted }}>{site.about}</p>
    </section>
  ) : null;

  const Products = () => products.length ? (
    <section id="products" className="px-6 py-12 max-w-6xl mx-auto">
      <h2 className={`text-2xl sm:text-3xl mb-6 ${config.fonts.heading}`} style={{ color: p.text }}>Products</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {products.map((prod, i) => (
          <motion.div key={prod.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="rounded-2xl overflow-hidden border" style={{ background: p.surface, borderColor: `${p.primary}20` }}>
            {prod.image_url && <img src={prod.image_url} alt={prod.name} className="w-full h-48 object-cover" />}
            <div className="p-4 space-y-2">
              <h3 className="font-semibold" style={{ color: p.text }}>{prod.name}</h3>
              {prod.description && <p className="text-sm" style={{ color: p.muted }}>{prod.description}</p>}
              <div className="flex items-center justify-between">
                <span className="font-bold" style={{ color: p.primary }}>{money(prod.price)}</span>
                <Link to={`/w/${slug}/order/${prod.id}`} className="text-sm font-medium inline-flex items-center gap-1" style={{ color: p.accent }}>Order <ArrowRight className="h-3 w-3" /></Link>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  ) : null;

  const Services = () => services.length ? (
    <section id="services" className="px-6 py-12 max-w-6xl mx-auto">
      <h2 className={`text-2xl sm:text-3xl mb-6 ${config.fonts.heading}`} style={{ color: p.text }}>Services</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {services.map((s) => (
          <div key={s.id} className="p-5 rounded-2xl border" style={{ background: p.surface, borderColor: `${p.primary}20` }}>
            <h3 className="font-semibold" style={{ color: p.text }}>{s.name}</h3>
            {s.description && <p className="text-sm mt-1" style={{ color: p.muted }}>{s.description}</p>}
            <div className="flex items-center justify-between mt-3">
              <span className="font-semibold" style={{ color: p.primary }}>{money(s.price)} · {s.duration_mins}m</span>
              <Link to={`/w/${slug}/book/${s.id}`} className="text-sm font-medium" style={{ color: p.accent }}>Book →</Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  ) : null;

  const Contact = () => (
    <section id="contact" className="px-6 py-12 max-w-3xl mx-auto">
      <h2 className={`text-2xl sm:text-3xl mb-4 ${config.fonts.heading}`} style={{ color: p.text }}>Contact</h2>
      <div className="space-y-2 text-sm" style={{ color: p.muted }}>
        {site.contact?.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" style={{ color: p.primary }} />{site.contact.phone}</p>}
        {site.contact?.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" style={{ color: p.primary }} />{site.contact.email}</p>}
        {site.contact?.address && <p className="flex items-center gap-2"><MapPin className="h-4 w-4" style={{ color: p.primary }} />{site.contact.address}</p>}
      </div>
    </section>
  );

  const sectionMap: Record<string, JSX.Element | null> = {
    about: <About key="about" />,
    products: <Products key="products" />,
    services: <Services key="services" />,
    contact: <Contact key="contact" />,
  };

  const order = config.section_order?.length ? config.section_order : ["about", "products", "services", "contact"];

  return (
    <div className={config.fonts.body + " pb-24"} style={{ background: p.bg, color: p.text, minHeight: "100vh" }}>
      <Hero />
      {order.map(k => sectionMap[k])}
      {adSlot && <div className="max-w-3xl mx-auto px-6">{adSlot}</div>}
      <p className="text-center text-xs opacity-60 py-6" style={{ color: p.muted }}>
        Powered by Goodgift Digital · <span className="opacity-70">{config.style_name}</span>
      </p>
      {wa && (
        <div className="fixed bottom-0 inset-x-0 backdrop-blur border-t p-3 z-40" style={{ background: `${p.bg}dd`, borderColor: `${p.primary}30` }}>
          <a href={wa} target="_blank" rel="noreferrer" className="block text-center py-3 rounded-lg font-semibold" style={{ background: p.primary, color: p.bg }}>
            <MessageCircle className="h-4 w-4 inline mr-2" /> Chat on WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}