import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ShoppingItem } from "@/types/database";

export async function listShoppingItems(): Promise<ShoppingItem[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("shopping_items")
    .select("*")
    .order("is_purchased", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ShoppingItem[];
}

export async function addShoppingItem(input: { item_name: string; quantity?: number; unit?: string; notes?: string | null }) {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");
  const { data, error } = await supabase
    .from("shopping_items")
    .insert({ user_id: user.id, item_name: input.item_name.trim(), quantity: input.quantity ?? 1, unit: input.unit ?? "units", notes: input.notes ?? null })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as ShoppingItem;
}

export async function toggleShoppingItem(id: string, is_purchased: boolean) {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("shopping_items").update({ is_purchased }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteShoppingItem(id: string) {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("shopping_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
