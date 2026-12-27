import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { daysUntilExpiry } from "@/lib/format";
import type { Database } from "@/types/database";
type NotificationInsert = Database["public"]["Tables"]["notifications"]["Insert"];

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role not configured." }, { status: 500 });
  }

  const { data: usersData, error: usersError } = await admin.auth.admin.listUsers();
  if (usersError) {
    return NextResponse.json({ error: usersError.message }, { status: 500 });
  }

  let createdTotal = 0;
  const today = new Date().toISOString().slice(0, 10);

  for (const user of usersData?.users ?? []) {
    try {
      const [{ data: products }, { data: settings }] = await Promise.all([
        admin.from("products").select("*").eq("user_id", user.id),
        admin.from("user_settings").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      const typedSettings = settings as { expiry_warning_days?: number } | null;

      const warningDays = typedSettings?.expiry_warning_days ?? 3;
      const lowStockThreshold = 2;

      const { data: existing } = await admin.from("notifications").select("product_id,notification_type").eq("user_id", user.id);
      const has = (pid: string | null, type: string) =>
        (existing ?? []).some((r: { product_id: string | null; notification_type: string }) => r.product_id === pid && r.notification_type === type);

      const inserts: NotificationInsert[] = [];
      for (const p of (products ?? []) as Array<{ id: string; product_name: string; quantity: number; unit: string; purchase_price: number; expiry_date: string | null }>) {
        const days = daysUntilExpiry(p.expiry_date, today);
        if (days !== null && days < 0 && !has(p.id, "expired")) {
          inserts.push({
            user_id: user.id,
            product_id: p.id,
            notification_type: "expired",
            title: `Expired: ${p.product_name}`,
            message: `${p.product_name} expired ${Math.abs(days)} day(s) ago.`,
            is_read: false,
            scheduled_for: new Date().toISOString(),
          });
        }
        if (days !== null && days >= 0 && days <= warningDays && !has(p.id, "expiry")) {
          inserts.push({
            user_id: user.id,
            product_id: p.id,
            notification_type: "expiry",
            title: days === 0 ? `Expires today: ${p.product_name}` : `Expiring soon: ${p.product_name}`,
            message: days === 0 ? `${p.product_name} expires today.` : `${p.product_name} expires in ${days} day(s).`,
            is_read: false,
            scheduled_for: p.expiry_date ? `${p.expiry_date}T12:00:00.000Z` : new Date().toISOString(),
          });
        }
        if (Number(p.quantity) <= lowStockThreshold && !has(p.id, "low_stock")) {
          inserts.push({
            user_id: user.id,
            product_id: p.id,
            notification_type: "low_stock",
            title: `Low stock: ${p.product_name}`,
            message: `Only ${p.quantity} ${p.unit} of ${p.product_name} left.`,
            is_read: false,
            scheduled_for: new Date().toISOString(),
          });
        }
      }

      if (inserts.length > 0) {
        const { error: insertError } = await admin.from("notifications").insert(inserts);
        if (!insertError) createdTotal += inserts.length;
      }
    } catch {
      // Continue with next user.
    }
  }

  return NextResponse.json({ ok: true, created: createdTotal });
}
