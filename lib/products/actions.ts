import type { Database } from "@/types/database";

type ProductInsert = Database["public"]["Tables"]["products"]["Insert"];
type ProductUpdate = Database["public"]["Tables"]["products"]["Update"];
type CategoryInsert = Database["public"]["Tables"]["categories"]["Insert"];
type CategoryUpdate = Database["public"]["Tables"]["categories"]["Update"];
import type { ProductRow, CategoryRow, SettingsRow, NotificationRow, ActivityRow } from "@/lib/supabase/data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity/actions";

export type ProductWithCategory = ProductRow & {
  categories: Pick<CategoryRow, "id" | "category_name" | "category_color"> | null;
};

export async function listProducts(): Promise<ProductWithCategory[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("products")
    .select("*,categories(id,category_name,category_color)")
    .order("product_name", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as ProductWithCategory[];
}

export async function listCategories(): Promise<CategoryRow[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id,user_id,category_name,category_color,created_at")
    .order("category_name", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as CategoryRow[];
}

export async function insertProduct(input: Partial<ProductRow> & { product_name: string }) {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");

  const payload = { ...input, user_id: user.id } as ProductInsert;
  const { data, error } = await supabase
    .from("products")
    .insert(payload)
    .select("*,categories(id,category_name,category_color)")
    .single();

  if (error) throw new Error(error.message);
  await logActivity(user.id, data.id, "product_created", `Added ${data.product_name}.`);
  return data as ProductWithCategory;
}

export async function updateProduct(id: string, changes: Partial<ProductRow>) {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");

  const { data, error } = await supabase
    .from("products")
    .update(changes as ProductUpdate)
    .eq("id", id)
    .select("*,categories(id,category_name,category_color)")
    .single();

  if (error) throw new Error(error.message);
  await logActivity(user.id, id, "product_updated", `Updated ${data.product_name}.`);
  return data as ProductWithCategory;
}

export async function deleteProduct(id: string, productName?: string) {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await logActivity(user.id, id, "product_deleted", `Deleted ${productName ?? "a product"}.`);
}

export async function createCategory(input: Pick<CategoryRow, "category_name" | "category_color">) {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");

  const payload = { ...input, user_id: user.id } as CategoryInsert;
  const { data, error } = await supabase
    .from("categories")
    .insert(payload)
    .select("id,user_id,category_name,category_color,created_at")
    .single();

  if (error) throw new Error(error.message);
  await logActivity(user.id, null, "category_created", `Added category ${data.category_name}.`);
  return data as CategoryRow;
}

export async function updateCategory(id: string, changes: Partial<Pick<CategoryRow, "category_name" | "category_color">>) {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("categories")
    .update(changes as CategoryUpdate)
    .eq("id", id)
    .select("id,user_id,category_name,category_color,created_at")
    .single();

  if (error) throw new Error(error.message);
  return data as CategoryRow;
}

export async function deleteCategory(id: string) {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// Re-export types for convenience.
export type { ProductRow, CategoryRow, SettingsRow, NotificationRow, ActivityRow };
export type { Database };
