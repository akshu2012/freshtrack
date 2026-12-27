import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://freshtrack-oljc.vercel.app"),
  title: {
    default: "FreshTrack – Product Expiry Date & Reminder App",
    template: "%s | FreshTrack",
  },
  description:
    "Track product expiry dates, organise your inventory and get automatic reminders before items expire. FreshTrack helps you manage groceries and reduce food waste.",
  applicationName: "FreshTrack",
  keywords: [
    "product expiry date tracker",
    "expiry date reminder app",
    "expiry notification app",
    "grocery expiry tracker",
    "inventory management app",
    "food expiry tracking",
    "food waste reduction",
    "product inventory management",
  ],
  openGraph: {
    type: "website",
    siteName: "FreshTrack",
    title: "FreshTrack – Product Expiry Date & Reminder App",
    description:
      "Track product expiry dates, organise your inventory and receive automatic expiry notifications. Keep your groceries organised and reduce food waste with FreshTrack.",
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
