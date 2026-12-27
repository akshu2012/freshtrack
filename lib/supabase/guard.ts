// Creates a browser Supabase client and fails with a readable message when
// the project settings are missing. Client components use this so the error
// is the same everywhere.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { createBrowserClient } from "@supabase/ssr";

export function missingSupabaseSettings(): string | null {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return "NEXT_PUBLIC_SUPABASE_URL is not set. Add it to .env.local and restart the dev server.";
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return "NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Add it to .env.local and restart the dev server.";
  }
  return null;
}

let cached: SupabaseClient<Database> | null = null;

export function createSupabaseClient(): SupabaseClient<Database> {
  const missing = missingSupabaseSettings();
  if (missing) throw new Error(missing);

  if (cached) return cached;

  cached = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    { auth: { persistSession: true, autoRefreshToken: true } }
  );

  return cached;
}
