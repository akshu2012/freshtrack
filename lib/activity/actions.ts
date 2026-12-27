import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ActivityRow } from "@/lib/supabase/data";
import type { Database } from "@/types/database";

type ActivityInsert = Database["public"]["Tables"]["activity_logs"]["Insert"];

export async function logActivity(userId: string, productId: string | null, action: string, description: string) {
  const supabase = getSupabaseBrowserClient();
  const payload = {
    user_id: userId,
    product_id: productId,
    action,
    description,
  } as ActivityInsert;
  const { error } = await supabase.from("activity_logs").insert(payload);

  if (error) {
    // Activity logging must never block the main action.
    console.warn("Could not write activity log:", error.message);
  }
}

export async function listActivity(limit = 20): Promise<ActivityRow[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as ActivityRow[];
}
