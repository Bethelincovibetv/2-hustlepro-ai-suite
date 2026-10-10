import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

function safeGetStorageItem(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch (e) {
    // Restricted sandbox or disabled cookies
  }
  return null;
}

// Support all standard Supabase environment variable naming conventions across Vercel, Netlify, and Vite
function resolveSupabaseUrl(): string {
  const custom = safeGetStorageItem('hustlepro_supabase_url');
  if (custom && custom.trim().startsWith('http')) return custom.trim();
  return (
    import.meta.env.VITE_SUPABASE_URL ||
    import.meta.env.VITE_SUPABASE_PROJECT_URL ||
    import.meta.env.VITE_PUBLIC_SUPABASE_URL ||
    import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
    import.meta.env.SUPABASE_URL ||
    'https://placeholder.supabase.co'
  );
}

function resolveSupabaseKey(): string {
  const custom = safeGetStorageItem('hustlepro_supabase_key');
  if (custom && custom.trim().length > 10) return custom.trim();
  return (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY ||
    import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    import.meta.env.SUPABASE_ANON_KEY ||
    'placeholder-anon-key'
  );
}

const SUPABASE_URL = resolveSupabaseUrl();
const SUPABASE_PUBLISHABLE_KEY = resolveSupabaseKey();

export function isSupabaseConfigured(): boolean {
  const url = resolveSupabaseUrl();
  const key = resolveSupabaseKey();
  return Boolean(
    url &&
    key &&
    !url.includes('placeholder.supabase.co') &&
    key !== 'placeholder-anon-key' &&
    url.startsWith('http')
  );
}

export function saveCustomSupabaseConfig(url: string, anonKey: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('hustlepro_supabase_url', url.trim());
    localStorage.setItem('hustlepro_supabase_key', anonKey.trim());
    window.location.reload();
  }
}

export function clearCustomSupabaseConfig() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('hustlepro_supabase_url');
    localStorage.removeItem('hustlepro_supabase_key');
    window.location.reload();
  }
}

// Safe memory storage fallback when localStorage is blocked
const memoryStore: Record<string, string> = {};
const memoryStorageAdapter = {
  getItem: (key: string): string | null => memoryStore[key] ?? null,
  setItem: (key: string, value: string): void => { memoryStore[key] = value; },
  removeItem: (key: string): void => { delete memoryStore[key]; },
};

function isStorageWorking(storage: any): boolean {
  if (!storage) return false;
  try {
    const probeKey = '__hp_probe_' + Math.random().toString(36).slice(2);
    storage.setItem(probeKey, '1');
    const val = storage.getItem(probeKey);
    storage.removeItem(probeKey);
    return val === '1';
  } catch (e) {
    return false;
  }
}

// Get safe storage adapter with localStorage fallback
function getSafeStorage() {
  try {
    const brokered = brokeredPreviewStorage();
    if (brokered && isStorageWorking(brokered)) return brokered;
  } catch (e) {
    console.warn('Preview storage fallback', e);
  }

  try {
    if (typeof window !== 'undefined' && window.localStorage && isStorageWorking(window.localStorage)) {
      return window.localStorage;
    }
  } catch (e) {
    console.warn('LocalStorage restricted in this environment, using memory storage', e);
  }

  return memoryStorageAdapter;
}

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: getSafeStorage(),
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  }
});
