import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";

let cache: Record<string, boolean> | null = null;
let inflight: Promise<Record<string, boolean>> | null = null;
const listeners = new Set<(map: Record<string, boolean>) => void>();
let globalChannel: ReturnType<typeof supabase.channel> | null = null;

async function fetchToggles(force = false): Promise<Record<string, boolean>> {
  if (!isSupabaseConfigured()) {
    cache = cache || {};
    return cache;
  }
  if (!force && cache) return cache;
  if (!force && inflight) return inflight;

  inflight = (async () => {
    try {
      const { data } = await supabase.from("feature_toggles").select("feature_key, is_enabled");
      const map: Record<string, boolean> = {};
      (data || []).forEach((t: any) => {
        map[t.feature_key] = Boolean(t.is_enabled);
      });
      cache = map;
      listeners.forEach((fn) => fn(map));
      return map;
    } catch {
      return cache || {};
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

function initRealtime() {
  if (!isSupabaseConfigured() || globalChannel) return;
  globalChannel = supabase
    .channel("feature-toggles-global")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "feature_toggles" },
      () => {
        fetchToggles(true);
      }
    )
    .subscribe();
}

export function useFeatureToggles() {
  const [toggles, setToggles] = useState<Record<string, boolean>>(cache || {});

  useEffect(() => {
    initRealtime();
    fetchToggles().then(setToggles);

    const onUpdate = (newMap: Record<string, boolean>) => {
      setToggles({ ...newMap });
    };
    listeners.add(onUpdate);

    return () => {
      listeners.delete(onUpdate);
    };
  }, []);

  return {
    toggles,
    // Unknown keys default to enabled so brand-new features aren't hidden by default.
    isEnabled: (key: string) => toggles[key] !== false,
    refresh: () => fetchToggles(true),
  };
}
