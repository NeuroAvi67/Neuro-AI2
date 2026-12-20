import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseRuntimeStatus {
  configured: boolean;
  url: string | null;
  edgeFunctionUrl: string | null;
}

export function getSupabaseStatus(): SupabaseRuntimeStatus {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
  const edgeUrl =
    (import.meta.env.VITE_SUPABASE_EDGE_FUNCTION_URL as string | undefined)?.trim() ||
    (url ? `${url.replace(/\/$/, '')}/functions/v1/neuro-ai-assistant` : '');

  return {
    configured: Boolean(url && anonKey),
    url: url || null,
    edgeFunctionUrl: edgeUrl || null,
  };
}

let cachedClient: SupabaseClient | null = null;

export function getOptionalSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (!url || !anonKey) return null;
  cachedClient = createClient(url, anonKey);
  return cachedClient;
}
