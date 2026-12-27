import Link from "next/link";

export const metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact",
  robots: { index: true, follow: true },
};

export default function ContactPage() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1>Contact</h1>
      <p className="muted">
        For questions about this FreshTrack installation, contact the person or team that deployed it.
      </p>
      <h2>Support</h2>
      <p>
        If you are using a hosted version, use the support channel provided by that deployment. If you are running it yourself, check the README and Supabase project settings.
      </p>
      <h2>Privacy and security</h2>
      <p>
        Do not send passwords, secret keys, or personal inventory data by email. Use the application sign-in flow and your Supabase project dashboard for account access.
      </p>
      <p>
        <Link href="/" className="link">Return home</Link>
      </p>
    </main>
  );
}
