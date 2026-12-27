import Link from "next/link";

export const metadata = {
  title: "Setup required",
  robots: { index: false, follow: false },
};

export default function SetupRequiredPage() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>FreshTrack needs configuration</h1>
        <p>
          The app does not have Supabase credentials yet. Create a Supabase project, run the migration in{" "}
          <code>supabase/migrations/20261227000000_freshtrack_init.sql</code>, then copy the project URL and
          anon public key into <code>.env.local</code> and restart the dev server.
        </p>
        <p className="small muted">
          See <code>.env.example</code> for the variable names and <code>README.md</code> for setup steps.
        </p>
        <Link className="btn btn-primary" href="/login">Go to sign in</Link>
      </div>
    </div>
  );
}
