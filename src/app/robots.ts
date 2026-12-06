import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

// Rendered per request so the sitemap URL uses the runtime APP_URL, not the build-time default.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/partner$", "/partner/", "/developer$", "/developer/", "/admin", "/settings", "/checkout", "/cart", "/invoices", "/api/", "/r/", "/payments/", "/compare"] }],
    sitemap: `${config.appUrl}/sitemap.xml`,
    host: config.appUrl,
  };
}
