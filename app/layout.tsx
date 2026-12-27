import type { Metadata, Viewport } from "next";
import "./globals.css";


// Google structured data: FreshTrack website and software application.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://freshtrack-oljc.vercel.app/#website",
      "name": "FreshTrack",
      "url": "https://freshtrack-oljc.vercel.app/",
      "description": "Track product expiry dates, organise inventory and receive automatic expiry reminders.",
      "inLanguage": "en"
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://freshtrack-oljc.vercel.app/#software",
      "name": "FreshTrack",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web",
      "url": "https://freshtrack-oljc.vercel.app/",
      "image": "https://freshtrack-oljc.vercel.app/freshtrack-logo.svg",
      "description": "FreshTrack is a web-based product inventory and expiry tracking application with automatic expiry notifications."
    }
  ]
};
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
      <body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />{children}</body>
    </html>
  );
}
