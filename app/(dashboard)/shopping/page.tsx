"use client";

import { useCallback, useEffect, useState } from "react";
import { ShoppingCart, Plus, Trash2, Check, Package } from "lucide-react";
import { Button } from "@/components/ui/ui";
import {
  listShoppingItems,
  addShoppingItem,
  toggleShoppingItem,
  deleteShoppingItem,
} from "@/lib/shopping/actions";
import { listProducts } from "@/lib/products/actions";

import type { ShoppingItem } from "@/types/database";
import type { ProductWithCategory } from "@/lib/products/actions";

export default function ShoppingPage() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState(1);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listShoppingItems());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load shopping list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const created = await addShoppingItem({ item_name: newName, quantity: newQty });
      setItems((prev) => [created, ...prev]);
      setNewName("");
      setNewQty(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: ShoppingItem) {
    try {
      await toggleShoppingItem(item.id, !item.is_purchased);
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_purchased: !i.is_purchased } : i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update item.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteShoppingItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete item.");
    }
  }

  async function addLowStock() {
    setSaving(true);
    setError(null);
    try {
      const products = await listProducts();
      const threshold = 2;
      const existingNames = new Set(items.map((i) => i.item_name.toLowerCase()));
      const low = products.filter((p: ProductWithCategory) => Number(p.quantity) <= threshold);
      let added = 0;
      for (const p of low) {
        if (existingNames.has(p.product_name.toLowerCase())) continue;
        const created = await addShoppingItem({ item_name: p.product_name, quantity: 1, unit: p.unit, notes: `Low stock: ${p.quantity} ${p.unit} left` });
        setItems((prev) => [created, ...prev]);
        existingNames.add(p.product_name.toLowerCase());
        added += 1;
      }
      if (added === 0) setError("No new low-stock items to add.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add low-stock items.");
    } finally {
      setSaving(false);
    }
  }

  const remaining = items.filter((i) => !i.is_purchased).length;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Shopping List</h1>
          <p className="muted small" style={{ margin: "6px 0 0" }}>
            {remaining} item{remaining === 1 ? "" : "s"} to buy.
          </p>
        </div>
        <Button variant="secondary" onClick={addLowStock} disabled={saving}>
          <Package size={15} /> Add low-stock items
        </Button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <form onSubmit={handleAdd} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input className="input" style={{ flex: 2, minWidth: 180 }} placeholder="Item name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <input className="input" style={{ width: 90 }} type="number" min="1" value={newQty} onChange={(e) => setNewQty(Number(e.target.value))} />
          <Button type="submit" disabled={saving || !newName.trim()}>
            <Plus size={15} /> Add
          </Button>
        </form>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 40, textAlign: "center" }}><span className="spinner" /></div>
      ) : items.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: "center" }}>
          <ShoppingCart size={32} style={{ color: "#78867d" }} />
          <p className="muted small" style={{ marginTop: 8 }}>Your shopping list is empty.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          {items.map((item) => (
            <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: 14, borderBottom: "1px solid #eef1ee" }}>
              <button
                type="button"
                onClick={() => void handleToggle(item)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  border: "1px solid #cfd8d2",
                  background: item.is_purchased ? "#176B45" : "#fff",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                }}
                aria-label={item.is_purchased ? "Mark not purchased" : "Mark purchased"}
              >
                {item.is_purchased && <Check size={14} />}
              </button>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, textDecoration: item.is_purchased ? "line-through" : "none", color: item.is_purchased ? "#78867d" : "#1f2a24" }}>
                  {item.item_name}
                </div>
                <div className="tiny muted">
                  {item.quantity} {item.unit}{item.notes ? ` · ${item.notes}` : ""}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => void handleDelete(item.id)} aria-label="Delete">
                <Trash2 size={15} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
