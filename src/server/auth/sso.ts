import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/server/db/client";
import { first } from "@/server/db/query";
import { ssoTickets } from "@/server/db/schema";
import { secureToken, sha256 } from "@/lib/random";

const TICKET_SECONDS = 60;

/**
 * One-time tickets carry a signed-in session from corpus365.com to
 * hr.corpus365.com (cookies can't cross hosts). Only the SHA-256 is stored;
 * a ticket works once, within a minute.
 */
export async function issueSsoTicket(userId: string): Promise<string> {
  const ticket = secureToken();
  await db.insert(ssoTickets).values({ id: sha256(ticket), userId, expiresAt: new Date(Date.now() + TICKET_SECONDS * 1000) });
  return ticket;
}

export async function redeemSsoTicket(ticket: string): Promise<string | null> {
  if (!ticket || ticket.length > 200) return null;
  const row = await first(
    db
      .update(ssoTickets)
      .set({ usedAt: new Date() })
      .where(and(eq(ssoTickets.id, sha256(ticket)), isNull(ssoTickets.usedAt), gt(ssoTickets.expiresAt, new Date())))
      .returning({ userId: ssoTickets.userId }),
  );
  return row?.userId ?? null;
}

/** Only paths inside Corpus365 HR may be the destination. */
export function safeHrPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/hr") || value.startsWith("//") || value.includes("\\")) return "/hr/home";
  return value;
}
