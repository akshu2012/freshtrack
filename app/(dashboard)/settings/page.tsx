"use client";

import { useCallback, useEffect, useState } from "react";
import { LogOut, Save } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui/ui";
import { getSettings, updateSettings, getProfile, updateProfile, parseNotificationPreferences } from "@/lib/settings/actions";
import { createSupabaseClient } from "@/lib/supabase/guard";
import { isValidTimezone, normalizeCurrency } from "@/lib/validation";
import { formatCurrency } from "@/lib/format";


export default function SettingsPage() {
  const [profileName, setProfileName] = useState("");
  const [email, setEmail] = useState("");
  const [currency, setCurrency] = useState("LKR");
  const [timezone, setTimezone] = useState("Asia/Colombo");
  const [warningDays, setWarningDays] = useState(3);
  const [lowStockThreshold, setLowStockThreshold] = useState(2);
  const [expiryReminders, setExpiryReminders] = useState(true);
  const [productUpdates, setProductUpdates] = useState(true);
  const [browserNotifications, setBrowserNotifications] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [settingsRow, profile] = await Promise.all([getSettings(), getProfile()]);
      if (settingsRow) {
        setCurrency(settingsRow.currency || "LKR");
        setTimezone(settingsRow.timezone || "Asia/Colombo");
        setWarningDays(settingsRow.expiry_warning_days ?? 3);
        setTheme((settingsRow.theme as "light" | "dark" | "system") || "light");
        const preferences = parseNotificationPreferences(settingsRow.notification_preferences);
        setLowStockThreshold(preferences.lowStockThreshold ?? 2);
        setExpiryReminders(preferences.expiryReminders ?? true);
        setProductUpdates(preferences.productUpdates ?? true);
        setBrowserNotifications(preferences.browserNotifications ?? false);
      }
      setProfileName(profile?.display_name ?? "");
      setEmail(profile?.email ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const resolvedTheme =
      theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : theme;
    document.documentElement.dataset.theme = resolvedTheme;
  }, [theme]);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      if (!isValidTimezone(timezone)) {
        throw new Error("Enter a valid timezone, such as Asia/Colombo.");
      }
      await updateProfile(profileName);
      await updateSettings({
        currency: normalizeCurrency(currency),
        timezone,
        expiry_warning_days: Math.min(60, Math.max(0, Number(warningDays) || 3)),
        theme,
        notification_preferences: {
          lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 0),
          expiryReminders,
          productUpdates,
          browserNotifications,
        },
      });
      setMessage("Settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    if (newPassword.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const supabase = createSupabaseClient();
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw new Error(updateError.message);
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Password updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the password.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    const supabase = createSupabaseClient();
    await supabase.auth.signOut();
    window.location.href = new URL("/login", window.location.origin).toString();
  }

  if (loading) {
    return (
      <div className="card" style={{ padding: 40, textAlign: "center" }}>
        <span className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>Settings</h1>
        <p className="muted small" style={{ margin: "6px 0 0" }}>
          Manage your profile, currency, timezone, reminders, and account.
        </p>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display: "grid", gap: 18 }}>
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Profile</h2>
          <Field label="Display name">
            <Input value={profileName} onChange={(event) => setProfileName(event.target.value)} />
          </Field>
          <Field label="Email" hint="Email changes are handled by your authentication provider.">
            <Input value={email} disabled />
          </Field>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Preferences</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Currency" hint={`Preview: ${formatCurrency(1234.5, currency)}`}>
              <Input value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} maxLength={3} />
            </Field>
            <Field label="Timezone" hint="Examples: Asia/Colombo, Europe/London, America/New_York">
              <Input value={timezone} onChange={(event) => setTimezone(event.target.value)} />
            </Field>
            <Field label="Expiry warning days">
              <Input type="number" min="0" max="60" value={warningDays} onChange={(event) => setWarningDays(Number(event.target.value))} />
            </Field>
            <Field label="Low-stock threshold">
              <Input type="number" min="0" value={lowStockThreshold} onChange={(event) => setLowStockThreshold(Number(event.target.value))} />
            </Field>
          </div>
          <Field label="Theme">
            <Select value={theme} onChange={(event) => setTheme(event.target.value as "light" | "dark" | "system")}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </Select>
          </Field>
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={expiryReminders} onChange={(event) => setExpiryReminders(event.target.checked)} />
              Expiry reminders
            </label>
            <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={productUpdates} onChange={(event) => setProductUpdates(event.target.checked)} />
              Product update notifications
            </label>
            <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={browserNotifications} onChange={(event) => setBrowserNotifications(event.target.checked)} />
              Browser notifications
            </label>
          </div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Account</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="New password">
              <Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} />
            </Field>
            <Field label="Confirm password">
              <Input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} />
            </Field>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
            <Button variant="secondary" onClick={handleChangePassword} disabled={saving || !newPassword}>
              Update password
            </Button>
            <Button variant="danger" onClick={handleLogout}>
              <LogOut size={15} /> Log out
            </Button>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button onClick={handleSave} disabled={saving}>
            <Save size={15} /> {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </div>
    </div>
  );
}
