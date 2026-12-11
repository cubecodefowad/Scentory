/**
 * Supabase is optional. With both values absent the app runs in local mode,
 * exactly as before: no client is created and every caller falls back.
 * Both values are public by design (the anon key is protected by RLS).
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
