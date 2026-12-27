import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "FreshTrack — Smart Expiry Tracking and Inventory",
    template: "%s | FreshTrack",
  },
  description:
    "FreshTrack helps households and small teams track products, expiry dates and stock value. See what is about to expire, cut waste and plan purchases.",
  applicationName: "FreshTrack",
  keywords: [
    "expiry tracking",
    "inventory management",
    "grocery inventory",
    "food waste",
    "expiry alerts",
  ],
  openGraph: {
    type: "website",
    siteName: "FreshTrack",
    title: "FreshTrack — Smart Expiry Tracking and Inventory",
    description:
      "Track what you own, know what is about to expire and keep your household stock fresh.",
  },
    robots: { index: true, follow: true },
  verification: {
    google: "wUeZbBzaGHcFlQ0L6682jeY8MbkRdBDkAQD8bZhS-V8",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#176B45",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
