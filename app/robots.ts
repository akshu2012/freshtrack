import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = "https://freshtrack-oljc.vercel.app";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/privacy", "/contact"],
      disallow: ["/dashboard", "/products", "/expiry", "/analytics", "/notifications", "/reports", "/settings", "/login", "/signup"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}

