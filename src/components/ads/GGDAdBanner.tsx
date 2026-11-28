import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { motion, AnimatePresence } from "framer-motion";

const GGD_API_URL = "https://sdgxpquruczhkpyhjaxn.supabase.co/functions/v1/ad-network-api";
const GGD_DEFAULT_KEY = "ggd_e410d4513721427085a676531ee13505";

function normalizeUrl(raw: string) {
  const cleaned = (raw || "").trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

interface Ad {
  id: string;
  title: string;
  description?: string;
  image_url?: string;
  target_url: string;
}

export default function GGDAdBanner({ className = "" }: { className?: string }) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [current, setCurrent] = useState(0);
  const [apiKey, setApiKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setApiKey(GGD_DEFAULT_KEY);
      return;
    }
    supabase
      .from("ad_network_settings")
      .select("api_key, is_active")
      .limit(1)
      .single()
      .then(({ data }) => {
        if (data?.is_active === false) return;
        setApiKey(data?.api_key || GGD_DEFAULT_KEY);
      });
  }, []);

  useEffect(() => {
    if (!apiKey) return;
    const badKeyFlag = `ggd_bad_key_${apiKey}`;
    if (sessionStorage.getItem(badKeyFlag)) return;
    const controller = new AbortController();
    let active = true;

    (async () => {
      try {
        const r = await fetch(`${GGD_API_URL}?api_key=${encodeURIComponent(apiKey)}&limit=10`, {
          signal: controller.signal,
          headers: { Accept: "application/json", "x-api-key": apiKey },
        });
        if (!r.ok) {
          if (r.status === 403 || r.status === 401) {
            sessionStorage.setItem(badKeyFlag, "1");
          }
          await r.text().catch(() => {});
          return;
        }
        const data = await r.json().catch(() => null);
        if (active && data?.ads?.length) {
          setAds(data.ads);
          setCurrent(Math.floor(Math.random() * data.ads.length));
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiKey]);

  const trackEvent = useCallback(
    (adId: string, eventType: "impression" | "click") => {
      if (!apiKey) return;
      void fetch(GGD_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey },
        body: JSON.stringify({
          ad_id: adId,
          event_type: eventType,
        }),
      }).then(() => undefined).catch(() => undefined);
    },
    [apiKey]
  );

  useEffect(() => {
    if (ads.length <= 1) return;
    const timer = setInterval(() => setCurrent(c => (c + 1) % ads.length), 8000);
    return () => clearInterval(timer);
  }, [ads.length]);

  useEffect(() => {
    if (ads.length && ads[current]) {
      trackEvent(ads[current].id, "impression");
    }
  }, [current, ads, trackEvent]);

  if (!ads.length) return null;

  const ad = ads[current];

  return (
    <div className={`w-full ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={ad.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="relative rounded-xl overflow-hidden border border-border bg-card shadow-sm cursor-pointer"
          onClick={() => {
            trackEvent(ad.id, "click");
            const url = normalizeUrl(ad.target_url);
            if (url) window.open(url, "_blank", "noopener");
          }}
        >
          {ad.image_url && (
            <img
              src={ad.image_url}
              alt={ad.title}
              className="w-full h-auto object-contain"
            />
          )}
          <div className="p-3">
            <h4 className="font-semibold text-sm">{ad.title}</h4>
            {ad.description && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{ad.description}</p>
            )}
          </div>
          <div className="absolute bottom-1 right-2 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded tracking-wider">
            Ad by GGD Network
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
