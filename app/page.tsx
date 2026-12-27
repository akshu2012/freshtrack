import Image from "next/image";
import Link from "next/link";
import {
  Leaf,
  Clock3,
  ChartNoAxesCombined,
  Bell,
  FileText,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  CalendarDays,
  Trash2,
  ScanLine,
  Brain,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  HelpCircle,
  ChevronDown,
} from "lucide-react";

export const metadata = {
  alternates: { canonical: "/" },
  title: "FreshTrack – AI-powered expiry and inventory management",
  description:
    "FreshTrack helps you track product expiry dates, scan barcodes, read expiry labels with OCR, and manage inventory with smart reminders. Reduce food waste and save money.",
};

const features = [
  { icon: ScanLine, title: "AI camera scanning", text: "Scan barcodes and read expiry dates from labels. Product details fill in automatically." },
  { icon: Clock3, title: "Smart expiry tracking", text: "See expired, today, soon and safe items at a glance. Set your own warning window." },
  { icon: Brain, title: "AI inventory assistant", text: "Ask questions about your stock in plain language. Get real answers from your data." },
  { icon: ChartNoAxesCombined, title: "Analytics and insights", text: "Understand stock by category, value and expiry trends with clear charts." },
  { icon: Bell, title: "Smart notifications", text: "Expiry, low-stock and expired alerts. In-app, browser and scheduled reminders." },
  { icon: FileText, title: "Reports and export", text: "Export inventory, expiry, waste and category reports as CSV." },
  { icon: ShoppingCart, title: "Shopping assistant", text: "Build shopping lists and spot low-stock items before you run out." },
  { icon: ShieldCheck, title: "Secure and private", text: "Supabase auth and row-level security. Only you can see your inventory." },
];

const benefits = [
  "Know what to use first before it spoils.",
  "Reduce food waste and save money.",
  "Scan products instead of typing details.",
  "Track value and quantity for every item.",
  "Get reminders before items expire.",
  "Use the app on phone, tablet or computer.",
];

const steps = [
  { n: "1", title: "Add or scan", text: "Add products manually or scan a barcode or label. Details fill in automatically." },
  { n: "2", title: "Track expiry", text: "FreshTrack sorts items into expired, today, soon and safe groups." },
  { n: "3", title: "Act and save", text: "Get reminders, use items in time, and reduce waste and cost." },
];

const faqs = [
  { q: "Is FreshTrack free to use?", a: "Yes. FreshTrack uses free services and free tiers. You can start without a credit card." },
  { q: "Does scanning work on my phone?", a: "Yes. Barcode scanning and OCR work in the browser on modern phones and laptops." },
  { q: "Is my data private?", a: "Yes. Each account sees only its own data through Supabase authentication and row-level security." },
  { q: "What if a barcode is not found?", a: "You can edit the product details manually. Scanning is a helper, not a requirement." },
  { q: "Can I export my data?", a: "Yes. Export inventory, expiry and report data as CSV at any time." },
];

export default function HomePage() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="brand-mark" aria-hidden="true">
            <Leaf size={24} />
          </span>
          <span>
            <strong>freshtrack<span>.</span></strong>
            <small className="tiny muted" style={{ display: "block" }}>SMART INVENTORY</small>
          </span>
        </Link>
        <nav style={{ display: "flex", gap: 10, flexWrap: "wrap" }} aria-label="Main">
          <Link className="btn btn-secondary btn-sm" href="/login">Sign in</Link>
          <Link className="btn btn-primary btn-sm" href="/signup">Get Started Free</Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="hero">
          <div>
            <span className="eyebrow"><Sparkles size={14} /> AI-POWERED EXPIRY TRACKING</span>
            <h1>Your Inventory. Smarter. Simpler. Automated.</h1>
            <p>
              FreshTrack helps you record products, scan barcodes and labels, watch expiry dates and
              get smart reminders. Spend less time typing and more time using what you already have.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/signup">
                Get Started Free <ArrowRight size={17} />
              </Link>
              <Link className="btn btn-secondary" href="#features">Explore Features</Link>
              <Link className="btn btn-ghost" href="/login">Sign In</Link>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-stat">
              <span>Products tracked</span>
              <strong>24</strong>
            </div>
            <div className="hero-stat">
              <span>Expiring in 3 days</span>
              <strong style={{ color: "#b67c2d" }}>3</strong>
            </div>
            <div className="hero-stat">
              <span>Expired to review</span>
              <strong style={{ color: "#a8413b" }}>1</strong>
            </div>
            <div className="hero-stat">
              <span>Safe for now</span>
              <strong style={{ color: "#1b5b3a" }}>20</strong>
            </div>
            <p className="tiny muted" style={{ margin: "14px 0 0" }}>
              Example figures. Your inventory is always private to your account.
            </p>
          </div>
        </section>

        <section id="features">
          <h2 className="section-title">AI-powered expiry tracking</h2>
          <p className="section-subtitle">
            Scan a barcode or photograph a label. FreshTrack reads product details and expiry dates,
            then sorts your stock by urgency so you know what to use first.
          </p>
        </section>

        <section>
          <h2 className="section-title">Product dashboard preview</h2>
          <p className="section-subtitle">
            Real application screens. Your private inventory, expiry tracker, analytics and reports
            appear after you sign in.
          </p>
          <div className="feature-grid">
            <figure style={{ margin: 0 }}>
              <Image src="/screenshots/landing.png" alt="FreshTrack landing page on desktop" width={1440} height={900} style={{ width: "100%", height: "auto", borderRadius: 12, border: "1px solid #eef1ee" }} />
              <figcaption className="tiny muted" style={{ marginTop: 8 }}>Landing page on desktop</figcaption>
            </figure>
            <figure style={{ margin: 0 }}>
              <Image src="/screenshots/login.png" alt="FreshTrack sign-in page on desktop" width={1440} height={900} style={{ width: "100%", height: "auto", borderRadius: 12, border: "1px solid #eef1ee" }} />
              <figcaption className="tiny muted" style={{ marginTop: 8 }}>Sign-in page on desktop</figcaption>
            </figure>
          </div>
        </section>

        <section>
          <h2 className="section-title">AI scanning</h2>
          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon"><ScanLine size={21} /></div>
              <h3>Barcode scanning</h3>
              <p>Scan product barcodes with your camera. Product name, brand and category fill in from Open Food Facts.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><CalendarDays size={21} /></div>
              <h3>Expiry date OCR</h3>
              <p>Reads EXP, EXPIRY, BEST BEFORE and USE BY dates from labels. You confirm before saving.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Brain size={21} /></div>
              <h3>AI-assisted recognition</h3>
              <p>Combines barcode lookup, OCR and AI. Manual editing stays available as a fallback.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><CheckCircle2 size={21} /></div>
              <h3>One-scan workflow</h3>
              <p>Open, scan, confirm, save. Less typing, fewer mistakes.</p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="section-title">Smart expiry monitoring and notifications</h2>
          <p className="section-subtitle">
            Items are grouped into expired, today, soon and safe. Reminders fire before the date you set.
          </p>
          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon"><Bell size={21} /></div>
              <h3>In-app notifications</h3>
              <p>Expiry, low-stock and expired alerts in one place.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Smartphone size={21} /></div>
              <h3>Browser notifications</h3>
              <p>Optional desktop and mobile browser alerts.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Clock3 size={21} /></div>
              <h3>Custom schedules</h3>
              <p>Choose how many days before expiry you want a warning.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Trash2 size={21} /></div>
              <h3>Waste tracking</h3>
              <p>See the value of expired stock and reduce waste over time.</p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="section-title">Inventory analytics and insights</h2>
          <p className="section-subtitle">
            Charts for categories, expiry timelines and value. Ask the AI assistant questions in plain language.
          </p>
          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div className="feature-card" key={feature.title}>
                  <div className="feature-icon">
                    <Icon size={21} aria-hidden="true" />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="section-title">How FreshTrack works</h2>
          <div className="feature-grid">
            {steps.map((step) => (
              <div className="feature-card" key={step.n}>
                <div className="feature-icon">{step.n}</div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="section-title">Built for households and small businesses</h2>
          <p className="section-subtitle">
            Useful for home kitchens, grocery stores, pharmacies, restaurants and small teams.
          </p>
          <div className="card" style={{ padding: 20, marginTop: 18 }}>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              {benefits.map((benefit) => (
                <li key={benefit}>{benefit}</li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <h2 className="section-title">Privacy and data security</h2>
          <p className="section-subtitle">
            Supabase authentication and row-level security. Every request is scoped to your account.
            Secret keys stay on the server. You can export your data at any time.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-secondary" href="/privacy">Read privacy policy</Link>
          </div>
        </section>

        <section>
          <h2 className="section-title">Frequently asked questions</h2>
          <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
            {faqs.map((faq) => (
              <details key={faq.q} className="card" style={{ padding: 16 }}>
                <summary style={{ cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
                  <HelpCircle size={16} /> {faq.q} <ChevronDown size={16} style={{ marginLeft: "auto" }} />
                </summary>
                <p className="small muted" style={{ margin: "10px 0 0" }}>{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section>
          <h2 className="section-title">Ready to track smarter?</h2>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/signup">
              Get Started Free <ArrowRight size={17} />
            </Link>
            <Link className="btn btn-secondary" href="/login">Sign In</Link>
          </div>
        </section>

        <section>
          <h2 className="section-title">Works on the device you have</h2>
          <p className="section-subtitle">
            The same inventory opens on a computer, tablet or phone. On a phone you get a collapsible menu
            and a card layout instead of a wide table.
          </p>
          <div className="hero-actions">
            <span className="badge badge-green"><Smartphone size={14} /> Mobile friendly</span>
            <span className="badge badge-blue"><Smartphone size={14} /> Tablet layout</span>
            <span className="badge badge-gray"><Smartphone size={14} /> Desktop layout</span>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© 2026 FreshTrack. A smarter inventory tool for fresher days.</span>
        <span>
          <Link href="/privacy" className="link">Privacy</Link> · <Link href="/contact" className="link">Contact</Link>
        </span>
      </footer>
    </div>
  );
}
