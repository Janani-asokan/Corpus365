import { and, arrayContains, asc, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { db, type Executor } from "@/server/db/client";
import { first } from "@/server/db/query";
import {
  developerProfiles,
  partnerPriceTiers,
  plans,
  productScreenshots,
  productViewsDaily,
  products,
  reviews,
  type Plan,
  type Product,
} from "@/server/db/schema";
import type { ProductStatus, ProductType } from "@/domain/constants";
import { minimumQuantity, type PriceTier } from "@/domain/pricing";

export interface Publisher {
  name: string;
  slug: string | null;
  verified: boolean;
  firstParty: boolean;
}

export type ProductWithPlans = Product & {
  plans: Plan[];
  publisher: Publisher;
  rating: { average: number | null; count: number };
  screenshotIds: string[];
};

export const CORPUS365_PUBLISHER: Publisher = { name: "Corpus365", slug: null, verified: true, firstParty: true };

export type CatalogSort = "featured" | "popular" | "newest" | "name";

export interface CatalogFilter {
  type?: ProductType;
  category?: string;
  industry?: string;
  query?: string;
  developerId?: string;
  sort?: CatalogSort;
  limit?: number;
  /** Only for admin views: include listings that are not published. */
  includeUnpublished?: boolean;
}

/** Public catalogue: published listings only, unless an admin view asks otherwise. */
export async function listProducts(filter: CatalogFilter = {}): Promise<ProductWithPlans[]> {
  const conditions = [];
  if (!filter.includeUnpublished) conditions.push(eq(products.listingStatus, "published"));
  if (filter.type) conditions.push(eq(products.type, filter.type));
  if (filter.category) conditions.push(eq(products.category, filter.category));
  if (filter.industry) conditions.push(arrayContains(products.industries, [filter.industry]));
  if (filter.developerId) conditions.push(eq(products.developerId, filter.developerId));
  if (filter.query) {
    const pattern = `%${filter.query.replace(/[%_\\]/g, "")}%`;
    conditions.push(
      or(
        ilike(products.name, pattern),
        ilike(products.tagline, pattern),
        ilike(products.description, pattern),
        sql`exists (select 1 from unnest(${products.features}) f where f ilike ${pattern})`,
        sql`exists (select 1 from ${developerProfiles} d where d.user_id = ${products.developerId} and d.display_name ilike ${pattern})`,
      ),
    );
  }

  const since = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  const recentViews = sql<number>`coalesce((select sum(${productViewsDaily.views}) from ${productViewsDaily} where ${productViewsDaily.productId} = ${products.id} and ${productViewsDaily.day} >= ${since}), 0)`;
  const order = {
    featured: [desc(products.featured), asc(products.sortOrder), desc(products.publishedAt)],
    popular: [desc(recentViews), desc(products.featured), asc(products.name)],
    newest: [desc(products.publishedAt), asc(products.name)],
    name: [asc(products.name)],
  }[filter.sort ?? "featured"];

  const rows = await db
    .select()
    .from(products)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(...order)
    .limit(filter.limit ?? 200);
  return enrich(rows);
}

/** Public detail page: a published listing only. Owners and admins use getListingForEditor. */
export async function getProductBySlug(slug: string, options: { includeUnpublished?: boolean } = {}): Promise<ProductWithPlans | null> {
  const product = await first(
    db
      .select()
      .from(products)
      .where(options.includeUnpublished ? eq(products.slug, slug) : and(eq(products.slug, slug), eq(products.listingStatus, "published")))
      .limit(1),
  );
  return product ? (await enrich([product]))[0]! : null;
}

export async function getProductById(id: string, executor: Executor = db): Promise<Product | null> {
  if (!isUuid(id)) return null;
  return (await first(executor.select().from(products).where(eq(products.id, id)).limit(1))) ?? null;
}

export async function getPlan(planId: string, executor: Executor = db): Promise<Plan | null> {
  if (!isUuid(planId)) return null;
  return (await first(executor.select().from(plans).where(eq(plans.id, planId)).limit(1))) ?? null;
}

/** Category and industry counts for published listings (for filters and category pages). */
export async function catalogFacets(): Promise<{ categories: Map<string, number>; industries: Map<string, number> }> {
  const published = eq(products.listingStatus, "published");
  const [categoryRows, industryRows] = await Promise.all([
    db.select({ key: products.category, n: sql<number>`count(*)`.mapWith(Number) }).from(products).where(published).groupBy(products.category),
    db
      .select({ key: sql<string>`unnest(${products.industries})`, n: sql<number>`count(*)`.mapWith(Number) })
      .from(products)
      .where(published)
      .groupBy(sql`1`),
  ]);
  return {
    categories: new Map(categoryRows.map((r) => [r.key, r.n])),
    industries: new Map(industryRows.map((r) => [r.key, r.n])),
  };
}

/** Attaches plans, publisher, rating summary and screenshots in a fixed number of queries. */
async function enrich(rows: Product[]): Promise<ProductWithPlans[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((p) => p.id);
  const developerIds = [...new Set(rows.map((p) => p.developerId).filter((v): v is string => Boolean(v)))];

  const [allPlans, publishers, ratings, shots] = await Promise.all([
    db.select().from(plans).where(and(inArray(plans.productId, ids), isNull(plans.archivedAt))).orderBy(asc(plans.price)),
    developerIds.length ? db.select().from(developerProfiles).where(inArray(developerProfiles.userId, developerIds)) : Promise.resolve([]),
    db
      .select({
        productId: reviews.productId,
        average: sql<number>`round(avg(${reviews.rating})::numeric, 1)`.mapWith(Number),
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(reviews)
      .where(and(inArray(reviews.productId, ids), sql`${reviews.hiddenAt} is null`))
      .groupBy(reviews.productId),
    db
      .select({ productId: productScreenshots.productId, assetId: productScreenshots.assetId })
      .from(productScreenshots)
      .where(inArray(productScreenshots.productId, ids))
      .orderBy(asc(productScreenshots.position), asc(productScreenshots.createdAt)),
  ]);

  return rows.map((product) => {
    const profile = publishers.find((d) => d.userId === product.developerId);
    const rating = ratings.find((r) => r.productId === product.id);
    return {
      ...product,
      plans: allPlans.filter((p) => p.productId === product.id),
      publisher: profile
        ? { name: profile.displayName, slug: profile.slug, verified: Boolean(profile.verifiedAt), firstParty: false }
        : CORPUS365_PUBLISHER,
      rating: { average: rating?.average ?? null, count: rating?.count ?? 0 },
      screenshotIds: shots.filter((s) => s.productId === product.id).map((s) => s.assetId),
    };
  });
}

export type PartnerCatalogItem = Product & { tiers: PriceTier[]; minQuantity: number };

/** Products orderable in bulk at partner prices, with their volume tiers. */
export async function listPartnerCatalog(executor: Executor = db): Promise<PartnerCatalogItem[]> {
  const tiers = await executor.select().from(partnerPriceTiers).orderBy(asc(partnerPriceTiers.minQuantity));
  const productIds = [...new Set(tiers.map((t) => t.productId))];
  if (productIds.length === 0) return [];

  const rows = await executor
    .select()
    .from(products)
    .where(and(inArray(products.id, productIds), eq(products.status, "live"), eq(products.listingStatus, "published")))
    .orderBy(asc(products.type), asc(products.sortOrder));
  return rows.map((product) => {
    const own = tiers.filter((t) => t.productId === product.id).map(({ minQuantity, unitPrice }) => ({ minQuantity, unitPrice }));
    return { ...product, tiers: own, minQuantity: minimumQuantity(own) };
  });
}

export async function setProductStatus(productId: string, status: ProductStatus): Promise<void> {
  if (!isUuid(productId)) return;
  await db.update(products).set({ status }).where(eq(products.id, productId));
}

export async function setFeatured(productId: string, featured: boolean): Promise<void> {
  if (!isUuid(productId)) return;
  await db.update(products).set({ featured }).where(eq(products.id, productId));
}

/** Lowest monthly-equivalent price, for "from ₹X/month" labels. */
export function startingPrice(product: Pick<ProductWithPlans, "type" | "unitPrice" | "plans">): { amount: number; interval: Plan["interval"] } | null {
  if (product.type === "hardware") return product.unitPrice ? { amount: product.unitPrice, interval: "year" } : null;
  const monthly = product.plans.find((p) => p.interval === "month");
  const firstPlan = monthly ?? product.plans[0];
  return firstPlan ? { amount: firstPlan.price, interval: firstPlan.interval } : null;
}

/** Sitemap entries for every public listing. */
export async function listPublicSlugs(): Promise<{ slug: string; type: ProductType; updatedAt: Date }[]> {
  return db
    .select({ slug: products.slug, type: products.type, updatedAt: products.updatedAt })
    .from(products)
    .where(eq(products.listingStatus, "published"));
}

/** Ids from cookies and forms are untrusted; Postgres rejects malformed UUIDs with an error. */
export function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value));
}
