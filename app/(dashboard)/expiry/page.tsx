"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button, EmptyState } from "@/components/ui/ui";
import { listProducts } from "@/lib/products/actions";
import { getSettings } from "@/lib/settings/actions";
import { daysUntilExpiry, formatDate, statusBadge } from "@/lib/format";
import type { ProductWithCategory } from "@/lib/products/actions";
import type { SettingsRow } from "@/lib/supabase/data";

type BucketKey =
  | "expired"
  | "today"
  | "tomorrow"
  | "within3"
  | "within7"
  | "within30"
  | "safe"
  | "noExpiry";

const BUCKETS: { key: BucketKey; label: string; tone: string }[] = [
  { key: "expired", label: "Expired", tone: "badge-red" },
  { key: "today", label: "Expires today", tone: "badge-red" },
  { key: "tomorrow", label: "Expires tomorrow", tone: "badge-amber" },
  { key: "within3", label: "Expires within 3 days", tone: "badge-amber" },
  { key: "within7", label: "Expires within 7 days", tone: "badge-yellow" },
  { key: "within30", label: "Expires within 30 days", tone: "badge-yellow" },
  { key: "safe", label: "Safe", tone: "badge-green" },
  { key: "noExpiry", label: "No expiry date", tone: "badge-gray" },
];

function todayInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function bucketFor(days: number | null): BucketKey {
  if (days === null) return "noExpiry";
  if (days < 0) return "expired";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days <= 3) return "within3";
  if (days <= 7) return "within7";
  if (days <= 30) return "within30";
  return "safe";
}

export default function ExpiryPage() {
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBucket, setSelectedBucket] = useState<BucketKey>("expired");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productRows, settingsRow] = await Promise.all([listProducts(), getSettings()]);
      setProducts(productRows);
      setSettings(settingsRow);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load expiry data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const timezone = settings?.timezone || "Asia/Colombo";
  const warningDays = settings?.expiry_warning_days ?? 3;
  const today = todayInTimezone(timezone);

  const grouped = useMemo(() => {
    const result = new Map<BucketKey, ProductWithCategory[]>();
    for (const bucket of BUCKETS) result.set(bucket.key, []);
    for (const product of products) {
      const days = daysUntilExpiry(product.expiry_date, today);
      result.get(bucketFor(days))?.push(product);
    }
    for (const list of result.values()) {
      list.sort((a, b) => (a.expiry_date ?? "9999").localeCompare(b.expiry_date ?? "9999"));
    }
    return result;
  }, [products, today]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startWeekday = first.getDay();
    const daysInMonth = last.getDate();

    const cells: Array<{ date: string | null; day: number | null }> = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push({ date: null, day: null });
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({ date, day });
    }
    return cells;
  }, [calendarMonth]);

  const productsByDate = useMemo(() => {
    const map = new Map<string, ProductWithCategory[]>();
    for (const product of products) {
      if (!product.expiry_date) continue;
      const list = map.get(product.expiry_date) ?? [];
      list.push(product);
      map.set(product.expiry_date, list);
    }
    return map;
  }, [products]);

  const selectedProducts = selectedDay ? productsByDate.get(selectedDay) ?? [] : [];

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
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Expiry Tracker</h1>
        <p className="muted small" style={{ margin: "6px 0 0" }}>
          Warning period: {warningDays} day{warningDays === 1 ? "" : "s"}. Dates are compared as calendar days.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 22 }}>
        {BUCKETS.map((bucket) => {
          const count = grouped.get(bucket.key)?.length ?? 0;
          return (
            <button
              key={bucket.key}
              type="button"
              className="card"
              onClick={() => setSelectedBucket(bucket.key)}
              style={{
                padding: 16,
                textAlign: "left",
                borderColor: selectedBucket === bucket.key ? "#176B45" : "#e6ece8",
                cursor: "pointer",
              }}
            >
              <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700 }}>
                {bucket.label}
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>{count}</div>
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 18, marginBottom: 18 }}>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Expiry calendar</h2>
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant="secondary" size="sm" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>
                Previous
              </Button>
              <strong style={{ alignSelf: "center" }}>
                {calendarMonth.toLocaleString("en-GB", { month: "long", year: "numeric" })}
              </strong>
              <Button variant="secondary" size="sm" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>
                Next
              </Button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 6 }}>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="tiny muted" style={{ textAlign: "center", fontWeight: 700 }}>
                {day}
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
            {calendarDays.map((cell, index) => {
              if (!cell.date) return <div key={index} />;
              const list = productsByDate.get(cell.date) ?? [];
              const urgent = list.some((product) => {
                const days = daysUntilExpiry(product.expiry_date, today);
                return days !== null && days <= warningDays;
              });
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setSelectedDay(cell.date)}
                  style={{
                    minHeight: 58,
                    border: `1px solid ${selectedDay === cell.date ? "#176B45" : "#e6ece8"}`,
                    borderRadius: 8,
                    background: list.length ? (urgent ? "#fdf4e6" : "#e9f5ee") : "#ffffff",
                    cursor: "pointer",
                    padding: 4,
                    fontSize: 13,
                  }}
                >
                  <strong>{cell.day}</strong>
                  {list.length > 0 && (
                    <div className="tiny" style={{ marginTop: 4 }}>
                      {list.length} item{list.length === 1 ? "" : "s"}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <div style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: 16, margin: "0 0 8px" }}>Expiring on {formatDate(selectedDay)}</h3>
              {selectedProducts.length === 0 ? (
                <p className="small muted">No products expire on this date.</p>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {selectedProducts.map((product) => (
                    <div key={product.id} className="card" style={{ padding: 12 }}>
                      <strong>{product.product_name}</strong>
                      <div className="small muted">
                        {product.quantity} {product.unit} · {product.categories?.category_name ?? "No category"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>{BUCKETS.find((bucket) => bucket.key === selectedBucket)?.label}</h2>
          {(grouped.get(selectedBucket) ?? []).length === 0 ? (
            <EmptyState title="No products in this group">
              Products will appear here when their dates match.
            </EmptyState>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {(grouped.get(selectedBucket) ?? []).map((product) => {
                const days = daysUntilExpiry(product.expiry_date, today);
                const badge = statusBadge(days);
                return (
                  <div key={product.id} className="card" style={{ padding: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <strong>{product.product_name}</strong>
                      <span className={`badge badge-${badge.tone}`}>{badge.text}</span>
                    </div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      {formatDate(product.expiry_date)} · {product.quantity} {product.unit} · {product.categories?.category_name ?? "No category"}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {grouped.get("expired")?.length ? (
        <div className="alert alert-error" style={{ display: "flex", gap: 10 }}>
          <AlertTriangle size={18} />
          <span>
            {grouped.get("expired")?.length} expired product{grouped.get("expired")?.length === 1 ? "" : "s"} need review.
          </span>
        </div>
      ) : null}
    </div>
  );
}
