// Server-side data access for FreshTrack. Every query starts from the
// logged-in user, and Row Level Security still decides what is visible, so a
// request cannot reach another user's rows.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type FreshClient = SupabaseClient<Database>;

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

export type ProductRow = Database["public"]["Tables"]["products"]["Row"];
export type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
export type SettingsRow = Database["public"]["Tables"]["user_settings"]["Row"];
export type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
export type ActivityRow = Database["public"]["Tables"]["activity_logs"]["Row"];

export type ProductWithCategory = ProductRow & {
  categories: Pick<CategoryRow, "id" | "category_name" | "category_color"> | null;
};

export type ProductStatus = "expired" | "today" | "soon" | "safe" | "no_expiry";
export type ProductStatusFilter = "all" | ProductStatus;

export type SortKey =
  | "name_asc"
  | "name_desc"
  | "expiry_asc"
  | "expiry_desc"
  | "quantity_desc"
  | "value_desc";

export type ProductFilters = {
  search?: string;
  categoryId?: string | null;
  status?: ProductStatusFilter;
  from?: string | null;
  to?: string | null;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
  today?: string;
  userId?: string;
};

export type PagedProducts = {
  items: ProductWithCategory[];
  total: number;
  page: number;
  pageSize: number;
};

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

export async function fetchCategories(supabase: FreshClient): Promise<CategoryRow[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id,user_id,category_name,category_color,created_at")
    .order("category_name", { ascending: true });

  return unwrap(data, error);
}

export async function fetchSettings(
  supabase: FreshClient
): Promise<SettingsRow | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw new DataError(error.message);
  return data;
}

export async function fetchProducts(
  supabase: FreshClient
): Promise<ProductWithCategory[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*,categories(id,category_name,category_color)")
    .order("product_name", { ascending: true });

  return unwrap(data, error);
}

export function matchesStatus(
  expiryDate: string | null,
  today: string,
  status: ProductStatusFilter
): boolean {
  if (status === "all") return true;
  if (!expiryDate) return status === "no_expiry";

  const start = Date.parse(`${expiryDate}T00:00:00Z`);
  const now = Date.parse(`${today}T00:00:00Z`);
  const days = Math.round((start - now) / 86400000);

  if (days < 0) return status === "expired";
  if (days === 0) return status === "today";
  if (days <= 3) return status === "soon";
  return status === "safe";
}

export async function fetchProductsPage(
  supabase: FreshClient,
  filters: ProductFilters
): Promise<PagedProducts> {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const page = Math.max(filters.page ?? 1, 1);
  const today = filters.today ?? new Date().toISOString().slice(0, 10);
  const status = filters.status ?? "all";

  // Status depends on today's date in the user's timezone, so it is applied
  // in memory. Name, category, date range and sort are applied by the database.
  let query = supabase
    .from("products")
    .select("*,categories(id,category_name,category_color)");

  if (filters.userId) query = query.eq("user_id", filters.userId);

  const search = filters.search?.trim();
  if (search) query = query.ilike("product_name", `%${search}%`);

  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.from) query = query.gte("expiry_date", filters.from);
  if (filters.to) query = query.lte("expiry_date", filters.to);

  switch (filters.sort) {
    case "name_desc":
      query = query.order("product_name", { ascending: false });
      break;
    case "expiry_desc":
      query = query.order("expiry_date", { ascending: false, nullsFirst: false });
      break;
    case "expiry_asc":
      query = query.order("expiry_date", { ascending: true, nullsFirst: false });
      break;
    case "quantity_desc":
      query = query.order("quantity", { ascending: false });
      break;
    case "value_desc":
      query = query.order("purchase_price", { ascending: false });
      break;
    default:
      query = query.order("product_name", { ascending: true });
  }

  const { data, error } = await query;

  if (error) throw new DataError(error.message);

  const all = ((data ?? []) as ProductWithCategory[]).filter((product) =>
    matchesStatus(product.expiry_date, today, status)
  );

  return {
    items: all.slice((page - 1) * pageSize, page * pageSize),
    total: all.length,
    page,
    pageSize,
  };
}
