"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { Button, EmptyState } from "@/components/ui/ui";
import { listProducts } from "@/lib/products/actions";
import { listCategories } from "@/lib/products/actions";
import { getSettings } from "@/lib/settings/actions";
import { daysUntilExpiry, formatDate, formatCurrency, toCsv, downloadCsv } from "@/lib/format";
import type { ProductWithCategory } from "@/lib/products/actions";
import type { CategoryRow, SettingsRow } from "@/lib/supabase/data";

type ReportType = "inventory" | "expired" | "upcoming" | "category" | "value";

const REPORT_LABELS: Record<ReportType, string> = {
  inventory: "Inventory report",
  expired: "Expired products report",
  upcoming: "Upcoming expiry report",
  category: "Category report",
  value: "Inventory value report",
};

export default function ReportsPage() {
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportType, setReportType] = useState<ReportType>("inventory");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productRows, categoryRows, settingsRow] = await Promise.all([
        listProducts(),
        listCategories(),
        getSettings(),
      ]);
      setProducts(productRows);
      setCategories(categoryRows);
      setSettings(settingsRow);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const timezone = settings?.timezone || "Asia/Colombo";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (categoryId && product.category_id !== categoryId) return false;
      if (from && (!product.expiry_date || product.expiry_date < from)) return false;
      if (to && (!product.expiry_date || product.expiry_date > to)) return false;
      return true;
    });
  }, [products, categoryId, from, to]);

  const reportProducts = useMemo(() => {
    if (reportType === "expired") {
      return filteredProducts.filter((product) => {
        const days = daysUntilExpiry(product.expiry_date, today);
        return days !== null && days < 0;
      });
    }
    if (reportType === "upcoming") {
      return filteredProducts.filter((product) => {
        const days = daysUntilExpiry(product.expiry_date, today);
        return days !== null && days >= 0 && days <= 30;
      });
    }
    return filteredProducts;
  }, [filteredProducts, reportType, today]);

  const categoryReport = useMemo(() => {
    const map = new Map<string, { category: string; products: number; quantity: number; value: number }>();
    for (const product of filteredProducts) {
      const name = product.categories?.category_name ?? "Uncategorised";
      const current = map.get(name) ?? { category: name, products: 0, quantity: 0, value: 0 };
      current.products += 1;
      current.quantity += Number(product.quantity || 0);
      current.value += Number(product.purchase_price || 0) * Number(product.quantity || 0);
      map.set(name, current);
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [filteredProducts]);

  function exportCsv() {
    const currency = settings?.currency || "LKR";
    if (reportType === "category") {
      const rows = [
        ["Category", "Products", "Quantity", "Inventory value"],
        ...categoryReport.map((row) => [row.category, row.products, row.quantity, row.value.toFixed(2)]),
      ];
      downloadCsv(`freshtrack-${reportType}-report.csv`, toCsv(rows));
      return;
    }

    const rows = [
      ["Product", "Category", "Brand", "Quantity", "Unit", "Purchase price", "Currency", "Purchase date", "Expiry date", "Storage location", "Notes"],
      ...reportProducts.map((product) => [
        product.product_name,
        product.categories?.category_name ?? "",
        product.brand ?? "",
        product.quantity,
        product.unit,
        product.purchase_price,
        product.currency || currency,
        product.purchase_date ?? "",
        product.expiry_date ?? "",
        product.storage_location ?? "",
        product.notes ?? "",
      ]),
    ];
    downloadCsv(`freshtrack-${reportType}-report.csv`, toCsv(rows));
  }

  function printReport() {
    window.print();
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
          <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Reports</h1>
          <p className="muted small" style={{ margin: "6px 0 0" }}>
            Export or print your actual inventory data.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </Button>
          <Button variant="secondary" onClick={printReport}>
            <Printer size={15} /> Print
          </Button>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12 }}>
          <div>
            <label className="field-label">Report</label>
            <select className="input" value={reportType} onChange={(event) => setReportType(event.target.value as ReportType)}>
              {Object.entries(REPORT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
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
        </div>
      </div>

      {reportType === "category" ? (
        categoryReport.length === 0 ? (
          <EmptyState title="No category data">
            Add products to generate this report.
          </EmptyState>
        ) : (
          <div className="card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Products</th>
                  <th>Quantity</th>
                  <th>Inventory value</th>
                </tr>
              </thead>
              <tbody>
                {categoryReport.map((row) => (
                  <tr key={row.category}>
                    <td>{row.category}</td>
                    <td>{row.products}</td>
                    <td>{row.quantity}</td>
                    <td>{formatCurrency(row.value, settings?.currency || "LKR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : reportProducts.length === 0 ? (
        <EmptyState title="No products for this report">
          Adjust the filters or add products.
        </EmptyState>
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Expiry</th>
                <th>Status</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {reportProducts.map((product) => {
                const days = daysUntilExpiry(product.expiry_date, today);
                return (
                  <tr key={product.id}>
                    <td>{product.product_name}</td>
                    <td>{product.categories?.category_name ?? "—"}</td>
                    <td>
                      {product.quantity} {product.unit}
                    </td>
                    <td>{formatDate(product.expiry_date)}</td>
                    <td>{days === null ? "No expiry" : days < 0 ? "Expired" : days === 0 ? "Today" : `${days} days`}</td>
                    <td>{formatCurrency(Number(product.purchase_price) * Number(product.quantity), product.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="tiny muted" style={{ marginTop: 12 }}>
        CSV export downloads the filtered data shown here. Printing uses the browser print dialog.
      </p>
    </div>
  );
}
