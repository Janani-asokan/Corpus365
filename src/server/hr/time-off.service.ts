import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { first, isUniqueViolation, single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { UserFacingError } from "@/lib/errors";
import { addDays, daysBetween, istInstant, minutesOf, todayIn, workingDays } from "@/domain/hr";
import { isUuid } from "@/server/services/catalog.service";
import type { HrContext } from "./context";
import { approvableEmployeeIds, canApproveFor, orgEmployee } from "./org.service";

/* ------------------------------------------------------------ attendance */

export async function todayEntry(employeeId: string) {
  return (await first(db.select().from(t.hrAttendance).where(and(eq(t.hrAttendance.employeeId, employeeId), eq(t.hrAttendance.day, todayIn()))).limit(1))) ?? null;
}

export async function checkIn(ctx: HrContext): Promise<void> {
  try {
    await db.insert(t.hrAttendance).values({ employeeId: ctx.me.id, day: todayIn(), checkIn: new Date() });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("You have already checked in today.");
    throw e;
  }
}

export async function checkOut(ctx: HrContext): Promise<void> {
  const rows = await db
    .update(t.hrAttendance)
    .set({ checkOut: new Date() })
    .where(and(eq(t.hrAttendance.employeeId, ctx.me.id), eq(t.hrAttendance.day, todayIn()), isNull(t.hrAttendance.checkOut)))
    .returning({ id: t.hrAttendance.id });
  if (rows.length === 0) throw new UserFacingError("Check in first.");
}

export async function attendanceBetween(employeeIds: string[], from: string, to: string) {
  if (employeeIds.length === 0) return [];
  return db
    .select()
    .from(t.hrAttendance)
    .where(and(inArray(t.hrAttendance.employeeId, employeeIds), gte(t.hrAttendance.day, from), lte(t.hrAttendance.day, to)))
    .orderBy(asc(t.hrAttendance.day));
}

export async function requestRegularisation(ctx: HrContext, input: { day: string; checkIn: string; checkOut: string; reason: string }) {
  if (input.day >= todayIn()) throw new UserFacingError("You can only correct attendance for past days.");
  if (input.day < addDays(todayIn(), -60)) throw new UserFacingError("Corrections are possible for the last 60 days.");
  if (minutesOf(input.checkOut) <= minutesOf(input.checkIn)) throw new UserFacingError("Check-out must be after check-in.");
  const open = await first(
    db.select({ id: t.hrRegularisations.id }).from(t.hrRegularisations).where(and(eq(t.hrRegularisations.employeeId, ctx.me.id), eq(t.hrRegularisations.day, input.day), eq(t.hrRegularisations.status, "pending"))),
  );
  if (open) throw new UserFacingError("You already asked to correct that day.");
  await db.insert(t.hrRegularisations).values({ ...input, employeeId: ctx.me.id });
}

export async function myRegularisations(employeeId: string) {
  return db.select().from(t.hrRegularisations).where(eq(t.hrRegularisations.employeeId, employeeId)).orderBy(desc(t.hrRegularisations.createdAt)).limit(20);
}

export async function decideRegularisation(ctx: HrContext, id: string, approve: boolean) {
  await db.transaction(async (tx) => {
    if (!isUuid(id)) throw new UserFacingError("Request not found.");
    const row = await first(tx.select().from(t.hrRegularisations).where(eq(t.hrRegularisations.id, id)).for("update"));
    const employee = row && (await orgEmployee(ctx.org.id, row.employeeId, tx));
    if (!row || !employee || !(await canApproveFor(ctx, employee))) throw new UserFacingError("Request not found.");
    if (row.status !== "pending") throw new UserFacingError("This request was already decided.");
    await tx.update(t.hrRegularisations).set({ status: approve ? "approved" : "rejected", decidedBy: ctx.me.id, decidedAt: new Date() }).where(eq(t.hrRegularisations.id, id));
    if (approve) {
      const values = { employeeId: row.employeeId, day: row.day, checkIn: istInstant(row.day, row.checkIn), checkOut: istInstant(row.day, row.checkOut), source: "regularised" };
      await tx.insert(t.hrAttendance).values(values).onConflictDoUpdate({ target: [t.hrAttendance.employeeId, t.hrAttendance.day], set: { checkIn: values.checkIn, checkOut: values.checkOut, source: "regularised" } });
    }
  });
}

/* ------------------------------------------------------------------ leave */

export async function leaveTypes(orgId: string) {
  return db.select().from(t.hrLeaveTypes).where(eq(t.hrLeaveTypes.orgId, orgId)).orderBy(asc(t.hrLeaveTypes.name));
}

export async function holidays(orgId: string, from?: string, to?: string) {
  return db
    .select()
    .from(t.hrHolidays)
    .where(and(eq(t.hrHolidays.orgId, orgId), from ? gte(t.hrHolidays.day, from) : undefined, to ? lte(t.hrHolidays.day, to) : undefined))
    .orderBy(asc(t.hrHolidays.day));
}

export async function addHoliday(ctx: HrContext, input: { day: string; name: string }) {
  try {
    await db.insert(t.hrHolidays).values({ ...input, orgId: ctx.org.id });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("There is already a holiday on that day.");
    throw e;
  }
}

export async function removeHoliday(ctx: HrContext, id: string) {
  if (isUuid(id)) await db.delete(t.hrHolidays).where(and(eq(t.hrHolidays.id, id), eq(t.hrHolidays.orgId, ctx.org.id)));
}

export async function addLeaveType(ctx: HrContext, input: { name: string; annualDays: number; paid: boolean }) {
  try {
    await db.insert(t.hrLeaveTypes).values({ ...input, orgId: ctx.org.id });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("That leave type already exists.");
    throw e;
  }
}

/** Per-type balance for the calendar year: quota minus approved and pending days. */
export async function leaveBalances(orgId: string, employeeIds: string[], year = Number(todayIn().slice(0, 4))) {
  const types = await leaveTypes(orgId);
  if (employeeIds.length === 0) return { types, rows: [] as { employeeId: string; typeId: string; booked: number; pending: number }[] };
  const rows = await db
    .select({
      employeeId: t.hrLeaveRequests.employeeId,
      typeId: t.hrLeaveRequests.leaveTypeId,
      booked: sql<number>`coalesce(sum(${t.hrLeaveRequests.days}) filter (where ${t.hrLeaveRequests.status} = 'approved'), 0)::int`,
      pending: sql<number>`coalesce(sum(${t.hrLeaveRequests.days}) filter (where ${t.hrLeaveRequests.status} = 'pending'), 0)::int`,
    })
    .from(t.hrLeaveRequests)
    .where(and(inArray(t.hrLeaveRequests.employeeId, employeeIds), gte(t.hrLeaveRequests.fromDate, `${year}-01-01`), lte(t.hrLeaveRequests.fromDate, `${year}-12-31`)))
    .groupBy(t.hrLeaveRequests.employeeId, t.hrLeaveRequests.leaveTypeId);
  return { types, rows };
}

export async function applyLeave(ctx: HrContext, input: { leaveTypeId: string; fromDate: string; toDate: string; reason: string }) {
  if (input.toDate < input.fromDate) throw new UserFacingError("The end date must be on or after the start date.");
  if (input.fromDate.slice(0, 4) !== input.toDate.slice(0, 4)) throw new UserFacingError("Apply separately for each calendar year.");
  if (daysBetween(input.fromDate, input.toDate).length > 90) throw new UserFacingError("Leave can be at most 90 days at a time.");
  await db.transaction(async (tx) => {
    // Serialise one employee's applications so two tabs can't both spend the same balance.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${ctx.me.id}))`);
    const type = await first(tx.select().from(t.hrLeaveTypes).where(and(eq(t.hrLeaveTypes.id, input.leaveTypeId), eq(t.hrLeaveTypes.orgId, ctx.org.id))));
    if (!type) throw new UserFacingError("Choose a leave type.");
    const hol = await tx.select({ day: t.hrHolidays.day }).from(t.hrHolidays).where(and(eq(t.hrHolidays.orgId, ctx.org.id), gte(t.hrHolidays.day, input.fromDate), lte(t.hrHolidays.day, input.toDate)));
    const days = workingDays(input.fromDate, input.toDate, ctx.org.weeklyOffs, new Set(hol.map((h) => h.day)));
    if (days === 0) throw new UserFacingError("Those dates are all weekly offs or holidays.");
    const overlap = await first(
      tx
        .select({ id: t.hrLeaveRequests.id })
        .from(t.hrLeaveRequests)
        .where(and(eq(t.hrLeaveRequests.employeeId, ctx.me.id), inArray(t.hrLeaveRequests.status, ["pending", "approved"]), lte(t.hrLeaveRequests.fromDate, input.toDate), gte(t.hrLeaveRequests.toDate, input.fromDate))),
    );
    if (overlap) throw new UserFacingError("You already have leave on some of those days.");
    const year = input.fromDate.slice(0, 4);
    const used = await single(
      tx
        .select({ n: sql<number>`coalesce(sum(${t.hrLeaveRequests.days}), 0)::int` })
        .from(t.hrLeaveRequests)
        .where(and(eq(t.hrLeaveRequests.employeeId, ctx.me.id), eq(t.hrLeaveRequests.leaveTypeId, type.id), inArray(t.hrLeaveRequests.status, ["pending", "approved"]), gte(t.hrLeaveRequests.fromDate, `${year}-01-01`), lte(t.hrLeaveRequests.fromDate, `${year}-12-31`))),
    );
    if (Number(used.n) + days > type.annualDays) throw new UserFacingError(`Not enough ${type.name} left: ${Math.max(0, type.annualDays - Number(used.n))} day(s) available, ${days} requested.`);
    await tx.insert(t.hrLeaveRequests).values({ ...input, employeeId: ctx.me.id, days });
  });
}

export async function cancelLeave(ctx: HrContext, id: string) {
  if (!isUuid(id)) return;
  const rows = await db
    .update(t.hrLeaveRequests)
    .set({ status: "cancelled" })
    .where(and(eq(t.hrLeaveRequests.id, id), eq(t.hrLeaveRequests.employeeId, ctx.me.id), inArray(t.hrLeaveRequests.status, ["pending", "approved"]), gte(t.hrLeaveRequests.fromDate, todayIn())))
    .returning({ id: t.hrLeaveRequests.id });
  if (rows.length === 0) throw new UserFacingError("Only upcoming leave can be cancelled.");
}

export async function decideLeave(ctx: HrContext, id: string, approve: boolean, note: string | null) {
  await db.transaction(async (tx) => {
    if (!isUuid(id)) throw new UserFacingError("Request not found.");
    const row = await first(tx.select().from(t.hrLeaveRequests).where(eq(t.hrLeaveRequests.id, id)).for("update"));
    const employee = row && (await orgEmployee(ctx.org.id, row.employeeId, tx));
    if (!row || !employee || !(await canApproveFor(ctx, employee))) throw new UserFacingError("Request not found.");
    if (row.status !== "pending") throw new UserFacingError("This request was already decided.");
    await tx.update(t.hrLeaveRequests).set({ status: approve ? "approved" : "rejected", decidedBy: ctx.me.id, decidedAt: new Date(), note }).where(eq(t.hrLeaveRequests.id, id));
  });
}

export async function leaveRequests(employeeIds: string[], filter: { status?: string; from?: string; to?: string } = {}) {
  if (employeeIds.length === 0) return [];
  return db
    .select({ request: t.hrLeaveRequests, type: t.hrLeaveTypes.name, employee: t.hrEmployees.name, code: t.hrEmployees.code })
    .from(t.hrLeaveRequests)
    .innerJoin(t.hrLeaveTypes, eq(t.hrLeaveTypes.id, t.hrLeaveRequests.leaveTypeId))
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrLeaveRequests.employeeId))
    .where(
      and(
        inArray(t.hrLeaveRequests.employeeId, employeeIds),
        filter.status ? eq(t.hrLeaveRequests.status, filter.status) : undefined,
        filter.from ? gte(t.hrLeaveRequests.toDate, filter.from) : undefined,
        filter.to ? lte(t.hrLeaveRequests.fromDate, filter.to) : undefined,
      ),
    )
    .orderBy(desc(t.hrLeaveRequests.fromDate))
    .limit(200);
}

/** Who is away on a given day (approved leave), for the team and the calendar. */
export async function onLeave(orgId: string, from: string, to: string) {
  return db
    .select({ employeeId: t.hrLeaveRequests.employeeId, name: t.hrEmployees.name, fromDate: t.hrLeaveRequests.fromDate, toDate: t.hrLeaveRequests.toDate, type: t.hrLeaveTypes.name })
    .from(t.hrLeaveRequests)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrLeaveRequests.employeeId))
    .innerJoin(t.hrLeaveTypes, eq(t.hrLeaveTypes.id, t.hrLeaveRequests.leaveTypeId))
    .where(and(eq(t.hrEmployees.orgId, orgId), eq(t.hrLeaveRequests.status, "approved"), lte(t.hrLeaveRequests.fromDate, to), gte(t.hrLeaveRequests.toDate, from)))
    .orderBy(asc(t.hrLeaveRequests.fromDate));
}

/* ------------------------------------------------------------ pending lists */

export async function pendingRegularisations(ctx: HrContext) {
  const ids = await approvableEmployeeIds(ctx);
  if (ids.length === 0) return [];
  return db
    .select({ request: t.hrRegularisations, employee: t.hrEmployees.name })
    .from(t.hrRegularisations)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrRegularisations.employeeId))
    .where(and(inArray(t.hrRegularisations.employeeId, ids), eq(t.hrRegularisations.status, "pending"), ne(t.hrRegularisations.employeeId, ctx.me.id)))
    .orderBy(asc(t.hrRegularisations.createdAt));
}
