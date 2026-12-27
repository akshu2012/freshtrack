"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Button, EmptyState } from "@/components/ui/ui";
import { listProducts } from "@/lib/products/actions";
import { listCategories } from "@/lib/products/actions";
import { listActivity } from "@/lib/activity/actions";
import { daysUntilExpiry, formatCurrency } from "@/lib/format";
import type { ProductWithCategory } from "@/lib/products/actions";
import type { CategoryRow, ActivityRow, SettingsRow } from "@/lib/supabase/data";
import { getSettings } from "@/lib/settings/actions";

const COLORS = ["#176B45", "#31A36B", "#6DA85A", "#C99A4E", "#B46B6B", "#4E7FBF", "#7C8A82", "#A06CD5"];

function todayInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export default function AnalyticsPage() {
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productRows, categoryRows, settingsRow, activityRows] = await Promise.all([
        listProducts(),
        listCategories(),
        getSettings(),
        listActivity(100),
      ]);
      setProducts(productRows);
      setCategories(categoryRows);
      setSettings(settingsRow);
      setActivity(activityRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const timezone = settings?.timezone || "Asia/Colombo";
  const today = todayInTimezone(timezone);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (categoryId && product.category_id !== categoryId) return false;
      if (from && (!product.expiry_date || product.expiry_date < from)) return false;
      if (to && (!product.expiry_date || product.expiry_date > to)) return false;
      return true;
    });
  }, [products, categoryId, from, to]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of filteredProducts) {
      const name = product.categories?.category_name ?? "Uncategorised";
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filteredProducts]);

  const categoryQuantity = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of filteredProducts) {
      const name = product.categories?.category_name ?? "Uncategorised";
      map.set(name, (map.get(name) ?? 0) + Number(product.quantity || 0));
    }
    return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filteredProducts]);

  const categoryValue = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of filteredProducts) {
      const name = product.categories?.category_name ?? "Uncategorised";
      map.set(name, (map.get(name) ?? 0) + Number(product.purchase_price || 0) * Number(product.quantity || 0));
    }
    return Array.from(map, ([name, value]) => ({ name, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value);
  }, [filteredProducts]);

  const statusData = useMemo(() => {
    let expired = 0;
    let soon = 0;
    let safe = 0;
    let noExpiry = 0;
    for (const product of filteredProducts) {
      const days = daysUntilExpiry(product.expiry_date, today);
      if (days === null) noExpiry += 1;
      else if (days < 0) expired += 1;
      else if (days <= (settings?.expiry_warning_days ?? 3)) soon += 1;
      else safe += 1;
    }
    return [
      { name: "Expired", value: expired },
      { name: "Expiring soon", value: soon },
      { name: "Safe", value: safe },
      { name: "No expiry", value: noExpiry },
    ].filter((item) => item.value > 0);
  }, [filteredProducts, today, settings]);

  const upcomingTrend = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of filteredProducts) {
      const days = daysUntilExpiry(product.expiry_date, today);
      if (days === null || days < 0 || days > 30) continue;
      const bucket = days <= 3 ? `${days}d` : days <= 7 ? "4-7d" : "8-30d";
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
    }
    const order = ["0d", "1d", "2d", "3d", "4-7d", "8-30d"];
    return order
      .map((label) => ({ label, count: counts.get(label) ?? 0 }))
      .filter((item) => item.count > 0 || order.indexOf(item.label) < 4);
  }, [filteredProducts, today]);

  const monthlyCreated = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of filteredProducts) {
      const month = product.created_at.slice(0, 7);
      map.set(month, (map.get(month) ?? 0) + 1);
    }
    return Array.from(map, ([month, count]) => ({ month, count })).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);
  }, [filteredProducts]);

  const wasteTrend = useMemo(() => {
    const map = new Map<string, { expired: number; value: number }>();
    for (const product of filteredProducts) {
      const days = daysUntilExpiry(product.expiry_date, today);
      if (days === null || days >= 0) continue;
      const month = product.expiry_date?.slice(0, 7) ?? "Unknown";
      const current = map.get(month) ?? { expired: 0, value: 0 };
      current.expired += 1;
      current.value += Number(product.purchase_price || 0) * Number(product.quantity || 0);
      map.set(month, current);
    }
    return Array.from(map, ([month, data]) => ({ month, expired: data.expired, value: Math.round(data.value * 100) / 100 })).sort((a, b) => a.month.localeCompare(b.month));
  }, [filteredProducts, today]);

  const activityByMonth = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of activity) {
      const month = entry.created_at.slice(0, 7);
      map.set(month, (map.get(month) ?? 0) + 1);
    }
    return Array.from(map, ([month, count]) => ({ month, count })).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);
  }, [activity]);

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
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Analytics</h1>
        <p className="muted small" style={{ margin: "6px 0 0" }}>
          Charts use your actual inventory data.
        </p>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 12, alignItems: "end" }}>
          <div>
            <label className="field-label">Category</label>
            <select className="input" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.category_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Expiry from</label>
            <input className="input" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </div>
          <div>
            <label className="field-label">Expiry to</label>
            <input className="input" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setCategoryId("");
              setFrom("");
              setTo("");
            }}
          >
            Clear
          </Button>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <EmptyState title="No data for these filters">
          Add products or change the filters to see analytics.
        </EmptyState>
      ) : (
        <div style={{ display: "grid", gap: 18 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Products by category</h2>
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryCounts} dataKey="value" nameKey="name" outerRadius={90} label>
                      {categoryCounts.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Expired vs safe</h2>
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={90} label>
                      {statusData.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Quantity by category</h2>
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryQuantity}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#31A36B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Inventory value by category</h2>
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryValue}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(Number(value), settings?.currency || "LKR")} />
                    <Bar dataKey="value" fill="#176B45" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Upcoming expiry trend</h2>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={upcomingTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#C98A2E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Monthly inventory activity</h2>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyCreated}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#176B45" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Product waste trend</h2>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wasteTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="expired" fill="#C75B55" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Account activity</h2>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={activityByMonth}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#4E7FBF" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
