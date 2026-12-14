import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseEnvConfig } from '@/utils';

let cachedClient: SupabaseClient | null = null;

/**
 * Returns the shared Supabase browser client if VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are configured. Returns null when unconfigured
 * so callers can surface honest setup states instead of fake connections.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseEnvConfig();
  if (!isConfigured || !url || !anonKey) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return cachedClient;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnvConfig().isConfigured;
}

export function requireSupabaseClient(): SupabaseClient {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
    );
  }
  return client;
}
