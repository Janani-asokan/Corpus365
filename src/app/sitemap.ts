import type { MetadataRoute } from "next";
import { listPublicSlugs } from "@/server/services/catalog.service";
import { ALL_CATEGORIES } from "@/domain/marketplace";
import { db } from "@/server/db/client";
import { developerProfiles, products } from "@/server/db/schema";
import { and, eq, isNotNull } from "drizzle-orm";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Every public page, including each published application and publisher. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = config.appUrl;
  const staticPages = ["", "/marketplace", "/categories", "/hardware", "/developers", "/developers/resources", "/developers/join", "/partners", "/solutions", "/about", "/support", "/contact", "/legal/privacy", "/legal/terms"];
  const [listings, publishers] = await Promise.all([
    listPublicSlugs(),
    db
      .selectDistinct({ slug: developerProfiles.slug, updatedAt: developerProfiles.updatedAt })
      .from(developerProfiles)
      .innerJoin(products, and(eq(products.developerId, developerProfiles.userId), eq(products.listingStatus, "published"), isNotNull(products.developerId))),
  ]);
  return [
    ...staticPages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...ALL_CATEGORIES.map((c) => ({ url: `${base}/categories/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...listings.map((l) => ({ url: `${base}/marketplace/${l.slug}`, lastModified: l.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...publishers.map((d) => ({ url: `${base}/developers/${d.slug}`, lastModified: d.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
