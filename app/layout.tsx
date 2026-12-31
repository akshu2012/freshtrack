import type { Metadata, Viewport } from "next";
import "./globals.css";


// Google structured data: YEXI website and software application.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://freshtrack-oljc.vercel.app/#website",
      "name": "YEXI",
      "url": "https://freshtrack-oljc.vercel.app/",
      "description": "YEXI — Your Expiry Manager. Track product expiry dates, organise inventory and receive automatic reminders.",
      "inLanguage": "en"
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://freshtrack-oljc.vercel.app/#software",
      "name": "YEXI",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web",
      "url": "https://freshtrack-oljc.vercel.app/",
      "image": "https://freshtrack-oljc.vercel.app/freshtrack-logo.svg",
      "description": "YEXI — Your Expiry Manager helps you track products, manage expiry dates and receive automatic reminders."
    }
  ]
};
export const metadata: Metadata = {
  metadataBase: new URL("https://freshtrack-oljc.vercel.app"),
  title: {
    default: "YEXI — Your Expiry Manager",
    template: "%s | YEXI",
  },
  description:
    "YEXI — Your Expiry Manager helps you manage products, track expiry dates, organise inventory and receive automatic reminders. Never Miss an Expiry.",
  applicationName: "YEXI",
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
    siteName: "YEXI",
    title: "YEXI — Your Expiry Manager",
    description:
      "YEXI — Your Expiry Manager. Never Miss an Expiry. Manage products, track expiry dates and reduce food waste.",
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
