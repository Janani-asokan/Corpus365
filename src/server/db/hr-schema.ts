/**
 * Corpus365 HR: the people-management product (hr.corpus365.com).
 *
 * Every row belongs to one organisation (`hr_orgs`), directly or through an
 * employee. Statuses are text columns guarded by CHECK constraints, so the
 * allowed values live in the database as well as in `src/domain/hr.ts`.
 */
import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, integer, jsonb, pgTable, text, timestamp, unique, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import { mediaAssets, users } from "./schema";

const id = () => uuid("id").primaryKey().defaultRandom();
const tstz = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => tstz("created_at").notNull().defaultNow();
const updatedAt = () => tstz("updated_at").notNull().defaultNow();
const day = (name: string) => date(name, { mode: "string" });
const orgRef = () => uuid("org_id").notNull().references(() => hrOrgs.id, { onDelete: "cascade" });
const employeeRef = (name = "employee_id") => uuid(name).notNull().references((): AnyPgColumn => hrEmployees.id, { onDelete: "cascade" });
const oneOf = (column: string, values: readonly string[]) => sql.raw(`"${column}" in (${values.map((v) => `'${v}'`).join(", ")})`);
const hhmm = (column: string) => sql.raw(`"${column}" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`);

export type ChecklistItem = { item: string; done: boolean };

/* ---------------------------------------------------------- organisation */

export const hrOrgs = pgTable("hr_orgs", {
  id: id(),
  name: text("name").notNull(),
  ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  gstin: text("gstin"),
  /** 0 = Sunday … 6 = Saturday. */
  weeklyOffs: integer("weekly_offs").array().notNull().default(sql`'{0}'::integer[]`),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("hr_orgs_owner_idx").on(t.ownerId)]);

export const hrDepartments = pgTable("hr_departments", {
  id: id(),
  orgId: orgRef(),
  name: text("name").notNull(),
  createdAt: createdAt(),
}, (t) => [unique("hr_departments_org_name_key").on(t.orgId, t.name)]);

export const hrShifts = pgTable("hr_shifts", {
  id: id(),
  orgId: orgRef(),
  name: text("name").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  graceMinutes: integer("grace_minutes").notNull().default(10),
  createdAt: createdAt(),
}, (t) => [
  unique("hr_shifts_org_name_key").on(t.orgId, t.name),
  check("hr_shifts_start", hhmm("start_time")),
  check("hr_shifts_end", hhmm("end_time")),
  check("hr_shifts_grace", sql`${t.graceMinutes} between 0 and 120`),
]);

export const HR_ACCESS = ["admin", "manager", "employee"] as const;
export const EMPLOYEE_STATUSES = ["active", "exited"] as const;

export const hrEmployees = pgTable("hr_employees", {
  id: id(),
  orgId: orgRef(),
  /** Linked Corpus365 account; set when someone with this email signs in. */
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  code: text("code").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  departmentId: uuid("department_id").references(() => hrDepartments.id, { onDelete: "set null" }),
  designation: text("designation").notNull(),
  managerId: uuid("manager_id").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  shiftId: uuid("shift_id").references(() => hrShifts.id, { onDelete: "set null" }),
  access: text("access").notNull().default("employee"),
  status: text("status").notNull().default("active"),
  dateOfJoining: day("date_of_joining").notNull(),
  dateOfBirth: day("date_of_birth"),
  workLocation: text("work_location"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  unique("hr_employees_org_email_key").on(t.orgId, t.email),
  unique("hr_employees_org_code_key").on(t.orgId, t.code),
  uniqueIndex("hr_employees_org_user_key").on(t.orgId, t.userId),
  index("hr_employees_user_idx").on(t.userId),
  index("hr_employees_manager_idx").on(t.managerId),
  index("hr_employees_department_idx").on(t.departmentId),
  index("hr_employees_shift_idx").on(t.shiftId),
  check("hr_employees_access", oneOf("access", HR_ACCESS)),
  check("hr_employees_status", oneOf("status", EMPLOYEE_STATUSES)),
  check("hr_employees_not_own_manager", sql`${t.managerId} is distinct from ${t.id}`),
]);

/** Designation, department and manager changes, written automatically. */
export const hrCareerHistory = pgTable("hr_career_history", {
  id: id(),
  employeeId: employeeRef(),
  field: text("field").notNull(),
  fromValue: text("from_value"),
  toValue: text("to_value"),
  changedBy: uuid("changed_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("hr_career_history_employee_idx").on(t.employeeId), index("hr_career_history_changed_by_idx").on(t.changedBy)]);

/* ------------------------------------------------------------ attendance */

export const hrAttendance = pgTable("hr_attendance", {
  id: id(),
  employeeId: employeeRef(),
  day: day("day").notNull(),
  checkIn: tstz("check_in").notNull(),
  checkOut: tstz("check_out"),
  source: text("source").notNull().default("web"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  unique("hr_attendance_employee_day_key").on(t.employeeId, t.day),
  check("hr_attendance_order", sql`${t.checkOut} is null or ${t.checkOut} >= ${t.checkIn}`),
  check("hr_attendance_source", oneOf("source", ["web", "regularised"])),
]);

export const REQUEST_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;

export const hrRegularisations = pgTable("hr_regularisations", {
  id: id(),
  employeeId: employeeRef(),
  day: day("day").notNull(),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending"),
  decidedBy: uuid("decided_by").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  decidedAt: tstz("decided_at"),
  createdAt: createdAt(),
}, (t) => [
  index("hr_regularisations_employee_idx").on(t.employeeId),
  index("hr_regularisations_decided_by_idx").on(t.decidedBy),
  check("hr_regularisations_status", oneOf("status", REQUEST_STATUSES)),
  check("hr_regularisations_in", hhmm("check_in")),
  check("hr_regularisations_out", hhmm("check_out")),
]);

/* ----------------------------------------------------------------- leave */

export const hrLeaveTypes = pgTable("hr_leave_types", {
  id: id(),
  orgId: orgRef(),
  name: text("name").notNull(),
  annualDays: integer("annual_days").notNull(),
  paid: boolean("paid").notNull().default(true),
  createdAt: createdAt(),
}, (t) => [unique("hr_leave_types_org_name_key").on(t.orgId, t.name), check("hr_leave_types_days", sql`${t.annualDays} between 0 and 365`)]);

export const hrLeaveRequests = pgTable("hr_leave_requests", {
  id: id(),
  employeeId: employeeRef(),
  leaveTypeId: uuid("leave_type_id").notNull().references(() => hrLeaveTypes.id, { onDelete: "restrict" }),
  fromDate: day("from_date").notNull(),
  toDate: day("to_date").notNull(),
  days: integer("days").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending"),
  decidedBy: uuid("decided_by").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  decidedAt: tstz("decided_at"),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [
  index("hr_leave_requests_employee_idx").on(t.employeeId),
  index("hr_leave_requests_type_idx").on(t.leaveTypeId),
  index("hr_leave_requests_decided_by_idx").on(t.decidedBy),
  check("hr_leave_requests_status", oneOf("status", REQUEST_STATUSES)),
  check("hr_leave_requests_range", sql`${t.toDate} >= ${t.fromDate}`),
  check("hr_leave_requests_days", sql`${t.days} > 0`),
]);

export const hrHolidays = pgTable("hr_holidays", {
  id: id(),
  orgId: orgRef(),
  day: day("day").notNull(),
  name: text("name").notNull(),
  createdAt: createdAt(),
}, (t) => [unique("hr_holidays_org_day_key").on(t.orgId, t.day)]);

/** "Approve on my behalf" while someone is away. */
export const hrDelegations = pgTable("hr_delegations", {
  id: id(),
  fromEmployeeId: employeeRef("from_employee_id"),
  toEmployeeId: employeeRef("to_employee_id"),
  fromDate: day("from_date").notNull(),
  toDate: day("to_date").notNull(),
  createdAt: createdAt(),
}, (t) => [
  index("hr_delegations_from_idx").on(t.fromEmployeeId),
  index("hr_delegations_to_idx").on(t.toEmployeeId),
  check("hr_delegations_range", sql`${t.toDate} >= ${t.fromDate}`),
  check("hr_delegations_not_self", sql`${t.fromEmployeeId} <> ${t.toEmployeeId}`),
]);

/* ---------------------------------------------------------- time tracker */

export const hrProjects = pgTable("hr_projects", {
  id: id(),
  orgId: orgRef(),
  name: text("name").notNull(),
  client: text("client"),
  ownerId: uuid("owner_id").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  status: text("status").notNull().default("active"),
  createdAt: createdAt(),
}, (t) => [
  unique("hr_projects_org_name_key").on(t.orgId, t.name),
  index("hr_projects_owner_idx").on(t.ownerId),
  check("hr_projects_status", oneOf("status", ["active", "completed"])),
]);

export const hrJobs = pgTable("hr_jobs", {
  id: id(),
  projectId: uuid("project_id").notNull().references(() => hrProjects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  assigneeId: uuid("assignee_id").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  startDate: day("start_date"),
  dueDate: day("due_date"),
  plannedHours: integer("planned_hours"),
  status: text("status").notNull().default("open"),
  createdAt: createdAt(),
}, (t) => [
  index("hr_jobs_project_idx").on(t.projectId),
  index("hr_jobs_assignee_idx").on(t.assigneeId),
  check("hr_jobs_status", oneOf("status", ["open", "in_progress", "done"])),
  check("hr_jobs_hours", sql`${t.plannedHours} is null or ${t.plannedHours} between 0 and 10000`),
]);

export const hrTimesheets = pgTable("hr_timesheets", {
  id: id(),
  employeeId: employeeRef(),
  weekStart: day("week_start").notNull(),
  totalMinutes: integer("total_minutes").notNull(),
  status: text("status").notNull().default("pending"),
  decidedBy: uuid("decided_by").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  decidedAt: tstz("decided_at"),
  createdAt: createdAt(),
}, (t) => [
  unique("hr_timesheets_employee_week_key").on(t.employeeId, t.weekStart),
  index("hr_timesheets_decided_by_idx").on(t.decidedBy),
  check("hr_timesheets_status", oneOf("status", REQUEST_STATUSES)),
]);

export const hrTimeLogs = pgTable("hr_time_logs", {
  id: id(),
  employeeId: employeeRef(),
  jobId: uuid("job_id").references(() => hrJobs.id, { onDelete: "set null" }),
  day: day("day").notNull(),
  minutes: integer("minutes").notNull().default(0),
  description: text("description"),
  billable: boolean("billable").notNull().default(true),
  /** Set while the timer runs; minutes are added when it stops. */
  timerStartedAt: tstz("timer_started_at"),
  timesheetId: uuid("timesheet_id").references(() => hrTimesheets.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [
  index("hr_time_logs_employee_day_idx").on(t.employeeId, t.day),
  index("hr_time_logs_job_idx").on(t.jobId),
  index("hr_time_logs_timesheet_idx").on(t.timesheetId),
  uniqueIndex("hr_time_logs_one_timer_key").on(t.employeeId).where(sql`${t.timerStartedAt} is not null`),
  check("hr_time_logs_minutes", sql`${t.minutes} between 0 and 1440`),
]);

/* ------------------------------------------------- onboarding / offboarding */

export const hrCandidates = pgTable("hr_candidates", {
  id: id(),
  orgId: orgRef(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  designation: text("designation").notNull(),
  departmentId: uuid("department_id").references(() => hrDepartments.id, { onDelete: "set null" }),
  joiningDate: day("joining_date").notNull(),
  status: text("status").notNull().default("offer_sent"),
  checklist: jsonb("checklist").$type<ChecklistItem[]>().notNull().default([]),
  employeeId: uuid("employee_id").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("hr_candidates_org_idx").on(t.orgId),
  index("hr_candidates_department_idx").on(t.departmentId),
  index("hr_candidates_employee_idx").on(t.employeeId),
  check("hr_candidates_status", oneOf("status", ["offer_sent", "offer_accepted", "joined", "withdrawn"])),
]);

export const hrExits = pgTable("hr_exits", {
  id: id(),
  employeeId: employeeRef(),
  lastDay: day("last_day").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("in_progress"),
  checklist: jsonb("checklist").$type<ChecklistItem[]>().notNull().default([]),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("hr_exits_employee_key").on(t.employeeId),
  check("hr_exits_status", oneOf("status", ["in_progress", "completed", "cancelled"])),
]);

/* ------------------------------------------------------------ performance */

export const hrObjectives = pgTable("hr_objectives", {
  id: id(),
  orgId: orgRef(),
  ownerId: employeeRef("owner_id"),
  title: text("title").notNull(),
  period: text("period").notNull(),
  createdAt: createdAt(),
}, (t) => [index("hr_objectives_org_idx").on(t.orgId), index("hr_objectives_owner_idx").on(t.ownerId)]);

export const hrKeyResults = pgTable("hr_key_results", {
  id: id(),
  objectiveId: uuid("objective_id").notNull().references(() => hrObjectives.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  target: integer("target").notNull(),
  current: integer("current").notNull().default(0),
  unit: text("unit").notNull().default("%"),
  createdAt: createdAt(),
}, (t) => [index("hr_key_results_objective_idx").on(t.objectiveId), check("hr_key_results_values", sql`${t.target} > 0 and ${t.current} >= 0`)]);

export const hrReviews = pgTable("hr_reviews", {
  id: id(),
  employeeId: employeeRef(),
  reviewerId: employeeRef("reviewer_id"),
  period: text("period").notNull(),
  rating: integer("rating").notNull(),
  strengths: text("strengths").notNull(),
  improvements: text("improvements").notNull(),
  createdAt: createdAt(),
}, (t) => [
  index("hr_reviews_employee_idx").on(t.employeeId),
  index("hr_reviews_reviewer_idx").on(t.reviewerId),
  check("hr_reviews_rating", sql`${t.rating} between 1 and 5`),
]);

/* -------------------------------------------------- everyday services */

export const hrTasks = pgTable("hr_tasks", {
  id: id(),
  orgId: orgRef(),
  title: text("title").notNull(),
  details: text("details"),
  assigneeId: employeeRef("assignee_id"),
  createdById: uuid("created_by_id").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  dueDate: day("due_date"),
  status: text("status").notNull().default("open"),
  createdAt: createdAt(),
}, (t) => [
  index("hr_tasks_assignee_idx").on(t.assigneeId),
  index("hr_tasks_created_by_idx").on(t.createdById),
  index("hr_tasks_org_idx").on(t.orgId),
  check("hr_tasks_status", oneOf("status", ["open", "done"])),
]);

export const hrFiles = pgTable("hr_files", {
  id: id(),
  orgId: orgRef(),
  /** Null: shared with the whole organisation. Otherwise private to that employee and HR. */
  employeeId: uuid("employee_id").references((): AnyPgColumn => hrEmployees.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  assetId: uuid("asset_id").notNull().references(() => mediaAssets.id, { onDelete: "cascade" }),
  uploadedBy: uuid("uploaded_by").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [
  index("hr_files_org_idx").on(t.orgId),
  index("hr_files_employee_idx").on(t.employeeId),
  index("hr_files_asset_idx").on(t.assetId),
  index("hr_files_uploaded_by_idx").on(t.uploadedBy),
]);

export const hrPosts = pgTable("hr_posts", {
  id: id(),
  orgId: orgRef(),
  authorId: employeeRef("author_id"),
  kind: text("kind").notNull(),
  /** For praise: who is being thanked. */
  aboutId: uuid("about_id").references((): AnyPgColumn => hrEmployees.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: createdAt(),
}, (t) => [
  index("hr_posts_org_idx").on(t.orgId, t.createdAt),
  index("hr_posts_author_idx").on(t.authorId),
  index("hr_posts_about_idx").on(t.aboutId),
  check("hr_posts_kind", oneOf("kind", ["announcement", "praise"])),
]);

export const hrLetterTemplates = pgTable("hr_letter_templates", {
  id: id(),
  orgId: orgRef(),
  name: text("name").notNull(),
  body: text("body").notNull(),
  createdAt: createdAt(),
}, (t) => [unique("hr_letter_templates_org_name_key").on(t.orgId, t.name)]);

export const hrLetters = pgTable("hr_letters", {
  id: id(),
  employeeId: employeeRef(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  issuedBy: uuid("issued_by").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("hr_letters_employee_idx").on(t.employeeId), index("hr_letters_issued_by_idx").on(t.issuedBy)]);

/** Travel requests and benefit claims share one approval flow. */
export const HR_REQUEST_KINDS = ["travel", "benefit"] as const;

export const hrRequests = pgTable("hr_requests", {
  id: id(),
  employeeId: employeeRef(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  details: jsonb("details").$type<Record<string, string>>().notNull().default({}),
  /** Paise. */
  amount: bigint("amount", { mode: "number" }),
  status: text("status").notNull().default("pending"),
  decidedBy: uuid("decided_by").references((): AnyPgColumn => hrEmployees.id, { onDelete: "set null" }),
  decidedAt: tstz("decided_at"),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [
  index("hr_requests_employee_idx").on(t.employeeId),
  index("hr_requests_decided_by_idx").on(t.decidedBy),
  check("hr_requests_kind", oneOf("kind", HR_REQUEST_KINDS)),
  check("hr_requests_status", oneOf("status", REQUEST_STATUSES)),
  check("hr_requests_amount", sql`${t.amount} is null or ${t.amount} >= 0`),
]);

export const hrCompensation = pgTable("hr_compensation", {
  id: id(),
  employeeId: employeeRef(),
  effectiveFrom: day("effective_from").notNull(),
  /** Annual amounts in paise. */
  basic: bigint("basic", { mode: "number" }).notNull(),
  hra: bigint("hra", { mode: "number" }).notNull().default(0),
  allowances: bigint("allowances", { mode: "number" }).notNull().default(0),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [
  unique("hr_compensation_employee_from_key").on(t.employeeId, t.effectiveFrom),
  check("hr_compensation_amounts", sql`${t.basic} >= 0 and ${t.hra} >= 0 and ${t.allowances} >= 0`),
]);

export type HrOrg = typeof hrOrgs.$inferSelect;
export type HrEmployee = typeof hrEmployees.$inferSelect;
