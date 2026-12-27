// Server-side helpers for the signed-in user.
import { redirect } from "next/navigation";
import { createServerSupabaseClient, type ServerSupabase } from "@/lib/supabase/server";

export type SignedInUser = {
  id: string;
  email: string | null;
  name: string | null;
};

type ProfileRow = { display_name: string | null };

export async function getSignedInUser(): Promise<SignedInUser | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const displayName = (profile as ProfileRow | null)?.display_name ?? null;

  return {
    id: user.id,
    email: user.email ?? null,
    name: displayName ?? (user.user_metadata?.display_name as string | undefined) ?? null,
  };
}

export async function requireSignedInUser(): Promise<SignedInUser> {
  const user = await getSignedInUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireSupabase(): Promise<ServerSupabase> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}
