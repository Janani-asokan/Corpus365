import { randomInt } from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { first, single } from "@/server/db/query";
import { verificationCodes } from "@/server/db/schema";
import { UserFacingError } from "@/lib/errors";
import { secureToken, sha256 } from "@/lib/random";

export type CodePurpose = "email_verify" | "phone_login" | "phone_link";

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
/** Minimum gap between two codes to the same address, and the hourly cap. */
const RESEND_SECONDS = 30;
const MAX_PER_HOUR = 5;

const hashCode = (id: string, code: string) => sha256(`${id}:${code}`);

/**
 * Creates a fresh 6-digit code (older unused codes for the same target stop
 * working). Throws a friendly error when codes are requested too often.
 */
export async function issueCode(purpose: CodePurpose, target: string, userId: string | null = null): Promise<string> {
  const recent = await db
    .select({ createdAt: verificationCodes.createdAt })
    .from(verificationCodes)
    .where(and(eq(verificationCodes.purpose, purpose), eq(verificationCodes.target, target), gt(verificationCodes.createdAt, new Date(Date.now() - 3_600_000))))
    .orderBy(desc(verificationCodes.createdAt));
  if (recent.length >= MAX_PER_HOUR) throw new UserFacingError("Too many codes requested. Please wait an hour and try again.");
  const last = recent[0];
  if (last && Date.now() - last.createdAt.getTime() < RESEND_SECONDS * 1000) {
    throw new UserFacingError(`Please wait ${RESEND_SECONDS} seconds before asking for another code.`);
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.transaction(async (tx) => {
    await tx
      .update(verificationCodes)
      .set({ consumedAt: new Date() })
      .where(and(eq(verificationCodes.purpose, purpose), eq(verificationCodes.target, target), isNull(verificationCodes.consumedAt)));
    const row = await single(
      tx.insert(verificationCodes).values({ purpose, target, userId, codeHash: "pending", expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000) }).returning({ id: verificationCodes.id }),
    );
    await tx.update(verificationCodes).set({ codeHash: hashCode(row.id, code) }).where(eq(verificationCodes.id, row.id));
  });
  return code;
}

/**
 * Checks a code. Each wrong guess counts against the latest code; after five
 * the code is burned. Returns the userId stored with the code (if any).
 */
export async function consumeCode(purpose: CodePurpose, target: string, code: string): Promise<{ userId: string | null }> {
  const clean = code.replace(/\s/g, "");
  return db.transaction(async (tx) => {
    const row = await first(
      tx
        .select()
        .from(verificationCodes)
        .where(and(eq(verificationCodes.purpose, purpose), eq(verificationCodes.target, target), isNull(verificationCodes.consumedAt)))
        .orderBy(desc(verificationCodes.createdAt))
        .limit(1)
        .for("update"),
    );
    if (!row || row.expiresAt.getTime() < Date.now() || row.attempts >= MAX_ATTEMPTS) {
      throw new UserFacingError("This code has expired. Ask for a new one.");
    }
    if (!/^\d{6}$/.test(clean) || hashCode(row.id, clean) !== row.codeHash) {
      await tx.update(verificationCodes).set({ attempts: sql`${verificationCodes.attempts} + 1` }).where(eq(verificationCodes.id, row.id));
      const left = MAX_ATTEMPTS - row.attempts - 1;
      throw new UserFacingError(left > 0 ? `That code isn’t right. ${left} attempt${left === 1 ? "" : "s"} left.` : "Too many wrong attempts. Ask for a new code.");
    }
    await tx.update(verificationCodes).set({ consumedAt: new Date() }).where(eq(verificationCodes.id, row.id));
    return { userId: row.userId };
  });
}

/** After a mobile OTP for an unknown number: a short-lived ticket proving the number is verified. */
export async function issuePhoneTicket(phone: string): Promise<string> {
  const ticket = secureToken();
  await db.insert(verificationCodes).values({ purpose: "phone_signup_ticket", target: phone, codeHash: sha256(ticket), expiresAt: new Date(Date.now() + 20 * 60_000) });
  return ticket;
}

/** Returns the verified phone number for a ticket without consuming it (consume on account creation). */
export async function readPhoneTicket(ticket: string): Promise<string | null> {
  const row = await first(
    db
      .select({ target: verificationCodes.target, expiresAt: verificationCodes.expiresAt })
      .from(verificationCodes)
      .where(and(eq(verificationCodes.purpose, "phone_signup_ticket"), eq(verificationCodes.codeHash, sha256(ticket)), isNull(verificationCodes.consumedAt)))
      .limit(1),
  );
  return row && row.expiresAt.getTime() > Date.now() ? row.target : null;
}

export async function consumePhoneTicket(ticket: string): Promise<void> {
  await db
    .update(verificationCodes)
    .set({ consumedAt: new Date() })
    .where(and(eq(verificationCodes.purpose, "phone_signup_ticket"), eq(verificationCodes.codeHash, sha256(ticket))));
}
