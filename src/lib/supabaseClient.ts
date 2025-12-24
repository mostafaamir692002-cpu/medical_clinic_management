import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // In dev this may be expected; in production this must be set.
  // Avoid throwing to keep dev flow working, but log a clear warning.
  console.warn('Supabase URL or ANON KEY is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL ?? '', SUPABASE_ANON_KEY ?? '', {
  auth: {
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export async function invokeFunction(name: string, opts?: { body?: unknown; headers?: Record<string,string> }) {
  // Wrapper around supabase.functions.invoke to normalize errors
  const body = opts?.body ? JSON.stringify(opts.body) : undefined;
  try {
    // @ts-ignore - function typing in supabase-js v2 may differ, this wrapper keeps the call consistent
    const res = await (supabase as any).functions.invoke(name, { body });
    return res;
  } catch (error) {
    console.error(`Error invoking function ${name}:`, error);
    throw error;
  }
}
