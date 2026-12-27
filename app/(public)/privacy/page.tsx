import Link from "next/link";

export const metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy",
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1>Privacy</h1>
      <p className="muted">
        FreshTrack stores your inventory data in your own account. You control the products, categories, and settings you create.
      </p>
      <h2>What is stored</h2>
      <p>
        Account details, product records, categories, notifications, activity logs, and settings are stored in Supabase PostgreSQL. Row Level Security limits access to your own records.
      </p>
      <h2>What is not done</h2>
      <p>
        FreshTrack does not sell personal data. It does not include advertising trackers. Background email reminders are not enabled in this version.
      </p>
      <h2>Your choices</h2>
      <p>
        You can edit or delete products and categories at any time. Deleting your account removes associated data according to your Supabase project settings.
      </p>
      <p>
        <Link href="/" className="link">Return home</Link>
      </p>
    </main>
  );
}
