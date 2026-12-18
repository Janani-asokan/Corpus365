import "server-only";
import { and, count, desc, eq, gt, gte, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db/client";
import { single } from "@/server/db/query";
import { partnerProfiles as pp, sessions, signInEvents, users } from "@/server/db/schema";
import { hashPassword } from "@/server/auth/password";
import { ROLES, type Role } from "@/domain/constants";
import { UserFacingError } from "@/lib/errors";
import { audit } from "./audit.service";

const DAY = 86_400_000;
const zeroRoles = () => Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>;

/** Accounts per role, partners per status, who is signed in and how people sign in. */
export async function getUserMetrics(now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const week = new Date(now.getTime() - 7 * DAY);
  const month = new Date(now.getTime() - 30 * DAY);

  const [byRole, partners, signedIn, signInsByRole, methods, newThisWeek] = await Promise.all([
    db.select({ role: users.role, value: count() }).from(users).groupBy(users.role),
    db.select({ status: pp.status, value: count() }).from(pp).groupBy(pp.status),
    // People with a live (unexpired) session, per role.
    db
      .select({ role: users.role, value: sql<number>`count(distinct ${users.id})`.mapWith(Number) })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(gt(sessions.expiresAt, now))
      .groupBy(users.role),
    db
      .select({
        role: users.role,
        today: sql<number>`count(distinct ${users.id}) filter (where ${signInEvents.createdAt} >= ${today})`.mapWith(Number),
        week: sql<number>`count(distinct ${users.id}) filter (where ${signInEvents.createdAt} >= ${week})`.mapWith(Number),
        month: sql<number>`count(distinct ${users.id})`.mapWith(Number),
      })
      .from(signInEvents)
      .innerJoin(users, eq(users.id, signInEvents.userId))
      .where(gte(signInEvents.createdAt, month))
      .groupBy(users.role),
    db
      .select({ method: signInEvents.method, value: count() })
      .from(signInEvents)
      .where(gte(signInEvents.createdAt, month))
      .groupBy(signInEvents.method),
    db.select({ value: count() }).from(users).where(gte(users.createdAt, week)),
  ]);

  const accounts = zeroRoles();
  for (const r of byRole) accounts[r.role] = r.value;
  const live = zeroRoles();
  for (const r of signedIn) live[r.role] = r.value;
  const active = { today: zeroRoles(), week: zeroRoles(), month: zeroRoles() };
  for (const r of signInsByRole) {
    active.today[r.role] = r.today;
    active.week[r.role] = r.week;
    active.month[r.role] = r.month;
  }
  const partnerStatus: Record<string, number> = {};
  for (const p of partners) partnerStatus[p.status] = p.value;
  const sum = (m: Record<Role, number>) => Object.values(m).reduce((a, b) => a + b, 0);

  return {
    accounts,
    totalAccounts: sum(accounts),
    newThisWeek: newThisWeek[0]?.value ?? 0,
    partnerStatus,
    live,
    totalLive: sum(live),
    active,
    methods: Object.fromEntries(methods.map((m) => [m.method, m.value])) as Record<string, number>,
  };
}

export async function listRecentSignIns(limit = 15) {
  return db
    .select({ at: signInEvents.createdAt, method: signInEvents.method, id: users.id, name: users.name, email: users.email, role: users.role })
    .from(signInEvents)
    .innerJoin(users, eq(users.id, signInEvents.userId))
    .orderBy(desc(signInEvents.createdAt))
    .limit(limit);
}

export async function listUsers({ q, role, limit = 50 }: { q?: string; role?: Role; limit?: number }) {
  const where: SQL[] = [];
  if (role) where.push(eq(users.role, role));
  const term = q?.trim();
  if (term) {
    const like = `%${term.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(users.name, like), ilike(users.email, like), ilike(users.companyName, like), ilike(users.phone, like))!);
  }
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      phone: users.phone,
      phoneVerified: sql<boolean>`${users.phoneVerifiedAt} is not null`,
      google: sql<boolean>`${users.googleSub} is not null`,
      hasPassword: sql<boolean>`${users.passwordHash} is not null`,
      emailVerified: sql<boolean>`${users.emailVerifiedAt} is not null`,
      companyName: users.companyName,
      city: users.city,
      partnerStatus: pp.status,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
      lastMethod: sql<string | null>`(select ${signInEvents.method} from ${signInEvents} where ${signInEvents.userId} = ${users.id} order by ${signInEvents.createdAt} desc limit 1)`,
      signedIn: sql<boolean>`exists (select 1 from ${sessions} where ${sessions.userId} = ${users.id} and ${sessions.expiresAt} > now())`,
    })
    .from(users)
    .leftJoin(pp, eq(pp.userId, users.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(sql`${users.lastLoginAt} desc nulls last`, desc(users.createdAt))
    .limit(limit);
}

/** Creates another administrator. Existing accounts are never changed here. */
export async function createAdmin(actorId: string, input: { name: string; email: string; password: string }) {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing.length) throw new UserFacingError("An account already uses this email. Use a different email for the admin account.");
  const admin = await single(
    db
      .insert(users)
      .values({ name: input.name, email: input.email, role: "admin", passwordHash: await hashPassword(input.password), emailVerifiedAt: new Date() })
      .returning({ id: users.id }),
  );
  await audit(db, { actorId, action: "user.admin_created", entityId: admin.id, detail: input.email });
  return admin;
}
