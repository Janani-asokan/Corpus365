import { and, asc, count, desc, eq, isNull, max, ne } from "drizzle-orm";
import { db, type Tx } from "@/server/db/client";
import { first, single } from "@/server/db/query";
import { appReleases, developerProfiles, plans, productScreenshots, products, users, type Product } from "@/server/db/schema";
import { canTransition, isEditableByDeveloper, slugify, submissionProblems, LISTING_STATUS_LABEL, type ListingActor } from "@/domain/marketplace";
import type { BillingInterval, ListingStatus } from "@/domain/constants";
import { getMailer } from "@/server/mail/mailer";
import { UserFacingError } from "@/lib/errors";
import { config } from "@/lib/config";
import { audit } from "./audit.service";
import { isUuid } from "./catalog.service";
import { storeUpload } from "./media.service";

const MAX_SCREENSHOTS = 8;

export interface ListingInput {
  name: string;
  tagline: string;
  description: string;
  category: string;
  industries: string[];
  features: string[];
  websiteUrl: string | null;
  documentationUrl: string | null;
  demoVideoUrl: string | null;
  supportEmail: string | null;
  supportUrl: string | null;
  systemRequirements?: string | null;
  trialDays: number | null;
  /** Prices in paise; null removes that plan. */
  monthlyPrice: number | null;
  yearlyPrice: number | null;
}

/* ------------------------------------------------------------- reading */

/** A developer's own listing (or any listing for an admin), regardless of status. */
export async function getListingForEditor(viewer: { id: string; role: string }, productId: string) {
  if (!isUuid(productId)) return null;
  const product = await first(db.select().from(products).where(eq(products.id, productId)).limit(1));
  if (!product) return null;
  if (viewer.role !== "admin" && product.developerId !== viewer.id) return null;
  const [productPlans, screenshots, releases] = await Promise.all([
    db.select().from(plans).where(and(eq(plans.productId, product.id), isNull(plans.archivedAt))),
    db.select().from(productScreenshots).where(eq(productScreenshots.productId, product.id)).orderBy(asc(productScreenshots.position), asc(productScreenshots.createdAt)),
    db.select().from(appReleases).where(eq(appReleases.productId, product.id)).orderBy(desc(appReleases.releasedAt)),
  ]);
  return { product, plans: productPlans, screenshots, releases };
}

export async function listDeveloperListings(developerId: string) {
  return db.select().from(products).where(eq(products.developerId, developerId)).orderBy(desc(products.updatedAt));
}

/** Admin review queue and full listing overview for third-party apps. */
export async function listListingsForAdmin(status?: ListingStatus) {
  return db
    .select({ product: products, publisher: developerProfiles.displayName, publisherVerified: developerProfiles.verifiedAt, email: users.email })
    .from(products)
    .innerJoin(developerProfiles, eq(developerProfiles.userId, products.developerId))
    .innerJoin(users, eq(users.id, products.developerId))
    .where(status ? eq(products.listingStatus, status) : undefined)
    .orderBy(asc(products.submittedAt), desc(products.updatedAt));
}

export async function countPendingReviews(): Promise<number> {
  return (await first(db.select({ n: count() }).from(products).where(eq(products.listingStatus, "in_review"))))?.n ?? 0;
}

/* ------------------------------------------------------------- writing */

async function uniqueProductSlug(tx: Tx, name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || "app";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const taken = await first(
      tx
        .select({ id: products.id })
        .from(products)
        .where(excludeId ? and(eq(products.slug, candidate), ne(products.id, excludeId)) : eq(products.slug, candidate))
        .limit(1),
    );
    if (!taken) return candidate;
  }
  throw new Error("Could not allocate a product slug");
}

async function syncPlans(tx: Tx, productId: string, prices: Record<BillingInterval, number | null>): Promise<void> {
  for (const interval of ["month", "year"] as const) {
    const price = prices[interval];
    if (price === null) {
      // Removing a price retires the plan: it is no longer shown or sold, and is kept for the orders and
      // subscriptions that refer to it (those keep renewing).
      await tx.update(plans).set({ archivedAt: new Date() }).where(and(eq(plans.productId, productId), eq(plans.interval, interval), isNull(plans.archivedAt)));
      continue;
    }
    // Setting a price puts a retired plan back on sale.
    await tx
      .insert(plans)
      .values({ productId, interval, price, name: interval === "month" ? "Monthly" : "Yearly" })
      .onConflictDoUpdate({ target: [plans.productId, plans.interval], set: { price, archivedAt: null } });
  }
}

function listingColumns(input: ListingInput) {
  return {
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    category: input.category,
    industries: input.industries,
    features: input.features,
    websiteUrl: input.websiteUrl,
    documentationUrl: input.documentationUrl,
    demoVideoUrl: input.demoVideoUrl,
    supportEmail: input.supportEmail,
    supportUrl: input.supportUrl,
    systemRequirements: input.systemRequirements ?? null,
    trialDays: input.monthlyPrice || input.yearlyPrice ? input.trialDays : null,
  };
}

export async function createListing(developerId: string, input: ListingInput): Promise<Product> {
  return db.transaction(async (tx) => {
    const product = await single(
      tx
        .insert(products)
        .values({
          ...listingColumns(input),
          slug: await uniqueProductSlug(tx, input.name),
          type: "app",
          status: "live",
          icon: "app",
          worksWith: [],
          developerId,
          listingStatus: "draft",
          sortOrder: 100,
        })
        .returning(),
    );
    await syncPlans(tx, product.id, { month: input.monthlyPrice, year: input.yearlyPrice });
    await audit(tx, { actorId: developerId, action: "listing.created", entityId: product.id });
    return product;
  });
}

/** Locks the listing and checks the developer owns it. */
async function ownedListing(tx: Tx, developerId: string, productId: string): Promise<Product> {
  if (!isUuid(productId)) throw new UserFacingError("Application not found.");
  const product = await first(tx.select().from(products).where(eq(products.id, productId)).limit(1).for("update"));
  if (!product || product.developerId !== developerId) throw new UserFacingError("Application not found.");
  return product;
}

export async function updateListing(developerId: string, productId: string, input: ListingInput): Promise<void> {
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    if (!isEditableByDeveloper(product.listingStatus)) {
      throw new UserFacingError(
        product.listingStatus === "in_review"
          ? "This application is under review. Withdraw the submission to make changes."
          : "This application is suspended. Contact Corpus365 support.",
      );
    }
    // The public URL stays stable once published; drafts follow their name.
    const slug = product.publishedAt ? product.slug : await uniqueProductSlug(tx, input.name, product.id);
    await tx.update(products).set({ ...listingColumns(input), slug }).where(eq(products.id, product.id));
    await syncPlans(tx, product.id, { month: input.monthlyPrice, year: input.yearlyPrice });
  });
}

export async function setListingLogo(developerId: string, productId: string, file: File): Promise<void> {
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    if (!isEditableByDeveloper(product.listingStatus)) throw new UserFacingError("This application can't be edited right now.");
    const assetId = await storeUpload(developerId, file, "image", tx);
    await tx.update(products).set({ logoAssetId: assetId }).where(eq(products.id, product.id));
  });
}

export async function setListingDocumentation(developerId: string, productId: string, file: File): Promise<void> {
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    if (!isEditableByDeveloper(product.listingStatus)) throw new UserFacingError("This application can't be edited right now.");
    const assetId = await storeUpload(developerId, file, "document", tx);
    await tx.update(products).set({ documentationAssetId: assetId }).where(eq(products.id, product.id));
  });
}

export async function addScreenshot(developerId: string, productId: string, file: File, caption: string | null): Promise<void> {
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    if (!isEditableByDeveloper(product.listingStatus)) throw new UserFacingError("This application can't be edited right now.");
    const existing = await first(tx.select({ n: count(), last: max(productScreenshots.position) }).from(productScreenshots).where(eq(productScreenshots.productId, product.id)));
    if ((existing?.n ?? 0) >= MAX_SCREENSHOTS) throw new UserFacingError(`You can add up to ${MAX_SCREENSHOTS} screenshots.`);
    const assetId = await storeUpload(developerId, file, "image", tx);
    await tx.insert(productScreenshots).values({ productId: product.id, assetId, caption, position: (existing?.last ?? -1) + 1 });
  });
}

export async function removeScreenshot(developerId: string, productId: string, screenshotId: string): Promise<void> {
  if (!isUuid(screenshotId)) return;
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    if (!isEditableByDeveloper(product.listingStatus)) throw new UserFacingError("This application can't be edited right now.");
    await tx.delete(productScreenshots).where(and(eq(productScreenshots.id, screenshotId), eq(productScreenshots.productId, product.id)));
  });
}

export async function addRelease(developerId: string, productId: string, version: string, notes: string): Promise<void> {
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    const existing = await first(tx.select({ id: appReleases.id }).from(appReleases).where(and(eq(appReleases.productId, product.id), eq(appReleases.version, version))).limit(1));
    if (existing) throw new UserFacingError(`Version ${version} already has release notes.`);
    await tx.insert(appReleases).values({ productId: product.id, version, notes });
  });
}

/* ----------------------------------------------------------- workflow */

async function transition(tx: Tx, product: Product, actor: ListingActor, to: ListingStatus, actorId: string, note?: string | null): Promise<void> {
  if (!canTransition(actor, product.listingStatus, to)) {
    throw new UserFacingError(`An application that is "${LISTING_STATUS_LABEL[product.listingStatus]}" can't be moved to "${LISTING_STATUS_LABEL[to]}".`);
  }
  const now = new Date();
  await tx
    .update(products)
    .set({
      listingStatus: to,
      ...(to === "in_review" ? { submittedAt: now, reviewNote: null } : {}),
      ...(to === "published" && !product.publishedAt ? { publishedAt: now } : {}),
      ...(note !== undefined && actor === "admin" ? { reviewNote: note } : {}),
    })
    .where(eq(products.id, product.id));
  await audit(tx, { actorId, action: `listing.${to}`, entityId: product.id, detail: note ?? undefined });
}

export async function submitForReview(developerId: string, productId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    const [shots, productPlans] = await Promise.all([
      first(tx.select({ n: count() }).from(productScreenshots).where(eq(productScreenshots.productId, product.id))),
      tx.select({ id: plans.id }).from(plans).where(and(eq(plans.productId, product.id), isNull(plans.archivedAt))),
    ]);
    const problems = submissionProblems({ ...product, screenshotCount: shots?.n ?? 0, hasPricing: productPlans.length > 0 });
    if (problems.length) throw new UserFacingError(`Before submitting: ${problems.join(" ")}`);
    await transition(tx, product, "developer", "in_review", developerId);
  });
  await notifyAdmins(`New application submitted for review`, `${config.appUrl}/admin/apps?status=in_review`);
}

export async function developerTransition(developerId: string, productId: string, to: Extract<ListingStatus, "draft" | "published" | "approved">): Promise<void> {
  await db.transaction(async (tx) => {
    const product = await ownedListing(tx, developerId, productId);
    await transition(tx, product, "developer", to, developerId);
  });
}

/** Admin decisions: approve, reject (with a reason) or suspend; the publisher is emailed. */
export async function reviewListing(input: {
  adminId: string;
  productId: string;
  decision: Extract<ListingStatus, "approved" | "rejected" | "suspended">;
  note: string | null;
}): Promise<void> {
  if (input.decision !== "approved" && !input.note) throw new UserFacingError("Give the publisher a reason so they can fix it.");
  if (!isUuid(input.productId)) throw new UserFacingError("Application not found.");
  const product = await db.transaction(async (tx) => {
    const found = await first(tx.select().from(products).where(eq(products.id, input.productId)).limit(1).for("update"));
    if (!found || !found.developerId) throw new UserFacingError("Only publisher applications go through review.");
    await transition(tx, found, "admin", input.decision, input.adminId, input.note);
    return found;
  });

  const developer = await first(db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, product.developerId!)).limit(1));
  if (!developer) return;
  const messages = {
    approved: `Good news: "${product.name}" has been approved. Publish it from your console when you're ready: ${config.appUrl}/developer/apps/${product.id}`,
    rejected: `"${product.name}" needs changes before it can be published.\n\nReviewer notes: ${input.note}\n\nUpdate it and resubmit: ${config.appUrl}/developer/apps/${product.id}`,
    suspended: `"${product.name}" has been suspended from the marketplace.\n\nReason: ${input.note}\n\nReply to this email to resolve it.`,
  } as const;
  await getMailer().send({ to: developer.email, subject: `Corpus365 review: ${product.name} ${input.decision}`, text: `Hi ${developer.name},\n\n${messages[input.decision]}` });
}

async function notifyAdmins(subject: string, link: string): Promise<void> {
  const admins = await db.select({ email: users.email }).from(users).where(eq(users.role, "admin"));
  await Promise.all(admins.map((a) => getMailer().send({ to: a.email, subject, text: `${subject}.\n\nReview queue: ${link}` })));
}

/** Developer-owned product ids (for scoping analytics and interest). */
export async function developerProductIds(developerId: string): Promise<string[]> {
  return (await db.select({ id: products.id }).from(products).where(eq(products.developerId, developerId))).map((r) => r.id);
}


/** Screenshots (with captions) and release notes for a public product page. */
export async function publicListingExtras(productId: string) {
  const [screenshots, releases] = await Promise.all([
    db.select().from(productScreenshots).where(eq(productScreenshots.productId, productId)).orderBy(asc(productScreenshots.position), asc(productScreenshots.createdAt)),
    db.select().from(appReleases).where(eq(appReleases.productId, productId)).orderBy(desc(appReleases.releasedAt)).limit(10),
  ]);
  return { screenshots, releases };
}
