"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button, Input, Select, Textarea } from "@/components/ui/ui";
import { createCategory } from "@/lib/products/actions";
import type { CategoryRow, ProductWithCategory } from "@/lib/products/actions";
import {
  isNonEmptyString,
  isValidIsoDate,
  parsePrice,
  parseQuantity,
  normalizeCurrency,
} from "@/lib/validation";

export type ProductFormValues = {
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
};

type Props = {
  categories: CategoryRow[];
  initial?: ProductWithCategory | null;
  submitLabel: string;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  onCancel: () => void;
  onCategoriesChange: (categories: CategoryRow[]) => void;
};

const emptyValues: ProductFormValues = {
  product_name: "",
  description: null,
  category_id: null,
  brand: null,
  quantity: 0,
  unit: "units",
  purchase_price: 0,
  currency: "LKR",
  purchase_date: null,
  expiry_date: null,
  barcode: null,
  image_url: null,
  storage_location: null,
  notes: null,
};

export function ProductForm({
  categories,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  onCategoriesChange,
}: Props) {
  const [values, setValues] = useState<ProductFormValues>(emptyValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  useEffect(() => {
    if (initial) {
      setValues({
        product_name: initial.product_name,
        description: initial.description,
        category_id: initial.category_id,
        brand: initial.brand,
        quantity: Number(initial.quantity ?? 0),
        unit: initial.unit || "units",
        purchase_price: Number(initial.purchase_price ?? 0),
        currency: initial.currency || "LKR",
        purchase_date: initial.purchase_date,
        expiry_date: initial.expiry_date,
        barcode: initial.barcode,
        image_url: initial.image_url,
        storage_location: initial.storage_location,
        notes: initial.notes,
      });
    } else {
      setValues(emptyValues);
    }
  }, [initial]);

  function setField<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};

    if (!isNonEmptyString(values.product_name) || values.product_name.trim().length > 120) {
      next.product_name = "Enter a product name (1 to 120 characters).";
    }
    if (!isNonEmptyString(values.unit) || values.unit.trim().length > 30) {
      next.unit = "Enter a unit (1 to 30 characters).";
    }
    const quantity = parseQuantity(values.quantity);
    if (quantity === null) next.quantity = "Enter a quantity of zero or more.";
    const price = parsePrice(values.purchase_price);
    if (price === null) next.purchase_price = "Enter a price of zero or more.";
    if (!/^[A-Z]{3}$/.test(values.currency)) next.currency = "Use a 3-letter currency code.";

    if (values.purchase_date && !isValidIsoDate(values.purchase_date)) {
      next.purchase_date = "Use a valid date.";
    }
    if (values.expiry_date && !isValidIsoDate(values.expiry_date)) {
      next.expiry_date = "Use a valid date.";
    }
    if (values.purchase_date && values.expiry_date && values.expiry_date < values.purchase_date) {
      next.expiry_date = "Expiry date cannot be before the purchase date.";
    }
    if (values.image_url && !/^https?:\/\//.test(values.image_url)) {
      next.image_url = "Image link must start with http:// or https://.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await onSubmit({
        ...values,
        product_name: values.product_name.trim(),
        description: values.description?.trim() || null,
        brand: values.brand?.trim() || null,
        unit: values.unit.trim(),
        currency: normalizeCurrency(values.currency),
        barcode: values.barcode?.trim() || null,
        image_url: values.image_url?.trim() || null,
        storage_location: values.storage_location?.trim() || null,
        notes: values.notes?.trim() || null,
        quantity: parseQuantity(values.quantity) ?? 0,
        purchase_price: parsePrice(values.purchase_price) ?? 0,
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save the product.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddCategory() {
    if (!newCategoryName.trim()) return;
    setAddingCategory(true);
    try {
      const created = await createCategory({
        category_name: newCategoryName.trim(),
        category_color: "#176B45",
      });
      onCategoriesChange([...categories, created].sort((a, b) => a.category_name.localeCompare(b.category_name)));
      setField("category_id", created.id);
      setNewCategoryName("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add the category.");
    } finally {
      setAddingCategory(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="form-alert form-alert-error" role="alert">
          {formError}
        </div>
      )}

      <div className="field">
        <label className="field-label" htmlFor="product_name">Product name</label>
        <Input
          id="product_name"
          value={values.product_name}
          onChange={(event) => setField("product_name", event.target.value)}
          aria-invalid={Boolean(errors.product_name)}
          disabled={loading}
          required
        />
        {errors.product_name && <span className="field-error">{errors.product_name}</span>}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="category_id">Category</label>
        <Select
          id="category_id"
          value={values.category_id ?? ""}
          onChange={(event) => setField("category_id", event.target.value || null)}
          disabled={loading}
        >
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.category_name}
            </option>
          ))}
        </Select>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <Input
            placeholder="New category name"
            value={newCategoryName}
            onChange={(event) => setNewCategoryName(event.target.value)}
            disabled={loading || addingCategory}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddCategory}
            disabled={loading || addingCategory || !newCategoryName.trim()}
          >
            <Plus size={15} /> Add
          </Button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className="field">
          <label className="field-label" htmlFor="brand">Brand</label>
          <Input
            id="brand"
            value={values.brand ?? ""}
            onChange={(event) => setField("brand", event.target.value)}
            disabled={loading}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="storage_location">Storage location</label>
          <Input
            id="storage_location"
            value={values.storage_location ?? ""}
            onChange={(event) => setField("storage_location", event.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <div className="field">
          <label className="field-label" htmlFor="quantity">Quantity</label>
          <Input
            id="quantity"
            type="number"
            min="0"
            step="0.001"
            value={values.quantity}
            onChange={(event) => setField("quantity", Number(event.target.value))}
            aria-invalid={Boolean(errors.quantity)}
            disabled={loading}
          />
          {errors.quantity && <span className="field-error">{errors.quantity}</span>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="unit">Unit</label>
          <Input
            id="unit"
            value={values.unit}
            onChange={(event) => setField("unit", event.target.value)}
            aria-invalid={Boolean(errors.unit)}
            disabled={loading}
          />
          {errors.unit && <span className="field-error">{errors.unit}</span>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="purchase_price">Purchase price</label>
          <Input
            id="purchase_price"
            type="number"
            min="0"
            step="0.01"
            value={values.purchase_price}
            onChange={(event) => setField("purchase_price", Number(event.target.value))}
            aria-invalid={Boolean(errors.purchase_price)}
            disabled={loading}
          />
          {errors.purchase_price && <span className="field-error">{errors.purchase_price}</span>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className="field">
          <label className="field-label" htmlFor="currency">Currency</label>
          <Input
            id="currency"
            value={values.currency}
            onChange={(event) => setField("currency", event.target.value.toUpperCase())}
            aria-invalid={Boolean(errors.currency)}
            disabled={loading}
            maxLength={3}
          />
          {errors.currency && <span className="field-error">{errors.currency}</span>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="barcode">Barcode</label>
          <Input
            id="barcode"
            value={values.barcode ?? ""}
            onChange={(event) => setField("barcode", event.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className="field">
          <label className="field-label" htmlFor="purchase_date">Purchase date</label>
          <Input
            id="purchase_date"
            type="date"
            value={values.purchase_date ?? ""}
            onChange={(event) => setField("purchase_date", event.target.value || null)}
            aria-invalid={Boolean(errors.purchase_date)}
            disabled={loading}
          />
          {errors.purchase_date && <span className="field-error">{errors.purchase_date}</span>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="expiry_date">Expiry date</label>
          <Input
            id="expiry_date"
            type="date"
            value={values.expiry_date ?? ""}
            onChange={(event) => setField("expiry_date", event.target.value || null)}
            aria-invalid={Boolean(errors.expiry_date)}
            disabled={loading}
          />
          {errors.expiry_date && <span className="field-error">{errors.expiry_date}</span>}
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="image_url">Image link</label>
        <Input
          id="image_url"
          value={values.image_url ?? ""}
          onChange={(event) => setField("image_url", event.target.value)}
          aria-invalid={Boolean(errors.image_url)}
          disabled={loading}
          placeholder="https://"
        />
        {errors.image_url && <span className="field-error">{errors.image_url}</span>}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="description">Description</label>
        <Textarea
          id="description"
          rows={3}
          value={values.description ?? ""}
          onChange={(event) => setField("description", event.target.value)}
          disabled={loading}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="notes">Notes</label>
        <Textarea
          id="notes"
          rows={3}
          value={values.notes ?? ""}
          onChange={(event) => setField("notes", event.target.value)}
          disabled={loading}
        />
      </div>

      <div className="dialog-actions">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
