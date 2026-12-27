import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { SettingsRow } from "@/lib/supabase/data";
import type { Database } from "@/types/database";

type SettingsInsert = Database["public"]["Tables"]["user_settings"]["Insert"];
type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];
import type { Theme } from "@/types/database";

export type NotificationPreferences = {
  lowStockThreshold?: number;
  browserNotifications?: boolean;
  expiryReminders?: boolean;
  productUpdates?: boolean;
};

export async function getSettings(): Promise<SettingsRow | null> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (data) return data as SettingsRow;

  const insertPayload = { user_id: user.id, currency: "LKR", timezone: "Asia/Colombo", expiry_warning_days: 3 } as SettingsInsert;
  const { data: created, error: createError } = await supabase
    .from("user_settings")
    .insert(insertPayload)
    .select("*")
    .single();

  if (createError) throw new Error(createError.message);
  return created as SettingsRow;
}

export async function updateSettings(changes: Partial<Omit<SettingsRow, "id" | "user_id" | "created_at" | "updated_at">>) {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");

  const payload = { user_id: user.id, ...changes } as SettingsInsert;
  const { data, error } = await supabase
    .from("user_settings")
    .upsert(payload, { onConflict: "user_id" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as SettingsRow;
}

export async function getProfile() {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id,display_name,email,created_at,updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateProfile(displayName: string) {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to sign in.");

  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: displayName.trim() || null } as ProfileUpdate)
    .eq("id", user.id)
    .select("id,display_name,email,created_at,updated_at")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export function parseNotificationPreferences(value: unknown): NotificationPreferences {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>;
  return {
    lowStockThreshold: typeof source.lowStockThreshold === "number" ? source.lowStockThreshold : undefined,
    browserNotifications: typeof source.browserNotifications === "boolean" ? source.browserNotifications : undefined,
    expiryReminders: typeof source.expiryReminders === "boolean" ? source.expiryReminders : undefined,
    productUpdates: typeof source.productUpdates === "boolean" ? source.productUpdates : undefined,
  };
}

export type { Theme };
