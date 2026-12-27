// Types for the FreshTrack database tables. Column names match the Supabase
// migration file.
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type NotificationType = "expiry" | "expired" | "low_stock" | "product_update" | "general";
export type Theme = "light" | "dark" | "system";

export type Profile = {
  id: string;
  display_name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export type Category = {
  id: string;
  user_id: string;
  category_name: string;
  category_color: string;
  created_at: string;
}

export type Product = {
  id: string;
  user_id: string;
  product_name: string;
  description: string | null;
  category_id: string | null;
  brand: string | null;
  quantity: number;
  unit: string;
  purchase_price: number;
  currency: string;
  purchase_date: string | null;
  expiry_date: string | null;
  barcode: string | null;
  image_url: string | null;
  storage_location: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type Notification = {
  id: string;
  user_id: string;
  product_id: string | null;
  notification_type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  scheduled_for: string;
  created_at: string;
}

export type ShoppingItem = {
  id: string;
  user_id: string;
  item_name: string;
  quantity: number;
  unit: string;
  is_purchased: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ActivityLog = {
  id: string;
  user_id: string;
  product_id: string | null;
  action: string;
  description: string | null;
  created_at: string;
}

export type UserSettings = {
  id: string;
  user_id: string;
  currency: string;
  timezone: string;
  expiry_warning_days: number;
  notification_preferences: Json;
  theme: Theme;
  created_at: string;
  updated_at: string;
}

export type ProductInsert = {
  user_id: string;
  product_name: string;
} & Partial<Omit<Product, "id" | "user_id" | "created_at" | "updated_at">>;

export type ProductUpdate = Partial<Omit<Product, "id" | "user_id" | "created_at" | "updated_at">>;

export type CategoryInsert = {
  user_id: string;
  category_name: string;
} & Partial<Omit<Category, "id" | "user_id" | "created_at">>;

export type CategoryUpdate = Partial<Omit<Category, "id" | "user_id" | "created_at">>;

export type NotificationInsert = {
  user_id: string;
  title: string;
  message: string;
} & Partial<Omit<Notification, "id" | "user_id" | "created_at">>;

export type NotificationUpdate = Partial<Omit<Notification, "id" | "user_id" | "created_at">>;

export type ShoppingItemInsert = {
  user_id: string;
  item_name: string;
} & Partial<Omit<ShoppingItem, "id" | "user_id" | "created_at" | "updated_at">>;

export type ShoppingItemUpdate = Partial<Omit<ShoppingItem, "id" | "user_id" | "created_at" | "updated_at">>;

export type ActivityLogInsert = {
  user_id: string;
  action: string;
} & Partial<Omit<ActivityLog, "id" | "user_id" | "created_at">>;

export type ActivityLogUpdate = Partial<Omit<ActivityLog, "id" | "user_id" | "created_at">>;

export type ProfileInsert = { id: string } & Partial<Omit<Profile, "id" | "created_at" | "updated_at">>;
export type ProfileUpdate = Partial<Omit<Profile, "id" | "created_at" | "updated_at">>;

export type UserSettingsInsert = { user_id: string } & Partial<
  Omit<UserSettings, "id" | "user_id" | "created_at" | "updated_at">
>;
export type UserSettingsUpdate = Partial<
  Omit<UserSettings, "id" | "user_id" | "created_at" | "updated_at">
>;

export type ProductWithCategory = Product & {
  categories: Pick<Category, "id" | "category_name" | "category_color"> | null;
};

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: ProfileInsert; Update: ProfileUpdate; Relationships: [] };
      products: { Row: Product; Insert: ProductInsert; Update: ProductUpdate; Relationships: [{ foreignKeyName: "products_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "categories"; referencedColumns: ["id"] }] };
      categories: { Row: Category; Insert: CategoryInsert; Update: CategoryUpdate; Relationships: [] };
      notifications: { Row: Notification; Insert: NotificationInsert; Update: NotificationUpdate; Relationships: [{ foreignKeyName: "notifications_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] }] };
      activity_logs: { Row: ActivityLog; Insert: ActivityLogInsert; Update: ActivityLogUpdate; Relationships: [{ foreignKeyName: "activity_logs_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] }] };
      shopping_items: { Row: ShoppingItem; Insert: ShoppingItemInsert; Update: ShoppingItemUpdate; Relationships: [] };
      user_settings: { Row: UserSettings; Insert: UserSettingsInsert; Update: UserSettingsUpdate; Relationships: [] };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      notification_type: NotificationType;
      theme: Theme;
    };
  };
}
