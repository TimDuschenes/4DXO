import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Set when the build has no Supabase keys; the app shows it instead of failing silently. */
export const configError =
  url && key
    ? null
    : 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy apps/web/.env.example to apps/web/.env.local and fill it in (deployed builds read the repo variables of the same names).';

let client: SupabaseClient | null = null;

/** The shared client. Sessions persist in the browser, so each browser keeps one anonymous identity. */
export function getSupabase(): SupabaseClient {
  if (configError) throw new Error(configError);
  client ??= createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

/** Id of the signed-in player, creating an anonymous account on a browser's first visit. */
export async function ensureSession(): Promise<string> {
  const auth = getSupabase().auth;
  const { data: current } = await auth.getSession();
  if (current.session) return current.session.user.id;
  const { data, error } = await auth.signInAnonymously();
  if (error || !data.user) throw error ?? new Error('Anonymous sign-in failed');
  return data.user.id;
}
