"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, CheckCheck, Trash2, ShieldCheck } from "lucide-react";
import { Button, EmptyState } from "@/components/ui/ui";
import { listProducts } from "@/lib/products/actions";
import { getSettings } from "@/lib/settings/actions";
import { ensureNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification } from "@/lib/notifications/actions";
import { formatDate } from "@/lib/format";
import type { NotificationRow, ProductRow } from "@/lib/supabase/data";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [permission, setPermission] = useState<string>("default");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productRows, settingsRow] = await Promise.all([listProducts(), getSettings()]);
      const result = await ensureNotifications(productRows as ProductRow[], settingsRow);
      setNotifications(result.notifications);
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        for (const created of result.created) {
          new Notification(created.title, { body: created.message });
        }
      }
      if (typeof window !== "undefined" && "Notification" in window) {
        setPermission(Notification.permission);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    if (filter === "unread") return notifications.filter((notification) => !notification.is_read);
    return notifications;
  }, [notifications, filter]);

  const unreadCount = notifications.filter((notification) => !notification.is_read).length;

  async function handleRead(id: string, isRead: boolean) {
    await markNotificationRead(id, isRead);
    setNotifications((current) => current.map((notification) => (notification.id === id ? { ...notification, is_read: isRead } : notification)));
  }

  async function handleReadAll() {
    await markAllNotificationsRead();
    setNotifications((current) => current.map((notification) => ({ ...notification, is_read: true })));
  }

  async function handleDelete(id: string) {
    await deleteNotification(id);
    setNotifications((current) => current.filter((notification) => notification.id !== id));
  }

  async function requestPermission() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  }

  if (loading) {
    return (
      <div className="card" style={{ padding: 40, textAlign: "center" }}>
        <span className="spinner" />
      </div>
    );
  }

  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Notifications</h1>
          <p className="muted small" style={{ margin: "6px 0 0" }}>
            {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" size="sm" onClick={() => setFilter(filter === "all" ? "unread" : "all")}>
            {filter === "all" ? "Show unread" : "Show all"}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleReadAll} disabled={unreadCount === 0}>
            <CheckCheck size={15} /> Mark all read
          </Button>
          {permission !== "granted" && (
            <Button variant="secondary" size="sm" onClick={requestPermission}>
              <Bell size={15} /> Enable browser alerts
            </Button>
          )}
        </div>
      </div>

      {permission === "granted" && (
        <div className="alert alert-success" style={{ display: "flex", gap: 10 }}>
          <ShieldCheck size={18} />
          <span>Browser notifications are enabled for this device.</span>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState title="No notifications">
          Expiry, expired, and low-stock reminders will appear here.
        </EmptyState>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {visible.map((notification) => (
            <div className="card" style={{ padding: 16, opacity: notification.is_read ? 0.72 : 1 }} key={notification.id}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <strong>{notification.title}</strong>
                    {!notification.is_read && <span className="badge badge-green">New</span>}
                  </div>
                  <p className="small muted" style={{ margin: "6px 0 0" }}>
                    {notification.message}
                  </p>
                  <div className="tiny muted" style={{ marginTop: 8 }}>
                    {formatDate(notification.created_at.slice(0, 10))} · {notification.notification_type.replace("_", " ")}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRead(notification.id, !notification.is_read)}
                  >
                    {notification.is_read ? "Mark unread" : "Mark read"}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(notification.id)}>
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="tiny muted" style={{ marginTop: 18 }}>
        Reminders are generated from your current inventory when you open this page. Background email scheduling is not included in the free setup.
      </p>
    </div>
  );
}
