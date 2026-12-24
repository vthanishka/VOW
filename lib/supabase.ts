import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The connection to the online database, used only by accounts and Rooms.
 * Both values are meant to be public. What people can see is decided by the
 * database's own rules, so a secret key must never be put here.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const MAX_WAIT = 15_000;

/** Gives up on a server that never answers, so nobody is left watching "Logging in…". */
const fetchWithLimit: typeof fetch = (input, init) => {
  const limit = AbortSignal.timeout(MAX_WAIT);
  return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
};

/** Whether the settings are filled in. */
export const accountsConnected = Boolean(url && key);

let client: SupabaseClient | undefined;

/** Null when the settings are missing, so the rest of VOW still works without them. */
export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  return (client ??= createClient(url, key, { global: { fetch: fetchWithLimit } }));
}
