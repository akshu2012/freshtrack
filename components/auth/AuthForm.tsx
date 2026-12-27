"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { Leaf, Eye, EyeOff, AlertCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui/ui";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isValidEmail, normalizeEmail } from "@/lib/validation";

export type AuthMode = "login" | "signup" | "forgot" | "reset";

const copy: Record<AuthMode, { title: string; subtitle: string; submit: string; loading: string }> = {
  login: { title: "Welcome back", subtitle: "Sign in to see your inventory and expiry reminders.", submit: "Sign in", loading: "Signing in…" },
  signup: { title: "Create your FreshTrack account", subtitle: "Start tracking what you own and what needs to be used first.", submit: "Create account", loading: "Creating account…" },
  forgot: { title: "Reset your password", subtitle: "Enter the email on your account and we will send a reset link.", submit: "Send reset link", loading: "Sending…" },
  reset: { title: "Set a new password", subtitle: "Choose a new password for your FreshTrack account.", submit: "Update password", loading: "Updating…" },
};

export function AuthForm({ mode }: { mode: AuthMode }) {
  return (
    <Suspense fallback={<AuthShell />}>
      <AuthFormInner mode={mode} />
    </Suspense>
  );
}

function AuthShell() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>FreshTrack</h1>
        <p>Loading the form…</p>
      </div>
    </div>
  );
}

function AuthFormInner({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const errorParam = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (errorParam) setError(errorParam);
  }, [errorParam]);
  const [loading, setLoading] = useState(false);

  const content = copy[mode];
  const redirectTo = nextParam && nextParam.startsWith("/") ? nextParam : "/dashboard";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = normalizeEmail(email);

    if (mode === "forgot" && !isValidEmail(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode !== "forgot") {
      if (!isValidEmail(cleanEmail)) {
        setError("Enter a valid email address.");
        return;
      }
      if (mode === "signup" && name.trim().length < 2) {
        setError("Enter your name (at least 2 characters).");
        return;
      }
      if (password.length < 8) {
        setError("Use a password with at least 8 characters.");
        return;
      }
      if (password !== confirm) {
        setError("The two passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError("Sign in failed. Check your email and password, or reset your password.");
          return;
        }
        router.replace(redirectTo);
        router.refresh();
        return;
      }

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(redirectTo)}`,
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          router.replace(redirectTo);
          router.refresh();
          return;
        }
        setNotice("Check your email to confirm your account before signing in. If no email arrives, check your spam folder.");
        return;
      }

      if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/api/auth/callback?next=${encodeURIComponent("/reset-password")}`,
        });
        if (resetError) {
          setError("We could not send the reset email. Check the address and try again.");
          return;
        }
        setNotice("If that email is registered, a reset link is on its way. Open it to set a new password.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError("Could not update the password. Open the reset link again from your email.");
        return;
      }
      router.replace(redirectTo);
      router.refresh();
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark" aria-hidden="true">
            <Leaf size={24} />
          </div>
          <div>
            <strong style={{ fontSize: 22, letterSpacing: "-0.02em" }}>
              freshtrack<span>.</span>
            </strong>
            <span className="tiny muted" style={{ display: "block" }}>SMART INVENTORY</span>
          </div>
        </div>

        <h1>{content.title}</h1>
        <p>{content.subtitle}</p>

        {notice && (
          <div className="form-alert form-alert-success" role="status">
            {mode === "forgot" && <Mail size={16} style={{ verticalAlign: -2, marginRight: 6 }} />}
            {notice}
          </div>
        )}
        {error && (
          <div className="form-alert form-alert-error" role="alert">
            <AlertCircle size={16} style={{ verticalAlign: -2, marginRight: 6 }} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <div className="field">
              <label className="field-label" htmlFor="name">Name</label>
              <input
                id="name"
                className="input"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={loading}
              />
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
            />
          </div>

          {mode !== "forgot" && (
            <>
              <div className="field">
                <label className="field-label" htmlFor="password">
                  {mode === "reset" ? "New password" : "Password"}
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    id="password"
                    className="input"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={loading}
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ position: "absolute", right: 4, top: 4 }}
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {mode !== "login" && <span className="field-hint">At least 8 characters.</span>}
              </div>

              {(mode === "signup" || mode === "reset") && (
                <div className="field">
                  <label className="field-label" htmlFor="confirm">Confirm password</label>
                  <input
                    id="confirm"
                    className="input"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    disabled={loading}
                  />
                </div>
              )}
            </>
          )}

          {mode === "login" && (
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 18 }}>
              <Link className="tiny link" href="/forgot-password">Forgot your password?</Link>
            </div>
          )}

          <Button type="submit" disabled={loading} style={{ width: "100%" }}>
            {loading ? content.loading : content.submit}
          </Button>
        </form>

        <p className="small muted" style={{ textAlign: "center", marginTop: 22, marginBottom: 0 }}>
          {mode === "login" && <>No account yet? <Link className="link" href="/signup">Create one</Link></>}
          {mode === "signup" && <>Already have an account? <Link className="link" href="/login">Sign in</Link></>}
          {mode === "forgot" && <>Remembered it? <Link className="link" href="/login">Back to sign in</Link></>}
          {mode === "reset" && <>Need a new link? <Link className="link" href="/forgot-password">Request a reset</Link></>}
        </p>
      </div>
    </div>
  );
}
