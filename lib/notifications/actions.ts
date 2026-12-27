import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { NotificationRow, ProductRow, SettingsRow } from "@/lib/supabase/data";
import type { Database } from "@/types/database";

type NotificationInsert = Database["public"]["Tables"]["notifications"]["Insert"];
type NotificationUpdate = Database["public"]["Tables"]["notifications"]["Update"];
import { daysUntilExpiry } from "@/lib/format";
import { parseNotificationPreferences } from "@/lib/settings/actions";

export async function listNotifications(): Promise<NotificationRow[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(error.message);
  return (data ?? []) as NotificationRow[];
}

export async function markNotificationRead(id: string, isRead: boolean) {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("notifications").update({ is_read: isRead } as NotificationUpdate).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function markAllNotificationsRead() {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("notifications").update({ is_read: true } as NotificationUpdate).eq("is_read", false);
  if (error) throw new Error(error.message);
}

export async function deleteNotification(id: string) {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("notifications").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

function todayInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export async function ensureNotifications(
  products: ProductRow[],
  settings: SettingsRow | null
): Promise<{ notifications: NotificationRow[]; created: NotificationRow[] }> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");

  const timezone = settings?.timezone || "Asia/Colombo";
  const warningDays = settings?.expiry_warning_days ?? 3;
  const preferences = parseNotificationPreferences(settings?.notification_preferences);
  const lowStockThreshold = preferences.lowStockThreshold ?? 2;
  const today = todayInTimezone(timezone);

  const { data: existing, error: existingError } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id);

  if (existingError) throw new Error(existingError.message);
  const existingRows = (existing ?? []) as NotificationRow[];

  const hasExisting = (productId: string | null, type: string) =>
    existingRows.some((row) => row.product_id === productId && row.notification_type === type);

  const inserts: Array<Omit<NotificationRow, "id" | "created_at">> = [];

  for (const product of products) {
    const days = daysUntilExpiry(product.expiry_date, today);

    if (days !== null && days < 0 && !hasExisting(product.id, "expired")) {
      inserts.push({
        user_id: user.id,
        product_id: product.id,
        notification_type: "expired",
        title: `Expired: ${product.product_name}`,
        message: `${product.product_name} expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago. Review or remove it from stock.`,
        is_read: false,
        scheduled_for: new Date().toISOString(),
      });
    }

    if (
      days !== null &&
      days >= 0 &&
      days <= warningDays &&
      !hasExisting(product.id, "expiry")
    ) {
      inserts.push({
        user_id: user.id,
        product_id: product.id,
        notification_type: "expiry",
        title: days === 0 ? `Expires today: ${product.product_name}` : `Expiring soon: ${product.product_name}`,
        message:
          days === 0
            ? `${product.product_name} expires today. Use it first if you can.`
            : `${product.product_name} expires in ${days} day${days === 1 ? "" : "s"}.`,
        is_read: false,
        scheduled_for: product.expiry_date ? `${product.expiry_date}T12:00:00.000Z` : new Date().toISOString(),
      });
    }

    if (Number(product.quantity) <= lowStockThreshold && !hasExisting(product.id, "low_stock")) {
      inserts.push({
        user_id: user.id,
        product_id: product.id,
        notification_type: "low_stock",
        title: `Low stock: ${product.product_name}`,
        message: `Only ${product.quantity} ${product.unit} of ${product.product_name} left.`,
        is_read: false,
        scheduled_for: new Date().toISOString(),
      });
    }
  }

  let created: NotificationRow[] = [];
  if (inserts.length > 0) {
    const payload = inserts as NotificationInsert[];
    const { data, error } = await supabase.from("notifications").insert(payload).select("*");
    if (error) throw new Error(error.message);
    created = (data ?? []) as NotificationRow[];
  }

  const all = [...created, ...existingRows].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return { notifications: all, created };
}
