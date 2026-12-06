import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/partner", "/developer/", "/admin", "/settings", "/checkout", "/cart", "/invoices", "/api/", "/r/", "/payments/", "/compare"] }],
    sitemap: `${config.appUrl}/sitemap.xml`,
    host: config.appUrl,
  };
}
