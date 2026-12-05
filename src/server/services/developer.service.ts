import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { first, isUniqueViolation, single } from "@/server/db/query";
import { developerProfiles, products, users, type DeveloperProfile, type User } from "@/server/db/schema";
import { slugify } from "@/domain/marketplace";
import { hashPassword } from "@/server/auth/password";
import { getMailer } from "@/server/mail/mailer";
import { UserFacingError } from "@/lib/errors";
import { config } from "@/lib/config";
import { audit } from "./audit.service";
import { findUserByEmail } from "./user.service";

const EMAIL_TAKEN = "An account with this email already exists. Sign in instead, or use a different email.";

/** Creates a publisher account. Publishing still requires each app to pass review. */
export async function registerDeveloper(input: {
  name: string;
  email: string;
  password: string;
  phone: string;
  displayName: string;
  website: string | null;
  country: string;
  supportEmail: string;
}): Promise<User> {
  if (await findUserByEmail(input.email)) throw new UserFacingError(EMAIL_TAKEN);
  const passwordHash = await hashPassword(input.password);
  const slug = await uniqueDeveloperSlug(input.displayName);

  const user = await db
    .transaction(async (tx) => {
      const created = await single(
        tx.insert(users).values({ name: input.name, email: input.email, phone: input.phone, role: "developer", passwordHash, companyName: input.displayName }).returning(),
      );
      await tx.insert(developerProfiles).values({
        userId: created.id,
        slug,
        displayName: input.displayName,
        website: input.website,
        country: input.country,
        supportEmail: input.supportEmail,
        agreementAcceptedAt: new Date(),
      });
      await audit(tx, { actorId: created.id, action: "developer.registered", entityId: created.id });
      return created;
    })
    .catch((error) => {
      if (isUniqueViolation(error, "users_email_key")) throw new UserFacingError(EMAIL_TAKEN);
      throw error;
    });

  await getMailer().send({
    to: user.email,
    subject: "Welcome to Corpus365 for publishers",
    text: `Hi ${user.name},\n\nYour publisher account for ${input.displayName} is ready. Submit your first application at ${config.appUrl}/developer/apps/new. Every application is reviewed before it appears in the marketplace.`,
  });
  return user;
}

async function uniqueDeveloperSlug(name: string): Promise<string> {
  const base = slugify(name) || "publisher";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const taken = await first(db.select({ slug: developerProfiles.slug }).from(developerProfiles).where(eq(developerProfiles.slug, candidate)).limit(1));
    if (!taken) return candidate;
  }
  throw new Error("Could not allocate a publisher slug");
}

export async function getDeveloperProfile(userId: string): Promise<DeveloperProfile | null> {
  return (await first(db.select().from(developerProfiles).where(eq(developerProfiles.userId, userId)).limit(1))) ?? null;
}

export async function getPublicDeveloper(slug: string) {
  return (
    (await first(
      db
        .select({ profile: developerProfiles, joinedAt: users.createdAt })
        .from(developerProfiles)
        .innerJoin(users, eq(users.id, developerProfiles.userId))
        .where(eq(developerProfiles.slug, slug))
        .limit(1),
    )) ?? null
  );
}

export async function updateDeveloperProfile(
  userId: string,
  input: { displayName: string; website: string | null; bio?: string | null; country: string; supportEmail: string },
): Promise<void> {
  await db.update(developerProfiles).set({ ...input, bio: input.bio ?? null }).where(eq(developerProfiles.userId, userId));
  await db.update(users).set({ companyName: input.displayName }).where(eq(users.id, userId));
}

/** Admin: list publishers with their listing counts. */
export async function listDevelopers() {
  return db
    .select({
      profile: developerProfiles,
      user: { id: users.id, name: users.name, email: users.email, createdAt: users.createdAt },
      apps: sql<number>`(select count(*) from ${products} p where p.developer_id = ${developerProfiles.userId})`.mapWith(Number),
      published: sql<number>`(select count(*) from ${products} p where p.developer_id = ${developerProfiles.userId} and p.listing_status = 'published')`.mapWith(Number),
    })
    .from(developerProfiles)
    .innerJoin(users, eq(users.id, developerProfiles.userId))
    .orderBy(desc(users.createdAt));
}

export async function setDeveloperVerified(adminId: string, developerId: string, verified: boolean): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(developerProfiles).set({ verifiedAt: verified ? new Date() : null }).where(eq(developerProfiles.userId, developerId));
    await audit(tx, { actorId: adminId, action: verified ? "developer.verified" : "developer.unverified", entityId: developerId });
  });
}
