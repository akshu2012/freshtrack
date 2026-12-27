// Shared formatting helpers.
//
// Expiry dates are stored as plain "YYYY-MM-DD" strings and are compared as
// calendar dates, so a device in another timezone cannot shift the day.

export function startOfDayIso(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function daysUntilExpiry(expiryDate: string | null, todayIso: string): number | null {
  if (!expiryDate) return null;
  return Math.round((startOfDayIso(expiryDate) - startOfDayIso(todayIso)) / 86400000);
}

export function formatDate(isoDate: string | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  if (!isoDate) return "—";
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", options ?? { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatCurrency(amount: number, currency = "LKR"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-LK").format(value);
}

export function statusFromDays(days: number | null): "expired" | "today" | "soon" | "safe" | "unknown" {
  if (days === null) return "unknown";
  if (days < 0) return "expired";
  if (days === 0) return "today";
  if (days <= 3) return "soon";
  return "safe";
}

export function statusLabel(days: number | null): string {
  if (days === null) return "No expiry date";
  if (days < 0) return "Expired";
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Expires in ${days} days`;
}

export function statusBadge(
  days: number | null
): { text: string; tone: "red" | "amber" | "yellow" | "green" | "gray" } {
  if (days === null) return { text: "No expiry", tone: "gray" };
  if (days < 0) return { text: "Expired", tone: "red" };
  if (days === 0) return { text: "Today", tone: "red" };
  if (days === 1) return { text: "Tomorrow", tone: "amber" };
  if (days <= 3) return { text: `${days} days`, tone: "amber" };
  if (days <= 7) return { text: `${days} days`, tone: "yellow" };
  return { text: "Safe", tone: "green" };
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const escape = (value: string | number | null | undefined) => {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  return rows.map((row) => row.map(escape).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
