import { and, desc, eq, gte, inArray, isNotNull, isNull, or, sql, sum } from "drizzle-orm";
import { db } from "@/server/db/client";
import { first, single } from "@/server/db/query";
import {
  enquiries,
  orderItems,
  orders,
  plans,
  productViewsDaily,
  products,
  reviews,
  savedApps,
  subscriptions,
  supportRequests,
  users,
} from "@/server/db/schema";
import type { EnquiryStatus } from "@/domain/constants";
import { getMailer } from "@/server/mail/mailer";
import { UserFacingError } from "@/lib/errors";
import { config } from "@/lib/config";
import { isUuid } from "./catalog.service";

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

/* --------------------------------------------------------------- views */

/** Counts a product page view (aggregated per day, no personal data). */
export async function recordView(productId: string): Promise<void> {
  await db
    .insert(productViewsDaily)
    .values({ productId, day: today(), views: 1 })
    .onConflictDoUpdate({ target: [productViewsDaily.productId, productViewsDaily.day], set: { views: sql`${productViewsDaily.views} + 1` } });
}

/* ------------------------------------------------------------ enquiries */

export async function createEnquiry(input: {
  productId: string;
  userId: string | null;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  message: string;
}): Promise<void> {
  if (!isUuid(input.productId)) throw new UserFacingError("Application not found.");
  const product = await first(
    db
      .select({ id: products.id, name: products.name, developerId: products.developerId, supportEmail: products.supportEmail })
      .from(products)
      .where(and(eq(products.id, input.productId), eq(products.listingStatus, "published")))
      .limit(1),
  );
  if (!product) throw new UserFacingError("Application not found.");
  await db.insert(enquiries).values(input);

  // Tell the publisher (third-party apps) or Corpus365 sales (first-party).
  const to = product.supportEmail ?? config.supportEmail;
  await getMailer().send({
    to,
    subject: `New enquiry about ${product.name}`,
    text: `${input.name}${input.company ? ` (${input.company})` : ""} asked:\n\n${input.message}\n\nReply to: ${input.email}${input.phone ? `, ${input.phone}` : ""}\nAll enquiries: ${config.appUrl}/developer/interest`,
  });
}

export async function listEnquiriesForDeveloper(developerId: string) {
  return db
    .select({ enquiry: enquiries, productName: products.name })
    .from(enquiries)
    .innerJoin(products, eq(products.id, enquiries.productId))
    .where(eq(products.developerId, developerId))
    .orderBy(desc(enquiries.createdAt))
    .limit(200);
}

export async function setEnquiryStatus(developerId: string, enquiryId: string, status: EnquiryStatus): Promise<void> {
  if (!isUuid(enquiryId)) return;
  const owned = await first(
    db.select({ id: enquiries.id }).from(enquiries).innerJoin(products, eq(products.id, enquiries.productId)).where(and(eq(enquiries.id, enquiryId), eq(products.developerId, developerId))).limit(1),
  );
  if (!owned) throw new UserFacingError("Enquiry not found.");
  await db.update(enquiries).set({ status }).where(eq(enquiries.id, enquiryId));
}

/* ---------------------------------------------------------------- saved */

export async function toggleSaved(userId: string, productId: string): Promise<boolean> {
  if (!isUuid(productId)) throw new UserFacingError("Application not found.");
  const removed = await db.delete(savedApps).where(and(eq(savedApps.userId, userId), eq(savedApps.productId, productId))).returning();
  if (removed.length) return false;
  await db.insert(savedApps).values({ userId, productId }).onConflictDoNothing();
  return true;
}

export async function savedProductIds(userId: string): Promise<Set<string>> {
  return new Set((await db.select({ id: savedApps.productId }).from(savedApps).where(eq(savedApps.userId, userId))).map((r) => r.id));
}

/* -------------------------------------------------------------- reviews */

/** Verified usage: the customer has (or had) a subscription or trial for the app. */
export async function canReview(userId: string, productId: string): Promise<boolean> {
  const row = await first(
    db.select({ id: subscriptions.id }).from(subscriptions).where(and(eq(subscriptions.userId, userId), eq(subscriptions.productId, productId))).limit(1),
  );
  return Boolean(row);
}

export async function upsertReview(input: { userId: string; productId: string; rating: number; title: string; body: string }): Promise<void> {
  if (!isUuid(input.productId)) throw new UserFacingError("Application not found.");
  if (!(await canReview(input.userId, input.productId))) {
    throw new UserFacingError("Reviews are open to customers who have used this application through Corpus365.");
  }
  await db
    .insert(reviews)
    .values(input)
    .onConflictDoUpdate({ target: [reviews.productId, reviews.userId], set: { rating: input.rating, title: input.title, body: input.body } });
}

export async function listReviews(productId: string, limit = 20) {
  return db
    .select({ review: reviews, author: users.name, company: users.companyName })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(and(eq(reviews.productId, productId), isNull(reviews.hiddenAt)))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}

export async function myReview(userId: string, productId: string) {
  return (await first(db.select().from(reviews).where(and(eq(reviews.userId, userId), eq(reviews.productId, productId))).limit(1))) ?? null;
}

export async function setReviewHidden(reviewId: string, hidden: boolean): Promise<void> {
  if (!isUuid(reviewId)) return;
  await db.update(reviews).set({ hiddenAt: hidden ? new Date() : null }).where(eq(reviews.id, reviewId));
}

/* -------------------------------------------------------------- support */

export async function createSupportRequest(input: {
  userId: string;
  productId: string | null;
  subject: string;
  message: string;
  channel?: "form" | "chat" | "recording";
  attachmentAssetId?: string | null;
}): Promise<string> {
  const productId = isUuid(input.productId) ? input.productId : null;
  const row = await single(db.insert(supportRequests).values({ ...input, productId }).returning({ id: supportRequests.id }));
  return row.id;
}

/** Who may watch a request's attachment: its author, admins, or the publisher of the app it is about. */
export async function supportAttachmentFor(viewer: { id: string; role: string }, requestId: string) {
  if (!isUuid(requestId)) return null;
  const row = await first(
    db
      .select({ userId: supportRequests.userId, assetId: supportRequests.attachmentAssetId, developerId: products.developerId })
      .from(supportRequests)
      .leftJoin(products, eq(products.id, supportRequests.productId))
      .where(eq(supportRequests.id, requestId))
      .limit(1),
  );
  if (!row?.assetId) return null;
  const allowed = row.userId === viewer.id || viewer.role === "admin" || (row.developerId !== null && row.developerId === viewer.id);
  return allowed ? row.assetId : null;
}

export async function listSupportForCustomer(userId: string) {
  return db
    .select({ request: supportRequests, productName: products.name })
    .from(supportRequests)
    .leftJoin(products, eq(products.id, supportRequests.productId))
    .where(eq(supportRequests.userId, userId))
    .orderBy(desc(supportRequests.createdAt));
}

/** Requests a responder may answer: admins see all; developers see those about their apps. */
export async function listSupportForResponder(viewer: { id: string; role: string }) {
  return db
    .select({ request: supportRequests, productName: products.name, customer: users.name, company: users.companyName, email: users.email })
    .from(supportRequests)
    .innerJoin(users, eq(users.id, supportRequests.userId))
    .leftJoin(products, eq(products.id, supportRequests.productId))
    .where(viewer.role === "admin" ? undefined : eq(products.developerId, viewer.id))
    .orderBy(desc(supportRequests.createdAt))
    .limit(200);
}

export async function respondToSupport(viewer: { id: string; role: string }, requestId: string, response: string): Promise<void> {
  if (!isUuid(requestId)) throw new UserFacingError("Request not found.");
  const row = await first(
    db
      .select({ request: supportRequests, developerId: products.developerId, email: users.email, name: users.name })
      .from(supportRequests)
      .innerJoin(users, eq(users.id, supportRequests.userId))
      .leftJoin(products, eq(products.id, supportRequests.productId))
      .where(eq(supportRequests.id, requestId))
      .limit(1),
  );
  if (!row || (viewer.role !== "admin" && row.developerId !== viewer.id)) throw new UserFacingError("Request not found.");
  await db
    .update(supportRequests)
    .set({ response, respondedBy: viewer.id, respondedAt: new Date(), status: "answered" })
    .where(eq(supportRequests.id, requestId));
  await getMailer().send({
    to: row.email,
    subject: `Re: ${row.request.subject}`,
    text: `Hi ${row.name},\n\n${response}\n\nView your requests: ${config.appUrl}/account/support`,
  });
}

export async function closeSupportRequest(userId: string, requestId: string): Promise<void> {
  if (!isUuid(requestId)) return;
  await db.update(supportRequests).set({ status: "closed" }).where(and(eq(supportRequests.id, requestId), eq(supportRequests.userId, userId)));
}

/* ------------------------------------------------------------ analytics */

export async function developerStats(developerId: string) {
  const mine = eq(products.developerId, developerId);
  const [listing, views, interest, subs, sales, series] = await Promise.all([
    first(
      db
        .select({
          total: sql<number>`count(*)`.mapWith(Number),
          published: sql<number>`count(*) filter (where ${products.listingStatus} = 'published')`.mapWith(Number),
          inReview: sql<number>`count(*) filter (where ${products.listingStatus} = 'in_review')`.mapWith(Number),
        })
        .from(products)
        .where(mine),
    ),
    first(
      db
        .select({
          total: sql<number>`coalesce(sum(${productViewsDaily.views}), 0)`.mapWith(Number),
          last30: sql<number>`coalesce(sum(${productViewsDaily.views}) filter (where ${productViewsDaily.day} >= ${daysAgo(30)}), 0)`.mapWith(Number),
        })
        .from(productViewsDaily)
        .innerJoin(products, eq(products.id, productViewsDaily.productId))
        .where(mine),
    ),
    first(db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(enquiries).innerJoin(products, eq(products.id, enquiries.productId)).where(mine)),
    first(
      db
        .select({
          trials: sql<number>`count(*) filter (where ${subscriptions.trialStartedAt} is not null)`.mapWith(Number),
          converted: sql<number>`count(*) filter (where ${subscriptions.trialStartedAt} is not null and ${subscriptions.planId} is not null)`.mapWith(Number),
          active: sql<number>`count(*) filter (where ${subscriptions.status} = 'active')`.mapWith(Number),
        })
        .from(subscriptions)
        .innerJoin(products, eq(products.id, subscriptions.productId))
        .where(mine),
    ),
    first(
      db
        .select({ gross: sum(orderItems.lineTotal).mapWith(Number) })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .innerJoin(products, eq(products.id, orderItems.productId))
        .where(and(mine, eq(orders.status, "paid"))),
    ),
    db
      .select({ day: productViewsDaily.day, views: sql<number>`sum(${productViewsDaily.views})`.mapWith(Number) })
      .from(productViewsDaily)
      .innerJoin(products, eq(products.id, productViewsDaily.productId))
      .where(and(mine, gte(productViewsDaily.day, daysAgo(29))))
      .groupBy(productViewsDaily.day),
  ]);

  // A continuous 30-day series (days with no views count as zero).
  const byDay = new Map(series.map((s) => [s.day, s.views]));
  const daily = Array.from({ length: 30 }, (_, i) => {
    const day = daysAgo(29 - i);
    return { day, views: byDay.get(day) ?? 0 };
  });

  return {
    listings: listing ?? { total: 0, published: 0, inReview: 0 },
    views: views ?? { total: 0, last30: 0 },
    enquiries: interest?.n ?? 0,
    trials: subs?.trials ?? 0,
    conversions: subs?.converted ?? 0,
    activeSubscriptions: subs?.active ?? 0,
    grossSales: sales?.gross ?? 0,
    daily,
  };
}

/** Per-application analytics for the developer's listings. */
export async function developerAppAnalytics(developerId: string) {
  return db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      status: products.listingStatus,
      views30: sql<number>`coalesce((select sum(v.views) from ${productViewsDaily} v where v.product_id = ${products.id} and v.day >= ${daysAgo(30)}), 0)`.mapWith(Number),
      viewsTotal: sql<number>`coalesce((select sum(v.views) from ${productViewsDaily} v where v.product_id = ${products.id}), 0)`.mapWith(Number),
      enquiries: sql<number>`(select count(*) from ${enquiries} e where e.product_id = ${products.id})`.mapWith(Number),
      trials: sql<number>`(select count(*) from ${subscriptions} s where s.product_id = ${products.id} and s.trial_started_at is not null)`.mapWith(Number),
      active: sql<number>`(select count(*) from ${subscriptions} s where s.product_id = ${products.id} and s.status = 'active')`.mapWith(Number),
    })
    .from(products)
    .where(eq(products.developerId, developerId))
    .orderBy(desc(products.updatedAt));
}

/** Subscribers to a developer's apps, so the publisher can provision access. */
export async function developerSubscribers(developerId: string) {
  return db
    .select({
      subscription: subscriptions,
      productName: products.name,
      planName: plans.name,
      customer: users.name,
      company: users.companyName,
      email: users.email,
    })
    .from(subscriptions)
    .innerJoin(products, eq(products.id, subscriptions.productId))
    .innerJoin(users, eq(users.id, subscriptions.userId))
    .leftJoin(plans, eq(plans.id, subscriptions.planId))
    .where(eq(products.developerId, developerId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(500);
}

/** Paid order lines for a developer's apps (gross, excluding GST). */
export async function developerSales(developerId: string) {
  return db
    .select({ item: orderItems, number: orders.number, kind: orders.kind, paidAt: orders.paidAt })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(and(eq(products.developerId, developerId), eq(orders.status, "paid")))
    .orderBy(desc(orders.paidAt))
    .limit(500);
}

/* ------------------------------------------------- customer: my apps */

export async function customerAppsWithProducts(userId: string, onlyTrials = false) {
  return db
    .select({ subscription: subscriptions, product: products, plan: plans })
    .from(subscriptions)
    .innerJoin(products, eq(products.id, subscriptions.productId))
    .leftJoin(plans, eq(plans.id, subscriptions.planId))
    .where(and(eq(subscriptions.userId, userId), onlyTrials ? or(eq(subscriptions.status, "trialing"), isNotNull(subscriptions.trialStartedAt)) : undefined))
    .orderBy(desc(subscriptions.createdAt));
}

export async function savedProductsForUser(userId: string) {
  const ids = [...(await savedProductIds(userId))];
  if (!ids.length) return [];
  return db.select().from(products).where(and(inArray(products.id, ids), eq(products.listingStatus, "published")));
}
