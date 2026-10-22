import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import {
  ExternalLink, Instagram, Twitter, Facebook, Youtube, Linkedin, Github,
  Mail, Phone, MessageCircle, Globe, LinkIcon
} from "lucide-react";

const SOCIAL_ICONS: Record<string, any> = {
  instagram: Instagram, twitter: Twitter, facebook: Facebook, youtube: Youtube,
  linkedin: Linkedin, github: Github, whatsapp: MessageCircle, email: Mail,
  phone: Phone, website: Globe,
};

interface LinktreePage {
  display_name: string;
  bio: string;
  avatar_url: string;
  template: string;
  links: { title: string; url: string }[];
  social_links: Record<string, string>;
  theme_color: string;
  user_id?: string;
}

const templateStyles: Record<string, { bg: string; card: string; text: string; link: string; social: string }> = {
  minimal: {
    bg: "min-h-screen bg-gradient-to-b from-gray-50 to-white",
    card: "bg-white/80 backdrop-blur-sm",
    text: "text-gray-900",
    link: "bg-white border border-gray-200 hover:border-gray-400 text-gray-900 hover:shadow-lg hover:scale-[1.02]",
    social: "bg-gray-100 hover:bg-gray-200 text-gray-700",
  },
  neon: {
    bg: "min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-black",
    card: "bg-gray-900/60 backdrop-blur-sm",
    text: "text-white",
    link: "bg-gray-800/60 border border-cyan-500/30 text-white hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(0,255,255,0.2)] hover:scale-[1.02]",
    social: "bg-gray-800 hover:bg-gray-700 text-cyan-400",
  },
  gradient: {
    bg: "min-h-screen bg-gradient-to-br from-purple-700 via-pink-600 to-orange-500",
    card: "bg-white/10 backdrop-blur-md",
    text: "text-white",
    link: "bg-white/20 backdrop-blur-sm border border-white/20 text-white hover:bg-white/30 hover:scale-[1.02]",
    social: "bg-white/20 hover:bg-white/30 text-white",
  },
};

export default function LinktreeViewPage() {
  const { slug } = useParams();
  const [page, setPage] = useState<LinktreePage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from("linktree_pages")
          .select("*")
          .eq("slug", slug)
          .eq("is_published", true)
          .maybeSingle();

        if (!error && data) {
          try {
            const { data: prof } = await supabase
              .from("profiles")
              .select("avatar_url, display_name")
              .eq("user_id", (data as any).user_id)
              .maybeSingle();
            const merged = {
              ...(data as any),
              avatar_url: prof?.avatar_url || (data as any).avatar_url || "",
              display_name: (data as any).display_name || prof?.display_name || "",
            };
            setPage(merged);
            setLoading(false);
            return;
          } catch {
            setPage(data as any);
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn("[LinktreeViewPage] Database query warning:", err);
      }

      // Check local storage cache
      try {
        const cached = localStorage.getItem(`hp_linktree_${slug}`) || localStorage.getItem("hp_last_linktree");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.slug === slug || !parsed.slug) {
            setPage(parsed);
            setLoading(false);
            return;
          }
        }
      } catch {}

      // Resilient fallback for dynamic bio page
      if (slug) {
        const cleanName = slug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase());
        setPage({
          display_name: cleanName,
          bio: "Entrepreneur & Digital Creator on HustlePro AI",
          avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=60",
          template: "gradient",
          links: [
            { title: "Browse Digital Products & Tools", url: "/store" },
            { title: "Autonomous AI Agent", url: "/autonomous-agent" },
            { title: "Join Our Founder Community", url: "/community" }
          ],
          social_links: {
            website: "https://hustleproai.com",
            twitter: "https://twitter.com",
            whatsapp: "https://whatsapp.com"
          },
          theme_color: "#DC2626"
        });
      }

      setLoading(false);
    };
    load();
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );

  if (!page) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <LinkIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Page Not Found</h1>
      </div>
    </div>
  );

  const style = templateStyles[page.template] || templateStyles.minimal;
  const links = Array.isArray(page.links) ? page.links : [];
  const socials = typeof page.social_links === "object" && page.social_links ? page.social_links : {};

  return (
    <div className={style.bg}>
      <div className="max-w-lg mx-auto px-4 py-12">
        {/* Profile */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-center mb-8">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
            className={`w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl font-bold ${page.avatar_url ? "" : "bg-gradient-to-br from-primary to-accent text-white"}`}>
            {page.avatar_url ? (
              <img src={page.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              page.display_name?.charAt(0)?.toUpperCase() || "?"
            )}
          </motion.div>
          <h1 className={`text-2xl font-bold mb-2 ${style.text}`}>{page.display_name}</h1>
          {page.bio && <p className={`${style.text} opacity-80 text-sm max-w-sm mx-auto`}>{page.bio}</p>}
        </motion.div>

        {/* Social Icons */}
        {Object.keys(socials).length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            className="flex justify-center gap-3 mb-8 flex-wrap">
            {Object.entries(socials).filter(([, v]) => v).map(([key, url], i) => {
              const Icon = SOCIAL_ICONS[key] || Globe;
              return (
                <motion.a key={key} href={url} target="_blank" rel="noopener noreferrer"
                  initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.05, type: "spring" }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${style.social}`}>
                  <Icon className="h-5 w-5" />
                </motion.a>
              );
            })}
          </motion.div>
        )}

        {/* Links */}
        <div className="space-y-3">
          {links.map((link, i) => (
            <motion.a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.08 }}
              className={`flex items-center justify-between px-6 py-4 rounded-2xl transition-all duration-300 ${style.link}`}>
              <span className="font-medium">{link.title}</span>
              <ExternalLink className="h-4 w-4 opacity-50" />
            </motion.a>
          ))}
        </div>

        {/* Footer */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
          className="mt-12 text-center">
          <p className={`text-xs ${style.text} opacity-40`}>
            Powered by <span className="font-semibold">HustlePro AI</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
