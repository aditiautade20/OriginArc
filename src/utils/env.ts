export interface SupabaseEnvConfig {
  url: string | null;
  anonKey: string | null;
  isConfigured: boolean;
}

const PLACEHOLDER_URL = 'https://your-project-ref.supabase.co';
const PLACEHOLDER_KEY = 'your-supabase-anon-key';

/**
 * Reads public Vite Supabase environment variables without ever falling back
 * to hardcoded credentials or service-role keys.
 */
export function getSupabaseEnvConfig(): SupabaseEnvConfig {
  const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || null;
  const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || null;

  const isValidUrl =
    Boolean(rawUrl) &&
    rawUrl !== PLACEHOLDER_URL &&
    (rawUrl!.startsWith('https://') || rawUrl!.startsWith('http://'));

  const isValidKey = Boolean(rawAnonKey) && rawAnonKey !== PLACEHOLDER_KEY;

  return {
    url: isValidUrl ? rawUrl : null,
    anonKey: isValidKey ? rawAnonKey : null,
    isConfigured: Boolean(isValidUrl && isValidKey),
  };
}
