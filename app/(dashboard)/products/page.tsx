"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, Trash2, Pencil, Eye, Upload } from "lucide-react";
import { Button, Dialog, EmptyState } from "@/components/ui/ui";
import { ProductForm, type ProductFormValues } from "@/components/products/ProductForm";
import {
  listProducts,
  listCategories,
  insertProduct,
  updateProduct,
  deleteProduct,
  createCategory,
  type ProductWithCategory,
} from "@/lib/products/actions";
import { getSettings } from "@/lib/settings/actions";
import { writeCache, readCache } from "@/lib/database";
import { daysUntilExpiry, statusBadge, formatCurrency, formatDate } from "@/lib/format";
import { matchesStatus } from "@/lib/supabase/data";
import type { CategoryRow, SettingsRow } from "@/lib/supabase/data";

const PAGE_SIZE = 12;

function todayInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("name_asc");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailsTarget, setDetailsTarget] = useState<ProductWithCategory | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [editing, setEditing] = useState<ProductWithCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductWithCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setOffline(false);
    try {
      const [productRows, categoryRows, settingsRow] = await Promise.all([
        listProducts(),
        listCategories(),
        getSettings(),
      ]);
      setProducts(productRows);
      setCategories(categoryRows);
      setSettings(settingsRow);
      try {
        await writeCache(
          (await (await import("@/lib/supabase/client")).getSupabaseBrowserClient().auth.getUser()).data.user?.id ?? "",
          productRows.map((product) => ({
            id: product.id,
            user_id: product.user_id,
            product_name: product.product_name,
            quantity: Number(product.quantity),
            expiry_date: product.expiry_date,
            updated_at: product.updated_at,
          }))
        );
      } catch {
        // Cache writing is optional.
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load products.");
      try {
        const cached = await readCache(window.localStorage.getItem("freshtrack-cache-user") ?? "");
        if (cached.length > 0) {
          setOffline(true);
        }
      } catch {
        // Ignore cache errors.
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const timezone = settings?.timezone || "Asia/Colombo";
  const today = todayInTimezone(timezone);

  const filtered = useMemo(() => {
    const rows = products.filter((product) => {
      if (search.trim() && !product.product_name.toLowerCase().includes(search.trim().toLowerCase())) {
        return false;
      }
      if (categoryId && product.category_id !== categoryId) return false;
      if (from && (!product.expiry_date || product.expiry_date < from)) return false;
      if (to && (!product.expiry_date || product.expiry_date > to)) return false;
      return matchesStatus(product.expiry_date, today, status as never);
    });

    rows.sort((a, b) => {
      switch (sort) {
        case "name_desc":
          return b.product_name.localeCompare(a.product_name);
        case "expiry_desc":
          return (b.expiry_date ?? "9999").localeCompare(a.expiry_date ?? "9999");
        case "expiry_asc":
          return (a.expiry_date ?? "9999").localeCompare(b.expiry_date ?? "9999");
        case "quantity_desc":
          return Number(b.quantity) - Number(a.quantity);
        case "value_desc":
          return Number(b.purchase_price) * Number(b.quantity) - Number(a.purchase_price) * Number(a.quantity);
        default:
          return a.product_name.localeCompare(b.product_name);
      }
    });

    return rows;
  }, [products, search, categoryId, status, from, to, sort, today]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  async function handleSave(values: ProductFormValues) {
    setSaving(true);
    try {
      if (editing) {
        const updated = await updateProduct(editing.id, values);
        setProducts((current) => current.map((product) => (product.id === editing.id ? updated : product)));
      } else {
        const created = await insertProduct(values);
        setProducts((current) => [...current, created].sort((a, b) => a.product_name.localeCompare(b.product_name)));
      }
      setDialogOpen(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteProduct(deleteTarget.id, deleteTarget.product_name);
      setProducts((current) => current.filter((product) => product.id !== deleteTarget.id));
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(product: ProductWithCategory) {
    setEditing(product);
    setDialogOpen(true);
  }

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setSaving(true);
    setError(null);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) throw new Error("The CSV file is empty.");

      const header = rows[0].map((cell) => cell.trim().toLowerCase());
      const nameIndex = header.indexOf("product_name");
      if (nameIndex < 0) throw new Error("The CSV must include a product_name column.");

      const getValue = (row: string[], name: string) => {
        const index = header.indexOf(name);
        return index >= 0 ? (row[index] ?? "").trim() : "";
      };

      let imported = 0;
      const errors: string[] = [];
      for (let i = 1; i < rows.length; i += 1) {
        const row = rows[i];
        if (row.every((cell) => cell.trim() === "")) continue;
        const productName = getValue(row, "product_name");
        if (!productName) {
          errors.push(`Row ${i + 1}: missing product_name.`);
          continue;
        }

        const quantity = Number(getValue(row, "quantity") || 0);
        const price = Number(getValue(row, "purchase_price") || 0);
        if (!Number.isFinite(quantity) || quantity < 0) {
          errors.push(`Row ${i + 1}: invalid quantity.`);
          continue;
        }
        if (!Number.isFinite(price) || price < 0) {
          errors.push(`Row ${i + 1}: invalid purchase price.`);
          continue;
        }

        const categoryName = getValue(row, "category");
        let categoryId: string | null = null;
        if (categoryName) {
          const existing = categories.find(
            (category) => category.category_name.toLowerCase() === categoryName.toLowerCase()
          );
          if (existing) categoryId = existing.id;
          else {
            try {
              const created = await createCategory({ category_name: categoryName, category_color: "#176B45" });
              setCategories((current) => [...current, created].sort((a, b) => a.category_name.localeCompare(b.category_name)));
              categoryId = created.id;
            } catch {
              categoryId = null;
            }
          }
        }

        try {
          const created = await insertProduct({
            product_name: productName,
            quantity,
            unit: getValue(row, "unit") || "units",
            purchase_price: price,
            currency: (getValue(row, "currency") || settings?.currency || "LKR").toUpperCase(),
            purchase_date: getValue(row, "purchase_date") || null,
            expiry_date: getValue(row, "expiry_date") || null,
            brand: getValue(row, "brand") || null,
            storage_location: getValue(row, "storage_location") || null,
            notes: getValue(row, "notes") || null,
            category_id: categoryId,
          });
          setProducts((current) => [...current, created].sort((a, b) => a.product_name.localeCompare(b.product_name)));
          imported += 1;
        } catch (err) {
          errors.push(`Row ${i + 1}: ${err instanceof Error ? err.message : "could not import."}`);
        }
      }

      if (errors.length > 0) {
        setError(`Imported ${imported} product${imported === 1 ? "" : "s"}. ${errors.slice(0, 5).join(" ")}`);
      } else {
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import the CSV file.");
    } finally {
      setSaving(false);
    }
  }

  function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let current: string[] = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (char === '"' && next === '"') {
          field += '"';
          i += 1;
        } else if (char === '"') {
          inQuotes = false;
        } else {
          field += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        current.push(field);
        field = "";
      } else if (char === "\n") {
        current.push(field);
        rows.push(current);
        current = [];
        field = "";
      } else if (char !== "\r") {
        field += char;
      }
    }

    if (field !== "" || current.length > 0) {
      current.push(field);
      rows.push(current);
    }

    return rows.filter((row) => row.some((cell) => cell.trim() !== ""));
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>My Products</h1>
          <p className="muted small" style={{ margin: "6px 0 0" }}>
            {products.length} product{products.length === 1 ? "" : "s"} in your inventory.
            {offline && " Showing cached data because the server could not be reached."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={saving}>
            <Upload size={17} /> Import CSV
          </Button>
          <Button onClick={openCreate}>
            <Plus size={17} /> Add product
          </Button>
        </div>
        <input ref={fileInputRef} type="file" accept=".csv,text/csv" style={{ display: "none" }} onChange={handleImportFile} />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", gap: 12 }}>
          <div style={{ position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: 13, color: "#78867d" }} />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search products"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="input"
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.category_name}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="expired">Expired</option>
            <option value="today">Expires today</option>
            <option value="soon">Expiring soon</option>
            <option value="safe">Safe</option>
            <option value="no_expiry">No expiry</option>
          </select>
          <input
            className="input"
            type="date"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
            aria-label="Expiry from"
          />
          <input
            className="input"
            type="date"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
            aria-label="Expiry to"
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
          <select
            className="input"
            style={{ width: 220 }}
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="name_asc">Name A to Z</option>
            <option value="name_desc">Name Z to A</option>
            <option value="expiry_asc">Expiry soonest</option>
            <option value="expiry_desc">Expiry latest</option>
            <option value="quantity_desc">Highest quantity</option>
            <option value="value_desc">Highest value</option>
          </select>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearch("");
              setCategoryId("");
              setStatus("all");
              setFrom("");
              setTo("");
              setSort("name_asc");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 40, textAlign: "center" }}>
          <span className="spinner" />
        </div>
      ) : products.length === 0 ? (
        <EmptyState title="No products yet" action={<Button onClick={openCreate}>Add your first product</Button>}>
          Add the items you want to track, including expiry dates and quantities.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching products">
          Try a different search or clear the filters.
        </EmptyState>
      ) : (
        <>
          <div className="card table-wrap desktop-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th>Value</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((product) => {
                  const days = daysUntilExpiry(product.expiry_date, today);
                  const badge = statusBadge(days);
                  return (
                    <tr key={product.id}>
                      <td>
                        <strong>{product.product_name}</strong>
                        {product.brand && <div className="tiny muted">{product.brand}</div>}
                      </td>
                      <td>{product.categories?.category_name ?? "—"}</td>
                      <td>
                        {product.quantity} {product.unit}
                      </td>
                      <td>{formatDate(product.expiry_date)}</td>
                      <td>
                        <span className={`badge badge-${badge.tone}`}>{badge.text}</span>
                      </td>
                      <td>{formatCurrency(Number(product.purchase_price) * Number(product.quantity), product.currency)}</td>
                      <td>
                        <div className="table-actions">
                          <Button variant="ghost" size="sm" onClick={() => setDetailsTarget(product)} aria-label={`View ${product.product_name}`}>
                            <Eye size={15} />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(product)} aria-label={`Edit ${product.product_name}`}>
                            <Pencil size={15} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Delete ${product.product_name}`}
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list" style={{ gap: 12 }}>
            {pageRows.map((product) => {
              const days = daysUntilExpiry(product.expiry_date, today);
              const badge = statusBadge(days);
              return (
                <div className="card" style={{ padding: 16 }} key={product.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <strong>{product.product_name}</strong>
                      <div className="small muted">{product.categories?.category_name ?? "No category"}</div>
                    </div>
                    <span className={`badge badge-${badge.tone}`}>{badge.text}</span>
                  </div>
                  <div className="small" style={{ display: "grid", gap: 4, marginTop: 10 }}>
                    <span>Quantity: {product.quantity} {product.unit}</span>
                    <span>Expiry: {formatDate(product.expiry_date)}</span>
                    <span>Value: {formatCurrency(Number(product.purchase_price) * Number(product.quantity), product.currency)}</span>
                  </div>
                  <div className="table-actions" style={{ marginTop: 12 }}>
                    <Button variant="secondary" size="sm" onClick={() => setDetailsTarget(product)}>
                      <Eye size={15} /> View
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => openEdit(product)}>
                      <Pencil size={15} /> Edit
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => setDeleteTarget(product)}>
                      <Trash2 size={15} /> Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, flexWrap: "wrap", gap: 12 }}>
            <span className="small muted">
              Showing {(currentPage - 1) * PAGE_SIZE + 1} to {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <Button variant="secondary" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit product" : "Add product"}
        description={editing ? "Update the product details." : "Record a new item in your inventory."}
        wide
      >
        <ProductForm
          categories={categories}
          initial={editing}
          submitLabel={editing ? "Save changes" : "Add product"}
          onSubmit={handleSave}
          onCancel={() => {
            setDialogOpen(false);
            setEditing(null);
          }}
          onCategoriesChange={setCategories}
        />
      </Dialog>

      <Dialog
        open={Boolean(detailsTarget)}
        onClose={() => setDetailsTarget(null)}
        title={detailsTarget?.product_name ?? "Product details"}
        description="Full product information."
        wide
      >
        {detailsTarget && (
          <div style={{ display: "grid", gap: 10 }}>
            <div><strong>Category:</strong> {detailsTarget.categories?.category_name ?? "—"}</div>
            <div><strong>Brand:</strong> {detailsTarget.brand ?? "—"}</div>
            <div><strong>Quantity:</strong> {detailsTarget.quantity} {detailsTarget.unit}</div>
            <div><strong>Purchase price:</strong> {formatCurrency(Number(detailsTarget.purchase_price), detailsTarget.currency)}</div>
            <div><strong>Purchase date:</strong> {formatDate(detailsTarget.purchase_date)}</div>
            <div><strong>Expiry date:</strong> {formatDate(detailsTarget.expiry_date)}</div>
            <div><strong>Barcode:</strong> {detailsTarget.barcode ?? "—"}</div>
            <div><strong>Storage location:</strong> {detailsTarget.storage_location ?? "—"}</div>
            <div><strong>Description:</strong> {detailsTarget.description ?? "—"}</div>
            <div><strong>Notes:</strong> {detailsTarget.notes ?? "—"}</div>
            {detailsTarget.image_url && (
              <div>
                <strong>Image:</strong>{" "}
                <a href={detailsTarget.image_url} target="_blank" rel="noreferrer" className="link">
                  Open image
                </a>
              </div>
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete product?"
        description={`This will permanently remove ${deleteTarget?.product_name ?? "this product"} from your inventory.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={saving}>
              {saving ? "Deleting…" : "Delete"}
            </Button>
          </>
        }
      >
        <p className="small muted" style={{ margin: 0 }}>
          This action cannot be undone.
        </p>
      </Dialog>
    </div>
  );
}
