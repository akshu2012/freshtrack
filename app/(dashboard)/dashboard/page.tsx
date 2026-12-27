"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Package, AlertTriangle, Clock3, ShieldCheck, Wallet, ArrowRight, ScanLine, Brain, ShoppingCart, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/ui/ui";
import { listProducts } from "@/lib/products/actions";
import { getSettings } from "@/lib/settings/actions";
import { listActivity } from "@/lib/activity/actions";
import { daysUntilExpiry, formatCurrency, formatDate } from "@/lib/format";
import type { ProductWithCategory } from "@/lib/products/actions";
import type { SettingsRow, ActivityRow } from "@/lib/supabase/data";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

function todayInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

const COLORS = ["#176B45", "#31A36B", "#6DA85A", "#C99A4E", "#B46B6B", "#4E7FBF", "#7C8A82"];

export default function DashboardPage() {
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productRows, settingsRow, activityRows] = await Promise.all([
        listProducts(),
        getSettings(),
        listActivity(8),
      ]);
      setProducts(productRows);
      setSettings(settingsRow);
      setActivity(activityRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the dashboard.");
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

  const stats = useMemo(() => {
    let expired = 0;
    let soon = 0;
    let safe = 0;
    let noExpiry = 0;
    let totalQuantity = 0;
    let inventoryValue = 0;
    let wastedValue = 0;

    for (const product of products) {
      totalQuantity += Number(product.quantity || 0);
      inventoryValue += Number(product.purchase_price || 0) * Number(product.quantity || 0);
      const days = daysUntilExpiry(product.expiry_date, today);
      if (days !== null && days < 0) {
        wastedValue += Number(product.purchase_price || 0) * Number(product.quantity || 0);
      }
      if (days === null) noExpiry += 1;
      else if (days < 0) expired += 1;
      else if (days <= warningDays) soon += 1;
      else safe += 1;
    }

    return { expired, soon, safe, noExpiry, totalQuantity, inventoryValue, wastedValue };
  }, [products, today, warningDays]);

  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      const name = product.categories?.category_name ?? "Uncategorised";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return Array.from(counts, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [products]);

  const monthlyExpiry = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      if (!product.expiry_date) continue;
      const month = product.expiry_date.slice(0, 7);
      counts.set(month, (counts.get(month) ?? 0) + 1);
    }
    return Array.from(counts, ([month, count]) => ({ month, count })).sort((a, b) => a.month.localeCompare(b.month)).slice(-8);
  }, [products]);

  const upcoming = useMemo(() => {
    return products
      .filter((product) => {
        const days = daysUntilExpiry(product.expiry_date, today);
        return days !== null && days >= 0 && days <= 30;
      })
      .sort((a, b) => (a.expiry_date ?? "").localeCompare(b.expiry_date ?? ""))
      .slice(0, 6);
  }, [products, today]);

  const cards = [
    { label: "Total products", value: products.length, icon: Package, tone: "green" },
    { label: "Expired", value: stats.expired, icon: AlertTriangle, tone: "red" },
    { label: "Expiring soon", value: stats.soon, icon: Clock3, tone: "amber" },
    { label: "Safe", value: stats.safe, icon: ShieldCheck, tone: "green" },
    { label: "Inventory value", value: formatCurrency(stats.inventoryValue, settings?.currency || "LKR"), icon: Wallet, tone: "blue" },
    { label: "Wasted value", value: formatCurrency(stats.wastedValue, settings?.currency || "LKR"), icon: Trash2, tone: "red" },
  ];

  if (loading) {
    return (
      <div className="card" style={{ padding: 40, textAlign: "center" }}>
        <span className="spinner" />
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Overview</h1>
        <p className="muted small" style={{ margin: "6px 0 0" }}>
          Signed in. Your inventory is private to your account.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14, marginBottom: 22 }}>
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div className="card" style={{ padding: 18 }} key={card.label}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                <div>
                  <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700 }}>
                    {card.label}
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8 }}>{card.value}</div>
                </div>
                <div className="feature-icon" style={{ width: 38, height: 38, marginBottom: 0 }}>
                  <Icon size={19} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 18, marginBottom: 18 }}>
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Products by category</h2>
          {categoryData.length === 0 ? (
            <EmptyState title="No products yet">
              Add products to see category distribution.
            </EmptyState>
          ) : (
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={90} label>
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Upcoming expiry</h2>
          {upcoming.length === 0 ? (
            <EmptyState title="Nothing expiring soon">
              Products with expiry dates in the next 30 days will appear here.
            </EmptyState>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {upcoming.map((product) => {
                const days = daysUntilExpiry(product.expiry_date, today);
                return (
                  <div key={product.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, paddingBottom: 10, borderBottom: "1px solid #eef1ee" }}>
                    <div>
                      <strong style={{ fontSize: 14 }}>{product.product_name}</strong>
                      <div className="tiny muted">{formatDate(product.expiry_date)}</div>
                    </div>
                    <span className="badge badge-amber">{days === 0 ? "Today" : `${days} days`}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Monthly expiry dates</h2>
          {monthlyExpiry.length === 0 ? (
            <EmptyState title="No expiry dates">
              Add expiry dates to see monthly trends.
            </EmptyState>
          ) : (
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyExpiry}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#176B45" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Recent activity</h2>
          {activity.length === 0 ? (
            <EmptyState title="No activity yet">
              Product changes will appear here.
            </EmptyState>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {activity.map((entry) => (
                <div key={entry.id} style={{ paddingBottom: 10, borderBottom: "1px solid #eef1ee" }}>
                  <div className="small" style={{ fontWeight: 600 }}>{entry.description ?? entry.action}</div>
                  <div className="tiny muted">{formatDate(entry.created_at.slice(0, 10))}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Quick actions</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/scan" className="btn btn-primary btn-sm">
            <ScanLine size={15} /> Scan product <ArrowRight size={15} />
          </Link>
          <Link href="/products" className="btn btn-secondary btn-sm">
            <Package size={15} /> Add or edit products <ArrowRight size={15} />
          </Link>
          <Link href="/assistant" className="btn btn-secondary btn-sm">
            <Brain size={15} /> AI assistant
          </Link>
          <Link href="/shopping" className="btn btn-secondary btn-sm">
            <ShoppingCart size={15} /> Shopping list
          </Link>
          <Link href="/expiry" className="btn btn-secondary btn-sm">
            <Clock3 size={15} /> Review expiry tracker
          </Link>
          <Link href="/reports" className="btn btn-secondary btn-sm">
            <ArrowRight size={15} /> Export reports
          </Link>
          <Link href="/settings" className="btn btn-secondary btn-sm">
            <ArrowRight size={15} /> Adjust settings
          </Link>
        </div>
      </div>
    </div>
  );
}
