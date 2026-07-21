import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

let cache: Record<string, boolean> | null = null;
let inflight: Promise<Record<string, boolean>> | null = null;

async function load() {
  if (cache) return cache;
  if (inflight) return inflight;
  inflight = supabase
    .from("feature_toggles")
    .select("feature_key, is_enabled")
    .then(({ data }) => {
      const map: Record<string, boolean> = {};
      (data || []).forEach((t: any) => { map[t.feature_key] = !!t.is_enabled; });
      cache = map;
      return map;
    });
  return inflight;
}

export function useFeatureToggles() {
  const [toggles, setToggles] = useState<Record<string, boolean>>(cache || {});
  useEffect(() => { load().then(setToggles); }, []);
  return {
    toggles,
    // Unknown keys default to enabled so brand-new features aren't hidden.
    isEnabled: (key: string) => toggles[key] !== false,
  };
}