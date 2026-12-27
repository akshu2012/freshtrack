// Server-side data access for FreshTrack. Every function starts from the
// logged-in user and reads through Row Level Security, so a request cannot
// reach another user's rows even if the user_id in the payload is changed.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type FreshClient = SupabaseClient<Database>;

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

export async function requireUser(
  supabase: FreshClient
): Promise<{ id: string; email: string | null }> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new DataError("You need to sign in to view this page.");
  }
  return { id: user.id, email: user.email ?? null };
}

export function unwrap<T>(
  data: T | null,
  error: { message: string } | null
): T {
  if (error) throw new DataError(error.message);
  return data as T;
}
