import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

// Support all standard Supabase environment variable naming conventions across Vercel, Netlify, and Vite
function resolveSupabaseUrl(): string {
  if (typeof window !== 'undefined') {
    const custom = localStorage.getItem('hustlepro_supabase_url');
    if (custom && custom.trim().startsWith('http')) return custom.trim();
  }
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
  if (typeof window !== 'undefined') {
    const custom = localStorage.getItem('hustlepro_supabase_key');
    if (custom && custom.trim().length > 10) return custom.trim();
  }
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

// Get safe storage adapter with localStorage fallback
function getSafeStorage() {
  try {
    const brokered = brokeredPreviewStorage();
    if (brokered) return brokered;
  } catch (e) {
    console.warn('Preview storage fallback to localStorage', e);
  }
  return typeof window !== 'undefined' ? window.localStorage : undefined;
}

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: getSafeStorage(),
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  }
});
