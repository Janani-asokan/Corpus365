import "server-only";
import { and, asc, desc, eq, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/server/db/client";
import { first, isUniqueViolation } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { UserFacingError } from "@/lib/errors";
import { addDays, todayIn, weekStart } from "@/domain/hr";
import { isUuid } from "@/server/services/catalog.service";
import type { HrContext } from "./context";
import { approvableEmployeeIds, canApproveFor, orgEmployee } from "./org.service";

/* ------------------------------------------------------------ projects & jobs */

export async function projects(orgId: string) {
  const owner = alias(t.hrEmployees, "owner");
  return db
    .select({
      project: t.hrProjects,
      owner: owner.name,
      jobs: sql<number>`(select count(*) from ${t.hrJobs} where ${t.hrJobs.projectId} = ${t.hrProjects.id})::int`,
      openJobs: sql<number>`(select count(*) from ${t.hrJobs} where ${t.hrJobs.projectId} = ${t.hrProjects.id} and ${t.hrJobs.status} <> 'done')::int`,
      minutes: sql<number>`(select coalesce(sum(l.minutes), 0) from ${t.hrTimeLogs} l join ${t.hrJobs} j on j.id = l.job_id where j.project_id = ${t.hrProjects.id})::int`,
    })
    .from(t.hrProjects)
    .leftJoin(owner, eq(owner.id, t.hrProjects.ownerId))
    .where(eq(t.hrProjects.orgId, orgId))
    .orderBy(asc(t.hrProjects.status), asc(t.hrProjects.name));
}

export async function addProject(ctx: HrContext, input: { name: string; client: string | null; ownerId: string | null }) {
  if (input.ownerId && !(await orgEmployee(ctx.org.id, input.ownerId))) throw new UserFacingError("Choose a project owner from the list.");
  try {
    await db.insert(t.hrProjects).values({ ...input, orgId: ctx.org.id });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("A project with that name already exists.");
    throw e;
  }
}

export async function setProjectStatus(ctx: HrContext, id: string, status: "active" | "completed") {
  if (isUuid(id)) await db.update(t.hrProjects).set({ status }).where(and(eq(t.hrProjects.id, id), eq(t.hrProjects.orgId, ctx.org.id)));
}

export async function jobs(orgId: string, filter: { assigneeId?: string } = {}) {
  const assignee = alias(t.hrEmployees, "assignee");
  return db
    .select({
      job: t.hrJobs,
      project: t.hrProjects.name,
      assignee: assignee.name,
      minutes: sql<number>`(select coalesce(sum(${t.hrTimeLogs.minutes}), 0) from ${t.hrTimeLogs} where ${t.hrTimeLogs.jobId} = ${t.hrJobs.id})::int`,
    })
    .from(t.hrJobs)
    .innerJoin(t.hrProjects, eq(t.hrProjects.id, t.hrJobs.projectId))
    .leftJoin(assignee, eq(assignee.id, t.hrJobs.assigneeId))
    .where(and(eq(t.hrProjects.orgId, orgId), filter.assigneeId ? eq(t.hrJobs.assigneeId, filter.assigneeId) : undefined))
    .orderBy(asc(t.hrJobs.status), sql`${t.hrJobs.dueDate} asc nulls last`, asc(t.hrJobs.name));
}

export async function addJob(ctx: HrContext, input: { projectId: string; name: string; assigneeId: string | null; startDate: string | null; dueDate: string | null; plannedHours: number | null }) {
  const project = isUuid(input.projectId) && (await first(db.select().from(t.hrProjects).where(and(eq(t.hrProjects.id, input.projectId), eq(t.hrProjects.orgId, ctx.org.id)))));
  if (!project) throw new UserFacingError("Choose a project.");
  if (input.assigneeId && !(await orgEmployee(ctx.org.id, input.assigneeId))) throw new UserFacingError("Choose an assignee from the list.");
  if (input.startDate && input.dueDate && input.dueDate < input.startDate) throw new UserFacingError("The due date must be after the start date.");
  await db.insert(t.hrJobs).values(input);
}

export async function setJobStatus(ctx: HrContext, id: string, status: "open" | "in_progress" | "done") {
  if (!isUuid(id)) return;
  const job = await first(
    db.select({ job: t.hrJobs }).from(t.hrJobs).innerJoin(t.hrProjects, eq(t.hrProjects.id, t.hrJobs.projectId)).where(and(eq(t.hrJobs.id, id), eq(t.hrProjects.orgId, ctx.org.id))),
  );
  if (!job) throw new UserFacingError("Job not found.");
  if (!ctx.isAdmin && job.job.assigneeId !== ctx.me.id) throw new UserFacingError("Only the assignee or HR can update this job.");
  await db.update(t.hrJobs).set({ status }).where(eq(t.hrJobs.id, id));
}

async function jobInOrg(orgId: string, jobId: string | null) {
  if (!jobId) return true;
  if (!isUuid(jobId)) return false;
  return Boolean(await first(db.select({ id: t.hrJobs.id }).from(t.hrJobs).innerJoin(t.hrProjects, eq(t.hrProjects.id, t.hrJobs.projectId)).where(and(eq(t.hrJobs.id, jobId), eq(t.hrProjects.orgId, orgId)))));
}

/* ------------------------------------------------------------ time logs */

/** Days in a submitted or approved timesheet can no longer change. */
async function weekLocked(employeeId: string, day: string) {
  const sheet = await first(db.select({ status: t.hrTimesheets.status }).from(t.hrTimesheets).where(and(eq(t.hrTimesheets.employeeId, employeeId), eq(t.hrTimesheets.weekStart, weekStart(day)))));
  return sheet?.status === "pending" || sheet?.status === "approved";
}

export async function logTime(ctx: HrContext, input: { jobId: string | null; day: string; minutes: number; description: string | null; billable: boolean }) {
  if (input.day > todayIn()) throw new UserFacingError("You can't log time for a future day.");
  if (input.minutes <= 0 || input.minutes > 24 * 60) throw new UserFacingError("Enter between 1 minute and 24 hours.");
  if (!(await jobInOrg(ctx.org.id, input.jobId))) throw new UserFacingError("Choose a job from the list.");
  if (await weekLocked(ctx.me.id, input.day)) throw new UserFacingError("That week's timesheet is already submitted.");
  await db.insert(t.hrTimeLogs).values({ ...input, employeeId: ctx.me.id });
}

export async function deleteLog(ctx: HrContext, id: string) {
  if (!isUuid(id)) return;
  const log = await first(db.select().from(t.hrTimeLogs).where(and(eq(t.hrTimeLogs.id, id), eq(t.hrTimeLogs.employeeId, ctx.me.id))));
  if (!log) return;
  if (await weekLocked(ctx.me.id, log.day)) throw new UserFacingError("That week's timesheet is already submitted.");
  await db.delete(t.hrTimeLogs).where(eq(t.hrTimeLogs.id, id));
}

export async function runningTimer(employeeId: string) {
  return (await first(db.select().from(t.hrTimeLogs).where(and(eq(t.hrTimeLogs.employeeId, employeeId), isNotNull(t.hrTimeLogs.timerStartedAt))))) ?? null;
}

export async function startTimer(ctx: HrContext, input: { jobId: string | null; description: string | null; billable: boolean }) {
  if (!(await jobInOrg(ctx.org.id, input.jobId))) throw new UserFacingError("Choose a job from the list.");
  if (await weekLocked(ctx.me.id, todayIn())) throw new UserFacingError("This week's timesheet is already submitted.");
  try {
    await db.insert(t.hrTimeLogs).values({ ...input, employeeId: ctx.me.id, day: todayIn(), minutes: 0, timerStartedAt: new Date() });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("A timer is already running.");
    throw e;
  }
}

export async function stopTimer(ctx: HrContext) {
  const timer = await runningTimer(ctx.me.id);
  if (!timer?.timerStartedAt) throw new UserFacingError("No timer is running.");
  const elapsed = Math.min(24 * 60, Math.max(1, Math.round((Date.now() - timer.timerStartedAt.getTime()) / 60_000)));
  await db.update(t.hrTimeLogs).set({ minutes: Math.min(24 * 60, timer.minutes + elapsed), timerStartedAt: null }).where(eq(t.hrTimeLogs.id, timer.id));
}

export async function timeLogs(employeeIds: string[], from: string, to: string) {
  if (employeeIds.length === 0) return [];
  return db
    .select({ log: t.hrTimeLogs, job: t.hrJobs.name, project: t.hrProjects.name, employee: t.hrEmployees.name })
    .from(t.hrTimeLogs)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrTimeLogs.employeeId))
    .leftJoin(t.hrJobs, eq(t.hrJobs.id, t.hrTimeLogs.jobId))
    .leftJoin(t.hrProjects, eq(t.hrProjects.id, t.hrJobs.projectId))
    .where(and(inArray(t.hrTimeLogs.employeeId, employeeIds), gte(t.hrTimeLogs.day, from), lte(t.hrTimeLogs.day, to)))
    .orderBy(desc(t.hrTimeLogs.day), desc(t.hrTimeLogs.createdAt));
}

/* ------------------------------------------------------------ timesheets */

export async function submitTimesheet(ctx: HrContext, week: string) {
  const start = weekStart(week);
  const end = addDays(start, 6);
  if (start > todayIn()) throw new UserFacingError("That week hasn't started yet.");
  await db.transaction(async (tx) => {
    const existing = await first(tx.select().from(t.hrTimesheets).where(and(eq(t.hrTimesheets.employeeId, ctx.me.id), eq(t.hrTimesheets.weekStart, start))).for("update"));
    if (existing && (existing.status === "pending" || existing.status === "approved")) throw new UserFacingError("This week is already submitted.");
    const running = await first(tx.select({ id: t.hrTimeLogs.id }).from(t.hrTimeLogs).where(and(eq(t.hrTimeLogs.employeeId, ctx.me.id), isNotNull(t.hrTimeLogs.timerStartedAt), gte(t.hrTimeLogs.day, start), lte(t.hrTimeLogs.day, end))));
    if (running) throw new UserFacingError("Stop the running timer first.");
    const logs = await tx.select({ id: t.hrTimeLogs.id, minutes: t.hrTimeLogs.minutes }).from(t.hrTimeLogs).where(and(eq(t.hrTimeLogs.employeeId, ctx.me.id), gte(t.hrTimeLogs.day, start), lte(t.hrTimeLogs.day, end)));
    const total = logs.reduce((s, l) => s + l.minutes, 0);
    if (total === 0) throw new UserFacingError("Log some time for this week first.");
    const values = { totalMinutes: total, status: "pending", decidedBy: null, decidedAt: null };
    const sheetId = existing
      ? (await tx.update(t.hrTimesheets).set(values).where(eq(t.hrTimesheets.id, existing.id)).returning({ id: t.hrTimesheets.id }))[0]!.id
      : (await tx.insert(t.hrTimesheets).values({ ...values, employeeId: ctx.me.id, weekStart: start }).returning({ id: t.hrTimesheets.id }))[0]!.id;
    await tx.update(t.hrTimeLogs).set({ timesheetId: sheetId }).where(inArray(t.hrTimeLogs.id, logs.map((l) => l.id)));
  });
}

export async function timesheets(employeeIds: string[], status?: string) {
  if (employeeIds.length === 0) return [];
  return db
    .select({ sheet: t.hrTimesheets, employee: t.hrEmployees.name })
    .from(t.hrTimesheets)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrTimesheets.employeeId))
    .where(and(inArray(t.hrTimesheets.employeeId, employeeIds), status ? eq(t.hrTimesheets.status, status) : undefined))
    .orderBy(desc(t.hrTimesheets.weekStart))
    .limit(100);
}

export async function pendingTimesheets(ctx: HrContext) {
  return timesheets(await approvableEmployeeIds(ctx), "pending");
}

export async function decideTimesheet(ctx: HrContext, id: string, approve: boolean) {
  await db.transaction(async (tx) => {
    if (!isUuid(id)) throw new UserFacingError("Timesheet not found.");
    const sheet = await first(tx.select().from(t.hrTimesheets).where(eq(t.hrTimesheets.id, id)).for("update"));
    const employee = sheet && (await orgEmployee(ctx.org.id, sheet.employeeId, tx));
    if (!sheet || !employee || !(await canApproveFor(ctx, employee))) throw new UserFacingError("Timesheet not found.");
    if (sheet.status !== "pending") throw new UserFacingError("This timesheet was already decided.");
    await tx.update(t.hrTimesheets).set({ status: approve ? "approved" : "rejected", decidedBy: ctx.me.id, decidedAt: new Date() }).where(eq(t.hrTimesheets.id, id));
    if (!approve) await tx.update(t.hrTimeLogs).set({ timesheetId: null }).where(eq(t.hrTimeLogs.timesheetId, id));
  });
}

/** Jobs scheduled in a date range, for the job schedule. */
export async function scheduledJobs(orgId: string, from: string, to: string) {
  const all = await jobs(orgId);
  return all.filter(({ job }) => {
    const start = job.startDate ?? job.dueDate;
    const end = job.dueDate ?? job.startDate;
    return start && end && start <= to && end >= from;
  });
}

