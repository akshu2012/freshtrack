import Image from "next/image";
import Link from "next/link";
import {
  Leaf,
  Package,
  Clock3,
  ChartNoAxesCombined,
  Bell,
  FileText,
  Settings,
  Smartphone,
  Wallet,
  ArrowRight,
  CheckCircle2,
  CalendarDays,
  Trash2,
} from "lucide-react";

export const metadata = {
  alternates: { canonical: "/" },
  title: "FreshTrack – Product Expiry Date & Reminder App",
  description:
    "Track product expiry dates, organise your inventory and get automatic reminders before items expire. FreshTrack helps you manage groceries and reduce food waste.",
};

const features = [
  {
    icon: Package,
    title: "Product inventory",
    text: "Record products, quantities, prices and storage locations in one place. Edit or remove anything you change your mind about.",
  },
  {
    icon: Clock3,
    title: "Expiry tracking",
    text: "See what is expired, what expires today and what needs attention in the next few days. Set the warning window that suits you.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Analytics",
    text: "Understand your stock by category, see expired versus safe items and plan purchases with real numbers.",
  },
  {
    icon: Bell,
    title: "Notifications",
    text: "Expiry reminders and low-stock alerts keep you informed. You choose what you want to be told.",
  },
  {
    icon: FileText,
    title: "Reports",
    text: "Export an inventory, expired-products or upcoming-expiry report as a CSV file for your records.",
  },
  {
    icon: Settings,
    title: "Your settings",
    text: "Choose your currency, timezone, expiry warning days and theme. The default currency is LKR.",
  },
];

const benefits = [
  "Know what to use first before it spoils.",
  "Reduce food waste and save money.",
  "Keep one clear list instead of paper notes.",
  "Track value and quantity for every item.",
  "Review expiry dates by day, week or month.",
  "Use the app on phone, tablet or computer.",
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
          <Link className="btn btn-primary btn-sm" href="/signup">Start free</Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="hero">
          <div>
            <span className="eyebrow"><Leaf size={14} /> SMART EXPIRY TRACKING</span>
            <h1>Know what is fresh. Use what is about to expire.</h1>
            <p>
              FreshTrack helps you record products, watch expiry dates and keep track of what
              your household or small team owns. No paper lists, no guesswork.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/signup">
                Open FreshTrack <ArrowRight size={17} />
              </Link>
              <Link className="btn btn-secondary" href="/login">Sign in</Link>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-stat">
              <span>Products tracked</span>
              <strong>24</strong>
            </div>
            <div className="hero-stat">
              <span>Expiring in the next 3 days</span>
              <strong style={{ color: "#b67c2d" }}>3</strong>
            </div>
            <div className="hero-stat">
              <span>Expired items to review</span>
              <strong style={{ color: "#a8413b" }}>1</strong>
            </div>
            <div className="hero-stat">
              <span>Safe for now</span>
              <strong style={{ color: "#1b5b3a" }}>20</strong>
            </div>
            <p className="tiny muted" style={{ margin: "14px 0 0" }}>
              Example figures. Your own inventory is always private to your account.
            </p>
          </div>
        </section>

        <section>
          <h2 className="section-title">What FreshTrack is</h2>
          <p className="section-subtitle">
            FreshTrack is a simple inventory app for home, hostel or small business use. It keeps
            your products, quantities, prices, categories and expiry dates in one secure place. You
            create an account, add your stock, and the app shows what needs attention.
          </p>
        </section>

        <section>
          <h2 className="section-title">How it tracks expiry dates</h2>
          <p className="section-subtitle">
            Every product can have an expiry date. FreshTrack compares that date with today and
            sorts items into clear groups.
          </p>
          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon"><CalendarDays size={21} aria-hidden="true" /></div>
              <h3>Add the expiry date</h3>
              <p>Enter the date on the product form when you add or edit an item.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Clock3 size={21} aria-hidden="true" /></div>
              <h3>See the countdown</h3>
              <p>The app shows expired, today, tomorrow, 3-day, 7-day, 30-day and safe groups.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Bell size={21} aria-hidden="true" /></div>
              <h3>Get reminders</h3>
              <p>Set how many days before expiry you want a warning. Notifications help you act early.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><ChartNoAxesCombined size={21} aria-hidden="true" /></div>
              <h3>Review by calendar</h3>
              <p>Open the expiry tracker to see upcoming dates in a calendar view.</p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="section-title">How it helps prevent food waste</h2>
          <p className="section-subtitle">
            Food waste often starts when good items are forgotten. FreshTrack makes the next action
            clear so you can use food while it is still good.
          </p>
          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon"><CheckCircle2 size={21} aria-hidden="true" /></div>
              <h3>Use the oldest first</h3>
              <p>Expired and soon-to-expire items appear first, so you know what to cook or serve now.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Trash2 size={21} aria-hidden="true" /></div>
              <h3>Reduce thrown-away stock</h3>
              <p>Clear expiry visibility helps you buy the right amount and avoid duplicate purchases.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Wallet size={21} aria-hidden="true" /></div>
              <h3>Save money</h3>
              <p>Tracking value and quantity shows what you lose when items expire.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Leaf size={21} aria-hidden="true" /></div>
              <h3>Build better habits</h3>
              <p>Regular checks become quick because the dashboard shows the most urgent items first.</p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="section-title">Main features and benefits</h2>
          <p className="section-subtitle">
            FreshTrack combines inventory control with expiry awareness. Each feature has a clear
            benefit for daily use.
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
          <div className="card" style={{ padding: 20, marginTop: 18 }}>
            <h3 style={{ margin: "0 0 10px" }}>Benefits for you</h3>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6 }}>
              {benefits.map((benefit) => (
                <li key={benefit}>{benefit}</li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <h2 className="section-title">Screenshots</h2>
          <p className="section-subtitle">
            See the landing page and sign-in screen on desktop and mobile. After you sign in, the
            app shows your private inventory, expiry tracker, analytics, reports and settings.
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
            <figure style={{ margin: 0 }}>
              <Image src="/screenshots/landing-mobile.png" alt="FreshTrack landing page on mobile" width={390} height={844} style={{ width: "100%", height: "auto", borderRadius: 12, border: "1px solid #eef1ee" }} />
              <figcaption className="tiny muted" style={{ marginTop: 8 }}>Landing page on mobile</figcaption>
            </figure>
            <figure style={{ margin: 0 }}>
              <Image src="/screenshots/login-mobile.png" alt="FreshTrack sign-in page on mobile" width={390} height={844} style={{ width: "100%", height: "auto", borderRadius: 12, border: "1px solid #eef1ee" }} />
              <figcaption className="tiny muted" style={{ marginTop: 8 }}>Sign-in page on mobile</figcaption>
            </figure>
          </div>
          <div className="hero-actions" style={{ marginTop: 18 }}>
            <Link className="btn btn-primary" href="/signup">
              Open the application <ArrowRight size={17} />
            </Link>
            <Link className="btn btn-secondary" href="/login">Already have an account? Sign in</Link>
          </div>
        </section>

        <section>
          <h2 className="section-title">Works on the device you have</h2>
          <p className="section-subtitle">
            The same inventory opens on a computer, tablet or phone. On a phone you get a
            collapsible menu and a card layout instead of a wide table.
          </p>
          <div className="hero-actions">
            <span className="badge badge-green"><Smartphone size={14} /> Mobile friendly</span>
            <span className="badge badge-blue"><Smartphone size={14} /> Tablet layout</span>
            <span className="badge badge-gray"><Smartphone size={14} /> Desktop layout</span>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© 2026 FreshTrack. A simple inventory tool for fresher days.</span>
        <span>Privacy first: your data belongs to your account.</span>
      </footer>
    </div>
  );
}
