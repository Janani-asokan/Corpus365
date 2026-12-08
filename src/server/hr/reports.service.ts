import "server-only";
import { and, asc, eq, gte, inArray, lte, sql } from "drizzle-orm";

import { db } from "@/server/db/client";
import * as t from "@/server/db/schema";
import { daysBetween, formatDay, formatMinutes, minutesOf, timeIn, weekday } from "@/domain/hr";
import type { HrContext } from "./context";
import { approvableEmployeeIds, employeeOptions, listEmployees } from "./org.service";
import { holidays, leaveBalances } from "./time-off.service";
import { jobs, projects } from "./time.service";
import { objectives } from "./people.service";

export type ReportTable = { columns: string[]; rows: (string | number)[][]; numeric?: number[] };
export type ReportDef = { slug: string; group: string; title: string; description: string; ranged?: boolean; run: (ctx: HrContext, scope: string[], from: string, to: string) => Promise<ReportTable> };

/** Whose data a report covers: HR sees everyone, managers their team and themselves, others themselves. */
export async function reportScope(ctx: HrContext): Promise<string[]> {
  if (ctx.isAdmin) return (await employeeOptions(ctx.org.id)).map((e) => e.id);
  return [ctx.me.id, ...(await approvableEmployeeIds(ctx))];
}

async function people(ctx: HrContext, scope: string[]) {
  return (await listEmployees(ctx.org.id)).filter((r) => scope.includes(r.employee.id));
}

async function attendanceRows(scope: string[], from: string, to: string) {
  if (scope.length === 0) return [];
  return db.select().from(t.hrAttendance).where(and(inArray(t.hrAttendance.employeeId, scope), gte(t.hrAttendance.day, from), lte(t.hrAttendance.day, to)));
}

export const REPORTS: ReportDef[] = [
  {
    slug: "career-history", group: "Employee Information", title: "Career history", description: "Designation, department and manager changes.", ranged: true,
    async run(ctx, scope, from, to) {
      const rows = scope.length === 0 ? [] : await db
        .select({ h: t.hrCareerHistory, name: t.hrEmployees.name })
        .from(t.hrCareerHistory)
        .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrCareerHistory.employeeId))
        .where(and(inArray(t.hrCareerHistory.employeeId, scope), sql`${t.hrCareerHistory.createdAt}::date between ${from} and ${to}`))
        .orderBy(sql`${t.hrCareerHistory.createdAt} desc`);
      return { columns: ["Date", "Employee", "Change", "From", "To"], rows: rows.map(({ h, name }) => [formatDay(h.createdAt.toISOString().slice(0, 10)), name, h.field, h.fromValue ?? "—", h.toValue ?? "—"]) };
    },
  },
  {
    slug: "headcount", group: "Employee Information", title: "Headcount by department", description: "Active employees per department.",
    async run(ctx, scope) {
      const list = await people(ctx, scope);
      const map = new Map<string, number>();
      list.forEach((r) => map.set(r.department ?? "No department", (map.get(r.department ?? "No department") ?? 0) + 1));
      return { columns: ["Department", "Employees"], rows: [...map].sort((a, b) => b[1] - a[1]), numeric: [1] };
    },
  },
  {
    slug: "leave-balance", group: "Leave Tracker", title: "Leave balance", description: "Days left per leave type this year.",
    async run(ctx, scope) {
      const list = await people(ctx, scope);
      const b = await leaveBalances(ctx.org.id, scope);
      return {
        columns: ["Employee", ...b.types.map((x) => x.name)],
        rows: list.map(({ employee: e }) => [e.name, ...b.types.map((x) => { const r = b.rows.find((y) => y.employeeId === e.id && y.typeId === x.id); return x.annualDays - (r?.booked ?? 0) - (r?.pending ?? 0); })]),
        numeric: b.types.map((_, i) => i + 1),
      };
    },
  },
  {
    slug: "late-early", group: "Attendance", title: "Early and late check-ins", description: "Arrivals after the shift's grace period, and early check-outs.", ranged: true,
    async run(ctx, scope, from, to) {
      const list = await people(ctx, scope);
      const shiftRows = await db.select().from(t.hrShifts).where(eq(t.hrShifts.orgId, ctx.org.id));
      const att = await attendanceRows(scope, from, to);
      return {
        columns: ["Employee", "Shift", "Days present", "Late arrivals", "Early check-outs"],
        numeric: [2, 3, 4],
        rows: list.map(({ employee: e }) => {
          const shift = shiftRows.find((s) => s.id === e.shiftId);
          const mine = att.filter((a) => a.employeeId === e.id);
          const late = shift ? mine.filter((a) => minutesOf(timeIn(a.checkIn)) - minutesOf(shift.startTime) > shift.graceMinutes).length : 0;
          const early = shift ? mine.filter((a) => a.checkOut && minutesOf(timeIn(a.checkOut)) < minutesOf(shift.endTime) && minutesOf(shift.endTime) > minutesOf(shift.startTime)).length : 0;
          return [e.name, shift ? `${shift.startTime}–${shift.endTime}` : "—", mine.length, late, early];
        }),
      };
    },
  },
  {
    slug: "present-absent", group: "Attendance", title: "Present and absent", description: "Working days present, on leave and absent.", ranged: true,
    async run(ctx, scope, from, to) {
      const list = await people(ctx, scope);
      const [att, hol, leave] = await Promise.all([
        attendanceRows(scope, from, to),
        holidays(ctx.org.id, from, to),
        scope.length ? db.select().from(t.hrLeaveRequests).where(and(inArray(t.hrLeaveRequests.employeeId, scope), eq(t.hrLeaveRequests.status, "approved"), lte(t.hrLeaveRequests.fromDate, to), gte(t.hrLeaveRequests.toDate, from))) : Promise.resolve([]),
      ]);
      const holidaySet = new Set(hol.map((h) => h.day));
      const today = new Date().toISOString().slice(0, 10);
      const working = daysBetween(from, to < today ? to : today).filter((d) => !ctx.org.weeklyOffs.includes(weekday(d)) && !holidaySet.has(d));
      return {
        columns: ["Employee", "Working days", "Present", "On leave", "Absent"],
        numeric: [1, 2, 3, 4],
        rows: list.map(({ employee: e }) => {
          const days = working.filter((d) => d >= e.dateOfJoining);
          const present = new Set(att.filter((a) => a.employeeId === e.id).map((a) => a.day));
          const onLeave = days.filter((d) => !present.has(d) && leave.some((l) => l.employeeId === e.id && l.fromDate <= d && l.toDate >= d)).length;
          const p = days.filter((d) => present.has(d)).length;
          return [e.name, days.length, p, onLeave, days.length - p - onLeave];
        }),
      };
    },
  },
  {
    slug: "presence-hours", group: "Attendance", title: "Presence hours", description: "Hours between check-in and check-out.", ranged: true,
    async run(ctx, scope, from, to) {
      const list = await people(ctx, scope);
      const att = await attendanceRows(scope, from, to);
      return {
        columns: ["Employee", "Days", "Total hours", "Average per day"],
        numeric: [1],
        rows: list.map(({ employee: e }) => {
          const done = att.filter((a) => a.employeeId === e.id && a.checkOut);
          const total = done.reduce((s, a) => s + (a.checkOut!.getTime() - a.checkIn.getTime()) / 60000, 0);
          return [e.name, done.length, formatMinutes(total), done.length ? formatMinutes(total / done.length) : "—"];
        }),
      };
    },
  },
  {
    slug: "time-logs", group: "Time Tracker", title: "Time logs", description: "Logged time per person and project.", ranged: true,
    async run(ctx, scope, from, to) {
      if (scope.length === 0) return { columns: [], rows: [] };
      const rows = await db
        .select({ name: t.hrEmployees.name, project: t.hrProjects.name, minutes: sql<number>`sum(${t.hrTimeLogs.minutes})::int`, billable: sql<number>`sum(${t.hrTimeLogs.minutes}) filter (where ${t.hrTimeLogs.billable})::int` })
        .from(t.hrTimeLogs)
        .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrTimeLogs.employeeId))
        .leftJoin(t.hrJobs, eq(t.hrJobs.id, t.hrTimeLogs.jobId))
        .leftJoin(t.hrProjects, eq(t.hrProjects.id, t.hrJobs.projectId))
        .where(and(inArray(t.hrTimeLogs.employeeId, scope), gte(t.hrTimeLogs.day, from), lte(t.hrTimeLogs.day, to)))
        .groupBy(t.hrEmployees.name, t.hrProjects.name)
        .orderBy(asc(t.hrEmployees.name));
      return { columns: ["Employee", "Project", "Logged", "Billable"], rows: rows.map((r) => [r.name, r.project ?? "General work", formatMinutes(r.minutes), formatMinutes(r.billable ?? 0)]) };
    },
  },
  {
    slug: "jobs-status", group: "Time Tracker", title: "Jobs status", description: "Every job with its status and logged time.",
    async run(ctx) {
      const list = await jobs(ctx.org.id);
      return { columns: ["Job", "Project", "Assignee", "Due", "Status", "Logged"], rows: list.map(({ job, project, assignee, minutes }) => [job.name, project, assignee ?? "—", formatDay(job.dueDate), job.status.replace("_", " "), formatMinutes(minutes)]) };
    },
  },
  {
    slug: "projects-status", group: "Time Tracker", title: "Projects status", description: "Open jobs and logged time per project.",
    async run(ctx) {
      const list = await projects(ctx.org.id);
      return { columns: ["Project", "Client", "Status", "Open jobs", "All jobs", "Logged"], numeric: [3, 4], rows: list.map((p) => [p.project.name, p.project.client ?? "—", p.project.status, p.openJobs, p.jobs, formatMinutes(p.minutes)]) };
    },
  },
  {
    slug: "scheduled-vs-worked", group: "Time Tracker", title: "Scheduled vs worked hours", description: "Planned hours against time logged per job.",
    async run(ctx) {
      const list = (await jobs(ctx.org.id)).filter((j) => j.job.plannedHours);
      return {
        columns: ["Job", "Project", "Planned", "Worked", "Difference"],
        rows: list.map(({ job, project, minutes }) => {
          const diff = minutes - job.plannedHours! * 60;
          return [job.name, project, `${job.plannedHours}h 00m`, formatMinutes(minutes), `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${formatMinutes(Math.abs(diff))}`];
        }),
      };
    },
  },
  {
    slug: "objectives", group: "OKR", title: "Objectives", description: "Progress of every objective.",
    async run(ctx, scope) {
      const list = await objectives(ctx.org.id, ctx.isAdmin ? undefined : scope);
      return { columns: ["Objective", "Owner", "Quarter", "Key results", "Progress"], numeric: [3], rows: list.map((o) => [o.objective.title, o.owner, o.objective.period, o.keyResults.length, `${o.progress}%`]) };
    },
  },
  {
    slug: "key-results", group: "OKR", title: "Key results", description: "Every key result with current value and target.",
    async run(ctx, scope) {
      const list = await objectives(ctx.org.id, ctx.isAdmin ? undefined : scope);
      return { columns: ["Key result", "Objective", "Owner", "Current", "Target", "Progress"], rows: list.flatMap((o) => o.keyResults.map((k) => [k.title, o.objective.title, o.owner, `${k.current} ${k.unit}`, `${k.target} ${k.unit}`, `${Math.min(100, Math.round((k.current / k.target) * 100))}%`])) };
    },
  },
];

