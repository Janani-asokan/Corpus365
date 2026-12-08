import "server-only";
import { and, asc, eq, gte, ilike, inArray, lte, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, type Executor } from "@/server/db/client";
import { first, isUniqueViolation, single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import type { SessionUser } from "@/server/auth/session";
import { getMailer } from "@/server/mail/mailer";
import { hrUrl } from "@/lib/config";
import { UserFacingError } from "@/lib/errors";
import { todayIn } from "@/domain/hr";
import { isUuid } from "@/server/services/catalog.service";
import type { HrContext } from "./context";

const DEFAULT_LEAVE_TYPES = [
  { name: "Casual Leave", annualDays: 12, paid: true },
  { name: "Sick Leave", annualDays: 12, paid: true },
  { name: "Earned Leave", annualDays: 15, paid: true },
  { name: "Leave Without Pay", annualDays: 30, paid: false },
];

const DEFAULT_LETTERS = [
  {
    name: "Employment confirmation",
    body: "Date: {{today}}\n\nTO WHOMSOEVER IT MAY CONCERN\n\nThis is to confirm that {{name}} (Employee code {{employee_code}}) has been working with {{organisation}} as {{designation}} in the {{department}} department since {{date_of_joining}}.\n\nThis letter is issued at the request of the employee.\n\nFor {{organisation}}\n\nAuthorised signatory",
  },
  {
    name: "Address proof",
    body: "Date: {{today}}\n\nTO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that {{name}} is an employee of {{organisation}}, working as {{designation}} since {{date_of_joining}}. The employee has requested this letter for address verification.\n\nFor {{organisation}}\n\nAuthorised signatory",
  },
];

/* ------------------------------------------------------------ setup */

export async function createOrganisation(
  user: SessionUser,
  input: { name: string; gstin: string | null; designation: string; saturdaysOff: boolean },
): Promise<string> {
  return db.transaction(async (tx) => {
    const org = await single(
      tx.insert(t.hrOrgs).values({ name: input.name, gstin: input.gstin, ownerId: user.id, weeklyOffs: input.saturdaysOff ? [0, 6] : [0] }).returning(),
    );
    const dept = await single(tx.insert(t.hrDepartments).values({ orgId: org.id, name: "Management" }).returning());
    const shift = await single(tx.insert(t.hrShifts).values({ orgId: org.id, name: "General", startTime: "09:00", endTime: "18:00" }).returning());
    await tx.insert(t.hrEmployees).values({
      orgId: org.id,
      userId: user.id,
      code: "EMP-001",
      name: user.name,
      email: user.email,
      phone: user.phone,
      departmentId: dept.id,
      designation: input.designation,
      shiftId: shift.id,
      access: "admin",
      dateOfJoining: todayIn(),
    });
    await tx.insert(t.hrLeaveTypes).values(DEFAULT_LEAVE_TYPES.map((l) => ({ ...l, orgId: org.id })));
    await tx.insert(t.hrLetterTemplates).values(DEFAULT_LETTERS.map((l) => ({ ...l, orgId: org.id })));
    return org.id;
  });
}

export async function updateOrganisation(ctx: HrContext, input: { name: string; gstin: string | null; weeklyOffs: number[] }) {
  await db.update(t.hrOrgs).set(input).where(eq(t.hrOrgs.id, ctx.org.id));
}

/* ------------------------------------------------------------ lookups */

export async function departments(orgId: string) {
  return db.select().from(t.hrDepartments).where(eq(t.hrDepartments.orgId, orgId)).orderBy(asc(t.hrDepartments.name));
}

export async function shifts(orgId: string) {
  return db.select().from(t.hrShifts).where(eq(t.hrShifts.orgId, orgId)).orderBy(asc(t.hrShifts.name));
}

export async function addDepartment(ctx: HrContext, name: string) {
  try {
    await db.insert(t.hrDepartments).values({ orgId: ctx.org.id, name });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("That department already exists.");
    throw e;
  }
}

export async function addShift(ctx: HrContext, input: { name: string; startTime: string; endTime: string; graceMinutes: number }) {
  try {
    await db.insert(t.hrShifts).values({ ...input, orgId: ctx.org.id });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("A shift with that name already exists.");
    throw e;
  }
}

/** Options for employee pickers. */
export async function employeeOptions(orgId: string) {
  return db
    .select({ id: t.hrEmployees.id, name: t.hrEmployees.name, code: t.hrEmployees.code })
    .from(t.hrEmployees)
    .where(and(eq(t.hrEmployees.orgId, orgId), eq(t.hrEmployees.status, "active")))
    .orderBy(asc(t.hrEmployees.name));
}

const manager = alias(t.hrEmployees, "manager");

export async function listEmployees(orgId: string, filter: { q?: string; departmentId?: string; status?: "active" | "exited" } = {}) {
  const q = filter.q?.trim();
  return db
    .select({ employee: t.hrEmployees, department: t.hrDepartments.name, manager: manager.name, shift: t.hrShifts.name })
    .from(t.hrEmployees)
    .leftJoin(t.hrDepartments, eq(t.hrDepartments.id, t.hrEmployees.departmentId))
    .leftJoin(manager, eq(manager.id, t.hrEmployees.managerId))
    .leftJoin(t.hrShifts, eq(t.hrShifts.id, t.hrEmployees.shiftId))
    .where(
      and(
        eq(t.hrEmployees.orgId, orgId),
        eq(t.hrEmployees.status, filter.status ?? "active"),
        filter.departmentId && isUuid(filter.departmentId) ? eq(t.hrEmployees.departmentId, filter.departmentId) : undefined,
        q ? or(ilike(t.hrEmployees.name, `%${q}%`), ilike(t.hrEmployees.email, `%${q}%`), ilike(t.hrEmployees.code, `%${q}%`), ilike(t.hrEmployees.designation, `%${q}%`)) : undefined,
      ),
    )
    .orderBy(asc(t.hrEmployees.name));
}

/** An employee of the caller's organisation, or null. */
export async function orgEmployee(orgId: string, employeeId: string, executor: Executor = db) {
  if (!isUuid(employeeId)) return null;
  return (await first(executor.select().from(t.hrEmployees).where(and(eq(t.hrEmployees.id, employeeId), eq(t.hrEmployees.orgId, orgId))).limit(1))) ?? null;
}

export async function employeeProfile(orgId: string, employeeId: string) {
  if (!isUuid(employeeId)) return null;
  const row = await first(
    db
      .select({ employee: t.hrEmployees, department: t.hrDepartments.name, manager: manager.name, managerId: manager.id, shift: t.hrShifts })
      .from(t.hrEmployees)
      .leftJoin(t.hrDepartments, eq(t.hrDepartments.id, t.hrEmployees.departmentId))
      .leftJoin(manager, eq(manager.id, t.hrEmployees.managerId))
      .leftJoin(t.hrShifts, eq(t.hrShifts.id, t.hrEmployees.shiftId))
      .where(and(eq(t.hrEmployees.id, employeeId), eq(t.hrEmployees.orgId, orgId)))
      .limit(1),
  );
  return row ?? null;
}

export async function reportees(employeeId: string) {
  return db
    .select({ id: t.hrEmployees.id, name: t.hrEmployees.name, designation: t.hrEmployees.designation, code: t.hrEmployees.code })
    .from(t.hrEmployees)
    .where(and(eq(t.hrEmployees.managerId, employeeId), eq(t.hrEmployees.status, "active")))
    .orderBy(asc(t.hrEmployees.name));
}

export async function careerHistory(employeeId: string) {
  return db.select().from(t.hrCareerHistory).where(eq(t.hrCareerHistory.employeeId, employeeId)).orderBy(sql`${t.hrCareerHistory.createdAt} desc`);
}

/* ------------------------------------------------------------ approvals */

/**
 * Who may approve an employee's requests: HR admins, the employee's manager,
 * or someone the manager delegated approvals to for today. Never yourself.
 */
export async function canApproveFor(ctx: HrContext, employee: Pick<t.HrEmployee, "id" | "orgId" | "managerId">): Promise<boolean> {
  if (employee.orgId !== ctx.org.id || employee.id === ctx.me.id) return false;
  if (ctx.isAdmin || employee.managerId === ctx.me.id) return true;
  if (!employee.managerId) return false;
  const today = todayIn();
  const delegation = await first(
    db
      .select({ id: t.hrDelegations.id })
      .from(t.hrDelegations)
      .where(and(eq(t.hrDelegations.fromEmployeeId, employee.managerId), eq(t.hrDelegations.toEmployeeId, ctx.me.id), lte(t.hrDelegations.fromDate, today), gte(t.hrDelegations.toDate, today)))
      .limit(1),
  );
  return Boolean(delegation);
}

/** Employees whose requests the caller can approve (for approval inboxes). */
export async function approvableEmployeeIds(ctx: HrContext): Promise<string[]> {
  if (ctx.isAdmin) {
    const rows = await db.select({ id: t.hrEmployees.id }).from(t.hrEmployees).where(and(eq(t.hrEmployees.orgId, ctx.org.id), ne(t.hrEmployees.id, ctx.me.id)));
    return rows.map((r) => r.id);
  }
  const today = todayIn();
  const delegators = await db
    .select({ id: t.hrDelegations.fromEmployeeId })
    .from(t.hrDelegations)
    .where(and(eq(t.hrDelegations.toEmployeeId, ctx.me.id), lte(t.hrDelegations.fromDate, today), gte(t.hrDelegations.toDate, today)));
  const managers = [ctx.me.id, ...delegators.map((d) => d.id)];
  const rows = await db
    .select({ id: t.hrEmployees.id })
    .from(t.hrEmployees)
    .where(and(eq(t.hrEmployees.orgId, ctx.org.id), inArray(t.hrEmployees.managerId, managers), ne(t.hrEmployees.id, ctx.me.id)));
  return rows.map((r) => r.id);
}

/* ------------------------------------------------------------ employees */

export type EmployeeInput = {
  name: string;
  email: string;
  phone: string | null;
  code: string | null;
  departmentId: string | null;
  designation: string;
  managerId: string | null;
  shiftId: string | null;
  access: (typeof t.HR_ACCESS)[number];
  dateOfJoining: string;
  dateOfBirth: string | null;
  workLocation: string | null;
};

async function nextCode(orgId: string, executor: Executor): Promise<string> {
  const row = await single(
    executor
      .select({ n: sql<number>`coalesce(max(nullif(regexp_replace(${t.hrEmployees.code}, '\\D', '', 'g'), '')::int), 0)` })
      .from(t.hrEmployees)
      .where(and(eq(t.hrEmployees.orgId, orgId), sql`${t.hrEmployees.code} ~ '^EMP-[0-9]+$'`)),
  );
  return `EMP-${String(Number(row.n) + 1).padStart(3, "0")}`;
}

async function checkReferences(orgId: string, input: Pick<EmployeeInput, "departmentId" | "managerId" | "shiftId">, executor: Executor) {
  if (input.departmentId && !(await first(executor.select({ id: t.hrDepartments.id }).from(t.hrDepartments).where(and(eq(t.hrDepartments.id, input.departmentId), eq(t.hrDepartments.orgId, orgId))))))
    throw new UserFacingError("Choose a department from the list.");
  if (input.shiftId && !(await first(executor.select({ id: t.hrShifts.id }).from(t.hrShifts).where(and(eq(t.hrShifts.id, input.shiftId), eq(t.hrShifts.orgId, orgId))))))
    throw new UserFacingError("Choose a shift from the list.");
  if (input.managerId && !(await orgEmployee(orgId, input.managerId, executor))) throw new UserFacingError("Choose a reporting manager from the list.");
}

export async function addEmployee(ctx: HrContext, input: EmployeeInput): Promise<string> {
  const created = await db.transaction(async (tx) => {
    await checkReferences(ctx.org.id, input, tx);
    try {
      return await single(
        tx
          .insert(t.hrEmployees)
          .values({ ...input, orgId: ctx.org.id, email: input.email.toLowerCase(), code: input.code ?? (await nextCode(ctx.org.id, tx)) })
          .returning(),
      );
    } catch (e) {
      if (isUniqueViolation(e, "hr_employees_org_email_key")) throw new UserFacingError("Someone with that email is already in your organisation.");
      if (isUniqueViolation(e, "hr_employees_org_code_key")) throw new UserFacingError("That employee code is already used.");
      throw e;
    }
  });
  await getMailer()
    .send({
      to: created.email,
      subject: `${ctx.org.name} added you to Corpus365 HR`,
      text: `Hi ${created.name},\n\n${ctx.me.name} added you to ${ctx.org.name} on Corpus365 HR. Sign in with this email address (${created.email}) to apply for leave, check in and log your time:\n\n${hrUrl}/\n\nCorpus365`,
    })
    .catch((e) => console.error("[hr] invite email failed", e));
  return created.id;
}

export async function updateEmployee(ctx: HrContext, employeeId: string, input: EmployeeInput): Promise<void> {
  await db.transaction(async (tx) => {
    const before = await orgEmployee(ctx.org.id, employeeId, tx);
    if (!before) throw new UserFacingError("Employee not found.");
    await checkReferences(ctx.org.id, input, tx);
    if (input.managerId) {
      // Walk up the chain so nobody ends up reporting to their own report.
      let cursor: string | null = input.managerId;
      for (let i = 0; cursor && i < 50; i++) {
        if (cursor === employeeId) throw new UserFacingError("That would make the employee report to someone in their own team.");
        cursor = (await orgEmployee(ctx.org.id, cursor, tx))?.managerId ?? null;
      }
    }
    if (before.id === ctx.me.id && input.access !== "admin") throw new UserFacingError("You can't remove your own administrator access.");
    try {
      await tx.update(t.hrEmployees).set({ ...input, email: input.email.toLowerCase(), code: input.code ?? before.code }).where(eq(t.hrEmployees.id, employeeId));
    } catch (e) {
      if (isUniqueViolation(e, "hr_employees_org_email_key")) throw new UserFacingError("Someone with that email is already in your organisation.");
      if (isUniqueViolation(e, "hr_employees_org_code_key")) throw new UserFacingError("That employee code is already used.");
      throw e;
    }
    const names = async (table: "department" | "manager", value: string | null) => {
      if (!value) return null;
      if (table === "department") return (await first(tx.select({ n: t.hrDepartments.name }).from(t.hrDepartments).where(eq(t.hrDepartments.id, value))))?.n ?? null;
      return (await orgEmployee(ctx.org.id, value, tx))?.name ?? null;
    };
    const changes: { field: string; fromValue: string | null; toValue: string | null }[] = [];
    if (before.designation !== input.designation) changes.push({ field: "Designation", fromValue: before.designation, toValue: input.designation });
    if (before.departmentId !== input.departmentId) changes.push({ field: "Department", fromValue: await names("department", before.departmentId), toValue: await names("department", input.departmentId) });
    if (before.managerId !== input.managerId) changes.push({ field: "Reporting manager", fromValue: await names("manager", before.managerId), toValue: await names("manager", input.managerId) });
    if (changes.length) await tx.insert(t.hrCareerHistory).values(changes.map((c) => ({ ...c, employeeId, changedBy: ctx.user.id })));
  });
}

/* ------------------------------------------------------------ delegation */

export async function myDelegations(employeeId: string) {
  const to = alias(t.hrEmployees, "to_employee");
  const from = alias(t.hrEmployees, "from_employee");
  return db
    .select({ delegation: t.hrDelegations, toName: to.name, fromName: from.name })
    .from(t.hrDelegations)
    .innerJoin(to, eq(to.id, t.hrDelegations.toEmployeeId))
    .innerJoin(from, eq(from.id, t.hrDelegations.fromEmployeeId))
    .where(or(eq(t.hrDelegations.fromEmployeeId, employeeId), eq(t.hrDelegations.toEmployeeId, employeeId)))
    .orderBy(sql`${t.hrDelegations.fromDate} desc`);
}

export async function addDelegation(ctx: HrContext, input: { toEmployeeId: string; fromDate: string; toDate: string }) {
  if (input.toEmployeeId === ctx.me.id) throw new UserFacingError("Choose someone other than yourself.");
  if (!(await orgEmployee(ctx.org.id, input.toEmployeeId))) throw new UserFacingError("Choose a colleague from the list.");
  if (input.toDate < input.fromDate) throw new UserFacingError("The end date must be on or after the start date.");
  await db.insert(t.hrDelegations).values({ fromEmployeeId: ctx.me.id, ...input });
}

export async function removeDelegation(ctx: HrContext, delegationId: string) {
  if (!isUuid(delegationId)) return;
  await db.delete(t.hrDelegations).where(and(eq(t.hrDelegations.id, delegationId), eq(t.hrDelegations.fromEmployeeId, ctx.me.id)));
}
