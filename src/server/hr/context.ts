import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { first } from "@/server/db/query";
import { hrEmployees, hrOrgs, type HrEmployee, type HrOrg } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/guards";
import type { SessionUser } from "@/server/auth/session";
import { COOKIE, config, isHrHost } from "@/lib/config";
import { UserFacingError } from "@/lib/errors";

export type HrContext = {
  user: SessionUser;
  org: HrOrg;
  me: HrEmployee;
  /** HR administrators manage everything in the organisation. */
  isAdmin: boolean;
  /** Has at least one direct report. */
  isManager: boolean;
  orgs: { id: string; name: string }[];
};

/**
 * Links employee records added by HR to the person's Corpus365 account the
 * first time they sign in, matched on a *verified* email address only.
 */
async function linkByEmail(user: SessionUser): Promise<void> {
  if (!user.emailVerifiedAt) return;
  await db
    .update(hrEmployees)
    .set({ userId: user.id })
    .where(and(isNull(hrEmployees.userId), sql`lower(${hrEmployees.email}) = lower(${user.email})`, eq(hrEmployees.status, "active")));
}

async function memberships(userId: string) {
  return db
    .select({ employee: hrEmployees, org: hrOrgs })
    .from(hrEmployees)
    .innerJoin(hrOrgs, eq(hrOrgs.id, hrEmployees.orgId))
    .where(and(eq(hrEmployees.userId, userId), eq(hrEmployees.status, "active")))
    .orderBy(asc(hrOrgs.createdAt));
}

const load = cache(async (): Promise<{ user: SessionUser | null; ctx: HrContext | null }> => {
  const user = await getCurrentUser();
  if (!user) return { user: null, ctx: null };
  let rows = await memberships(user.id);
  if (rows.length === 0) {
    await linkByEmail(user);
    rows = await memberships(user.id);
  }
  if (rows.length === 0) return { user, ctx: null };
  const chosen = (await cookies()).get(COOKIE.hrOrg)?.value;
  const row = rows.find((r) => r.org.id === chosen) ?? rows[0]!;
  const reportee = await first(
    db.select({ id: hrEmployees.id }).from(hrEmployees).where(and(eq(hrEmployees.managerId, row.employee.id), eq(hrEmployees.status, "active"))).limit(1),
  );
  return {
    user,
    ctx: {
      user,
      org: row.org,
      me: row.employee,
      isAdmin: row.employee.access === "admin",
      isManager: Boolean(reportee) || row.employee.access === "manager",
      orgs: rows.map((r) => ({ id: r.org.id, name: r.org.name })),
    },
  };
});

/** Where to send a signed-out visitor so they come back to `path` signed in. */
export async function hrSignInUrl(path: string): Promise<string> {
  const host = (await headers()).get("host");
  if (isHrHost(host)) return `${config.appUrl}/auth/sso/start?return=${encodeURIComponent(path)}`;
  return `/login?next=${encodeURIComponent(path)}`;
}

export async function currentHrUser() {
  return load();
}

/** For pages and actions inside the HR workspace. */
export async function requireHr(options: { admin?: boolean; path?: string } = {}): Promise<HrContext> {
  const { user, ctx } = await load();
  if (!user) redirect(await hrSignInUrl(options.path ?? "/hr/home"));
  if (!ctx) redirect("/hr/setup");
  if (options.admin && !ctx.isAdmin) redirect("/hr/home?denied=1");
  return ctx;
}

/** For server actions: like requireHr but fails with a message instead of redirecting on permission. */
export async function hrAction(options: { admin?: boolean } = {}): Promise<HrContext> {
  const { user, ctx } = await load();
  if (!user) throw new UserFacingError("Please sign in again.");
  if (!ctx) throw new UserFacingError("Set up your organisation first.");
  if (options.admin && !ctx.isAdmin) throw new UserFacingError("Only HR administrators can do that.");
  return ctx;
}
