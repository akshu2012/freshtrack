import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/privacy", "/contact"],
      disallow: ["/dashboard", "/products", "/expiry", "/analytics", "/notifications", "/reports", "/settings", "/login", "/signup"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
