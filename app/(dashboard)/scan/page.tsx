"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ScanLine, Camera, Loader2, CheckCircle2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/ui";
import { insertProduct, listCategories, createCategory } from "@/lib/products/actions";
import { getSettings } from "@/lib/settings/actions";
import type { CategoryRow } from "@/lib/supabase/data";

type Detected = {
  product_name: string;
  brand: string | null;
  category: string | null;
  barcode: string;
  expiry_date: string | null;
  quantity: number;
  unit: string;
  purchase_price: number;
  currency: string;
  notes: string | null;
};

function parseDateFromText(text: string): string | null {
  const upper = text.toUpperCase();
  // Look for labeled dates: EXP/EXPIRY/BEST BEFORE/USE BY followed by a date.
  const labelRegex = /(EXP(?:IRY|IRES)?|BEST\s*BEFORE|USE\s*BY|BB|BBD)\s*[:\-]?\s*([0-9]{1,4}[./\-][0-9]{1,2}[./\-][0-9]{1,4})/i;
  const m = upper.match(labelRegex);
  const raw = m ? m[2] : null;
  const candidate = raw ?? findAnyDate(upper);
  if (!candidate) return null;
  return normalizeDate(candidate);
}

function findAnyDate(text: string): string | null {
  const m = text.match(/([0-9]{1,4}[./\-][0-9]{1,2}[./\-][0-9]{1,4})/);
  return m ? m[1] : null;
}

function normalizeDate(raw: string): string | null {
  // Try common formats.
  const parts = raw.split(/[./\-]/).map((p) => p.trim());
  if (parts.length !== 3) return null;
  const [a, b, c] = parts.map(Number);
  if (!a || !b || !c) return null;

  let year: number, month: number, day: number;
  // If first part is 4 digits -> YYYY-MM-DD or YYYY-DD-MM (assume MM)
  if (parts[0].length === 4) {
    year = a;
    // decide month/day by range
    if (b > 12 && c <= 12) { day = b; month = c; }
    else { month = b; day = c; }
  } else if (parts[2].length === 4) {
    year = c;
    // day/month ambiguous: prefer DD/MM/YYYY (common on labels) but handle MM/DD
    if (a > 12 && b <= 12) { day = a; month = b; }
    else if (b > 12 && a <= 12) { month = a; day = b; }
    else { day = a; month = b; } // default DD/MM
  } else {
    // 2-digit year
    year = c < 50 ? 2000 + c : 1900 + c;
    if (a > 12 && b <= 12) { day = a; month = b; }
    else if (b > 12 && a <= 12) { month = a; day = b; }
    else { day = a; month = b; }
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  // validate
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return iso;
}

async function lookupBarcode(barcode: string): Promise<Partial<Detected>> {
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(barcode)}.json`);
    if (!res.ok) return {};
    const json = await res.json();
    const p = json?.product;
    if (!p) return {};
    const name = p.product_name || p.product_name_en || p.generic_name || "";
    const brand = p.brands || null;
    const category = (p.categories_tags?.[0] || "").replace(/^en:/, "").replace(/-/g, " ") || null;
    return {
      product_name: name,
      brand,
      category: category ? category.charAt(0).toUpperCase() + category.slice(1) : null,
      barcode,
    };
  } catch {
    return {};
  }
}

export default function ScanPage() {
  const [mode, setMode] = useState<"barcode" | "ocr" | "photo">("barcode");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detected, setDetected] = useState<Detected | null>(null);
  const [scanning, setScanning] = useState(false);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [currency, setCurrency] = useState("LKR");
  const scannerRef = useRef<{ stop: () => Promise<unknown>; clear: () => unknown } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const cats = await listCategories();
        setCategories(cats);
      } catch {}
      try {
        const s = await getSettings();
        if (s?.currency) setCurrency(s.currency);
      } catch {}
    })();
  }, []);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try { await scannerRef.current.stop(); } catch {}
      try { scannerRef.current.clear(); } catch {}
      scannerRef.current = null;
    }
    setScanning(false);
  }, []);

  const startBarcodeScan = useCallback(async () => {
    setError(null);
    setDetected(null);
    setStatus("Starting camera...");
    setScanning(true);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("scan-container");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText: string) => {
          await stopScanner();
          setStatus(`Barcode detected: ${decodedText}. Looking up product...`);
          const info = await lookupBarcode(decodedText);
          setDetected({
            product_name: info.product_name || "",
            brand: info.brand ?? null,
            category: info.category ?? null,
            barcode: decodedText,
            expiry_date: null,
            quantity: 1,
            unit: "units",
            purchase_price: 0,
            currency,
            notes: null,
          });
          setStatus("Confirm the details and save.");
        },
        () => {}
      );
      setStatus("Point the camera at a barcode.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the camera. Check permissions.");
      setScanning(false);
    }
  }, [currency, stopScanner]);

  useEffect(() => {
    return () => { void stopScanner(); };
  }, [stopScanner]);

  async function handleOcrFile(file: File) {
    setError(null);
    setDetected(null);
    setOcrRunning(true);
    setStatus("Running OCR on the image...");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const text = data.text || "";
      const date = parseDateFromText(text);
      if (!date) {
        setError("No clear expiry date found. Please enter it manually or try a clearer photo.");
      } else {
        setStatus(`Detected expiry date: ${date}. Confirm and save.`);
      }
      setDetected({
        product_name: "",
        brand: null,
        category: null,
        barcode: "",
        expiry_date: date,
        quantity: 1,
        unit: "units",
        purchase_price: 0,
        currency,
        notes: `OCR text: ${text.slice(0, 200).replace(/\n/g, " ")}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "OCR failed.");
    } finally {
      setOcrRunning(false);
    }
  }

  async function handlePhotoFile(file: File) {
    setError(null);
    setDetected(null);
    setOcrRunning(true);
    setStatus("Analyzing photo with AI...");
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/scan-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "AI scan failed.");
        return;
      }
      setDetected({
        product_name: json.product_name || "",
        brand: json.brand ?? null,
        category: json.category ?? null,
        barcode: "",
        expiry_date: json.expiry_date ?? null,
        quantity: 1,
        unit: "units",
        purchase_price: 0,
        currency,
        notes: json.notes ?? null,
      });
      setStatus("Review the detected details and save.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI scan failed.");
    } finally {
      setOcrRunning(false);
    }
  }

  async function handleSave() {
    if (!detected) return;
    if (!detected.product_name.trim() && !detected.barcode) {
      setError("Enter a product name before saving.");
      return;
    }
    try {
      let categoryId: string | null = null;
      if (detected.category) {
        const existing = categories.find((c) => c.category_name.toLowerCase() === detected.category!.toLowerCase());
        if (existing) categoryId = existing.id;
        else {
          try {
            const created = await createCategory({ category_name: detected.category, category_color: "#176B45" });
            setCategories((prev) => [...prev, created]);
            categoryId = created.id;
          } catch { categoryId = null; }
        }
      }
      const name = detected.product_name.trim() || `Scanned product ${detected.barcode}`;
      await insertProduct({
        product_name: name,
        brand: detected.brand,
        category_id: categoryId,
        quantity: detected.quantity,
        unit: detected.unit,
        purchase_price: detected.purchase_price,
        currency: detected.currency,
        expiry_date: detected.expiry_date,
        barcode: detected.barcode || null,
        notes: detected.notes,
      });
      setStatus("Saved to inventory.");
      setDetected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product.");
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Scan Product</h1>
        <p className="muted small" style={{ margin: "6px 0 0" }}>
          Scan a barcode or photograph a label. Review the detected details before saving.
        </p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        <Button variant={mode === "barcode" ? "primary" : "secondary"} size="sm" onClick={() => { void stopScanner(); setMode("barcode"); setDetected(null); setError(null); setStatus(null); }}>
          <ScanLine size={15} /> Barcode
        </Button>
        <Button variant={mode === "ocr" ? "primary" : "secondary"} size="sm" onClick={() => { void stopScanner(); setMode("ocr"); setDetected(null); setError(null); setStatus(null); }}>
          <Camera size={15} /> Label OCR
        </Button>
        <Button variant={mode === "photo" ? "primary" : "secondary"} size="sm" onClick={() => { void stopScanner(); setMode("photo"); setDetected(null); setError(null); setStatus(null); }}>
          <Camera size={15} /> Photo (AI)
        </Button>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      {status && <div className="alert alert-info" style={{ marginBottom: 12 }}>{status}</div>}

      {mode === "barcode" && (
        <div className="card" style={{ padding: 18, marginBottom: 18 }}>
          <div id="scan-container" ref={containerRef} style={{ width: "100%", minHeight: 280 }} />
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {!scanning ? (
              <Button onClick={startBarcodeScan}><Camera size={15} /> Start camera</Button>
            ) : (
              <Button variant="secondary" onClick={stopScanner}>Stop camera</Button>
            )}
          </div>
        </div>
      )}

      {mode === "ocr" && (
        <div className="card" style={{ padding: 18, marginBottom: 18 }}>
          <p className="small muted">Take or choose a photo of the product label. OCR runs in your browser.</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void handleOcrFile(f);
            }}
          />
          <Button onClick={() => fileInputRef.current?.click()} disabled={ocrRunning}>
            {ocrRunning ? <Loader2 size={15} className="spin" /> : <Camera size={15} />} {ocrRunning ? "Processing..." : "Capture label"}
          </Button>
        </div>
      )}

      {mode === "photo" && (
        <div className="card" style={{ padding: 18, marginBottom: 18 }}>
          <p className="small muted">Take a photo of the product. AI extracts name, brand, category and expiry date. Requires GEMINI_API_KEY.</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void handlePhotoFile(f);
            }}
          />
          <Button onClick={() => fileInputRef.current?.click()} disabled={ocrRunning}>
            {ocrRunning ? <Loader2 size={15} className="spin" /> : <Camera size={15} />} {ocrRunning ? "Processing..." : "Capture photo"}
          </Button>
        </div>
      )}

      {detected && (
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Review detected details</h2>
          <div style={{ display: "grid", gap: 10 }}>
            <label className="field">
              <span className="field-label">Product name</span>
              <input className="input" value={detected.product_name} onChange={(e) => setDetected({ ...detected, product_name: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">Brand</span>
              <input className="input" value={detected.brand ?? ""} onChange={(e) => setDetected({ ...detected, brand: e.target.value || null })} />
            </label>
            <label className="field">
              <span className="field-label">Category</span>
              <input className="input" value={detected.category ?? ""} onChange={(e) => setDetected({ ...detected, category: e.target.value || null })} placeholder="e.g. Dairy" />
            </label>
            <label className="field">
              <span className="field-label">Barcode</span>
              <input className="input" value={detected.barcode} onChange={(e) => setDetected({ ...detected, barcode: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">Expiry date</span>
              <input className="input" type="date" value={detected.expiry_date ?? ""} onChange={(e) => setDetected({ ...detected, expiry_date: e.target.value || null })} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <label className="field">
                <span className="field-label">Quantity</span>
                <input className="input" type="number" min="0" value={detected.quantity} onChange={(e) => setDetected({ ...detected, quantity: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span className="field-label">Unit</span>
                <input className="input" value={detected.unit} onChange={(e) => setDetected({ ...detected, unit: e.target.value })} />
              </label>
              <label className="field">
                <span className="field-label">Price</span>
                <input className="input" type="number" min="0" step="0.01" value={detected.purchase_price} onChange={(e) => setDetected({ ...detected, purchase_price: Number(e.target.value) })} />
              </label>
            </div>
            {detected.notes && (
              <p className="tiny muted">{detected.notes}</p>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <Button onClick={handleSave}><CheckCircle2 size={15} /> Save to inventory</Button>
            <Button variant="secondary" onClick={() => setDetected(null)}>Cancel</Button>
          </div>
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <Link href="/products" className="btn btn-secondary btn-sm"><ArrowLeft size={15} /> Back to products</Link>
      </div>
    </div>
  );
}
