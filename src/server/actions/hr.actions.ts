"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { COOKIE, config } from "@/lib/config";
import { fieldErrorsOf, formToObject, type ActionState } from "@/lib/validation";
import * as v from "@/lib/hr-validation";
import { UserFacingError } from "@/lib/errors";
import { attempt } from "./helpers";
import { currentHrUser, hrAction, type HrContext } from "@/server/hr/context";
import * as org from "@/server/hr/org.service";
import * as off from "@/server/hr/time-off.service";
import * as time from "@/server/hr/time.service";
import * as people from "@/server/hr/people.service";
import { HR_SERVICES } from "@/content/hr-services";
import type { SearchHit } from "./support.actions";

type Options = { admin?: boolean; success?: string };

/** Parse → authorise → run → refresh every HR page. */
async function run<S extends z.ZodType>(form: FormData, schema: S, fn: (ctx: HrContext, data: z.output<S>) => Promise<unknown>, options: Options = {}): Promise<ActionState> {
  const parsed = schema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const result = await attempt(async () => fn(await hrAction({ admin: options.admin }), parsed.data), options.success);
  if (result.ok) revalidatePath("/hr", "layout");
  return result;
}

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

/* ------------------------------------------------------------ setup */

export async function createOrgAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(undefined, "/hr/setup");
  const parsed = v.orgSetupSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const { ctx } = await currentHrUser();
  if (ctx?.orgs.some((o) => o.name.toLowerCase() === parsed.data.name.toLowerCase())) return { ok: false, message: "You already belong to an organisation with that name." };
  let orgId = "";
  const result = await attempt(async () => {
    orgId = await org.createOrganisation(user, parsed.data);
  });
  if (!result.ok) return result;
  (await cookies()).set(COOKIE.hrOrg, orgId, { httpOnly: true, sameSite: "lax", secure: config.isProduction, path: "/", maxAge: 365 * 86400 });
  redirect("/hr/home?welcome=1");
}

export async function switchOrgAction(form: FormData): Promise<void> {
  const { ctx } = await currentHrUser();
  const id = String(form.get("orgId") ?? "");
  if (ctx?.orgs.some((o) => o.id === id)) (await cookies()).set(COOKIE.hrOrg, id, { httpOnly: true, sameSite: "lax", secure: config.isProduction, path: "/", maxAge: 365 * 86400 });
  redirect("/hr/home");
}

export const updateOrgAction: Action = async (_p, f) =>
  run(f, v.orgSettingsSchema, (ctx, d) => org.updateOrganisation(ctx, { name: d.name, gstin: d.gstin, weeklyOffs: d.saturdaysOff ? [0, 6] : [0] }), { admin: true, success: "Saved." });
export const addDepartmentAction: Action = async (_p, f) => run(f, v.nameSchema, (ctx, d) => org.addDepartment(ctx, d.name), { admin: true, success: "Department added." });
export const addShiftAction: Action = async (_p, f) => run(f, v.shiftSchema, (ctx, d) => org.addShift(ctx, d), { admin: true, success: "Shift added." });

/* ------------------------------------------------------------ employees */

export async function addEmployeeAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  let id = "";
  const result = await run(form, v.employeeSchema, async (ctx, d) => { id = await org.addEmployee(ctx, d); }, { admin: true });
  if (!result.ok) return result;
  redirect(`/hr/employees/${id}?added=1`);
}

export async function updateEmployeeAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const employeeId = String(form.get("employeeId") ?? "");
  return run(form, v.employeeSchema, (ctx, d) => org.updateEmployee(ctx, employeeId, d), { admin: true, success: "Saved." });
}

export const addDelegationAction: Action = async (_p, f) => run(f, v.delegationSchema, (ctx, d) => org.addDelegation(ctx, d), { success: "Delegation saved." });
export const removeDelegationAction: Action = async (_p, f) => run(f, v.idSchema, (ctx, d) => org.removeDelegation(ctx, d.id));

/* ------------------------------------------------------------ attendance */

export const checkInAction: Action = async (_p, f) => run(f, v.idSchema.partial(), (ctx) => off.checkIn(ctx));
export const checkOutAction: Action = async (_p, f) => run(f, v.idSchema.partial(), (ctx) => off.checkOut(ctx));
export const regularisationAction: Action = async (_p, f) => run(f, v.regularisationSchema, (ctx, d) => off.requestRegularisation(ctx, d), { success: "Sent to your manager." });
export const decideRegularisationAction: Action = async (_p, f) => run(f, v.decisionSchema, (ctx, d) => off.decideRegularisation(ctx, d.id, d.decision === "approve"));

/* ------------------------------------------------------------------ leave */

export const applyLeaveAction: Action = async (_p, f) => run(f, v.leaveSchema, (ctx, d) => off.applyLeave(ctx, d), { success: "Leave applied. Your manager has been asked to approve it." });
export const cancelLeaveAction: Action = async (_p, f) => run(f, v.idSchema, (ctx, d) => off.cancelLeave(ctx, d.id));
export const decideLeaveAction: Action = async (_p, f) => run(f, v.decisionSchema, (ctx, d) => off.decideLeave(ctx, d.id, d.decision === "approve", d.note));
export const addHolidayAction: Action = async (_p, f) => run(f, v.holidaySchema, (ctx, d) => off.addHoliday(ctx, d), { admin: true, success: "Holiday added." });
export const removeHolidayAction: Action = async (_p, f) => run(f, v.idSchema, (ctx, d) => off.removeHoliday(ctx, d.id), { admin: true });
export const addLeaveTypeAction: Action = async (_p, f) => run(f, v.leaveTypeSchema, (ctx, d) => off.addLeaveType(ctx, d), { admin: true, success: "Leave type added." });

/* ------------------------------------------------------------ time */

export const addProjectAction: Action = async (_p, f) => run(f, v.projectSchema, (ctx, d) => time.addProject(ctx, d), { admin: true, success: "Project added." });
export const projectStatusAction: Action = async (_p, f) =>
  run(f, v.statusSchema, (ctx, d) => time.setProjectStatus(ctx, d.id, d.status === "completed" ? "completed" : "active"), { admin: true });
export const addJobAction: Action = async (_p, f) => run(f, v.jobSchema, (ctx, d) => time.addJob(ctx, d), { admin: true, success: "Job added." });
export const jobStatusAction: Action = async (_p, f) =>
  run(f, v.statusSchema, (ctx, d) => {
    if (d.status !== "open" && d.status !== "in_progress" && d.status !== "done") throw new UserFacingError("Unknown status.");
    return time.setJobStatus(ctx, d.id, d.status);
  });
export const logTimeAction: Action = async (_p, f) =>
  run(f, v.timeLogSchema, (ctx, d) => time.logTime(ctx, { jobId: d.jobId, day: d.day, minutes: d.duration, description: d.description, billable: d.billable }), { success: "Time logged." });
export const deleteLogAction: Action = async (_p, f) => run(f, v.idSchema, (ctx, d) => time.deleteLog(ctx, d.id));
export const startTimerAction: Action = async (_p, f) => run(f, v.timerSchema, (ctx, d) => time.startTimer(ctx, d));
export const stopTimerAction: Action = async (_p, f) => run(f, v.idSchema.partial(), (ctx) => time.stopTimer(ctx));
export const submitTimesheetAction: Action = async (_p, f) => run(f, v.weekSchema, (ctx, d) => time.submitTimesheet(ctx, d.week), { success: "Timesheet submitted for approval." });
export const decideTimesheetAction: Action = async (_p, f) => run(f, v.decisionSchema, (ctx, d) => time.decideTimesheet(ctx, d.id, d.decision === "approve"));

/* ------------------------------------------------------------ onboarding / offboarding */

export const addCandidateAction: Action = async (_p, f) => run(f, v.candidateSchema, (ctx, d) => people.addCandidate(ctx, d), { admin: true, success: "Candidate added." });
export const candidateItemAction: Action = async (_p, f) => run(f, v.checklistSchema, (ctx, d) => people.toggleCandidateItem(ctx, d.id, d.index), { admin: true });
export const candidateStatusAction: Action = async (_p, f) =>
  run(f, v.statusSchema, (ctx, d) => {
    if (d.status === "joined") return people.convertCandidate(ctx, d.id);
    if (d.status !== "offer_sent" && d.status !== "offer_accepted" && d.status !== "withdrawn") throw new UserFacingError("Unknown status.");
    return people.setCandidateStatus(ctx, d.id, d.status);
  }, { admin: true });
export const startExitAction: Action = async (_p, f) => run(f, v.exitSchema, (ctx, d) => people.startExit(ctx, d), { admin: true, success: "Exit started." });
export const exitItemAction: Action = async (_p, f) => run(f, v.checklistSchema, (ctx, d) => people.toggleExitItem(ctx, d.id, d.index), { admin: true });
export const finishExitAction: Action = async (_p, f) => run(f, v.statusSchema, (ctx, d) => people.finishExit(ctx, d.id, d.status === "completed"), { admin: true });

/* ------------------------------------------------------------ performance */

export const addObjectiveAction: Action = async (_p, f) => run(f, v.objectiveSchema, (ctx, d) => people.addObjective(ctx, d), { success: "Objective added." });
export const addKeyResultAction: Action = async (_p, f) => run(f, v.keyResultSchema, (ctx, d) => people.addKeyResult(ctx, d), { success: "Key result added." });
export const keyResultProgressAction: Action = async (_p, f) => run(f, v.keyResultProgressSchema, (ctx, d) => people.updateKeyResult(ctx, d.id, d.current), { success: "Updated." });
export const addReviewAction: Action = async (_p, f) => run(f, v.reviewSchema, (ctx, d) => people.addReview(ctx, d), { success: "Review saved." });

/* ------------------------------------------------------------ everyday */

export const addTaskAction: Action = async (_p, f) => run(f, v.taskSchema, (ctx, d) => people.addTask(ctx, d), { success: "Task added." });
export const taskStatusAction: Action = async (_p, f) => run(f, v.taskStatusSchema, (ctx, d) => people.setTaskStatus(ctx, d.id, d.done));

export async function uploadFileAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a PDF or image to upload." };
  return run(form, v.fileSchema, (ctx, d) => people.uploadFile(ctx, { ...d, file }), { success: "File uploaded." });
}
export const deleteFileAction: Action = async (_p, f) => run(f, v.idSchema, (ctx, d) => people.deleteFile(ctx, d.id));

export const addPostAction: Action = async (_p, f) => run(f, v.postSchema, (ctx, d) => people.addPost(ctx, d), { success: "Posted." });
export const deletePostAction: Action = async (_p, f) => run(f, v.idSchema, (ctx, d) => people.deletePost(ctx, d.id));

export const saveTemplateAction: Action = async (_p, f) => run(f, v.letterTemplateSchema, (ctx, d) => people.saveLetterTemplate(ctx, d), { admin: true, success: "Template saved." });
export async function issueLetterAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  let id = "";
  const result = await run(form, v.issueLetterSchema, async (ctx, d) => { id = await people.issueLetter(ctx, d); }, { admin: true });
  if (!result.ok) return result;
  redirect(`/hr/letters/${id}`);
}

export const travelRequestAction: Action = async (_p, f) =>
  run(f, v.travelSchema, (ctx, d) =>
    people.createRequest(ctx, { kind: "travel", title: d.title, amount: d.amount || null, details: { From: d.from, To: d.to, Departure: d.departDate, Return: d.returnDate } }),
  { success: "Travel request sent for approval." });
export const benefitClaimAction: Action = async (_p, f) =>
  run(f, v.benefitSchema, (ctx, d) => people.createRequest(ctx, { kind: "benefit", title: d.title, amount: d.amount, details: { Category: d.category, "Bill date": d.billDate } }), { success: "Claim sent for approval." });
export const decideRequestAction: Action = async (_p, f) => run(f, v.decisionSchema, (ctx, d) => people.decideRequest(ctx, d.id, d.decision === "approve", d.note));
export const cancelRequestAction: Action = async (_p, f) => run(f, v.idSchema, (ctx, d) => people.cancelRequest(ctx, d.id));

export const addCompensationAction: Action = async (_p, f) => run(f, v.compensationSchema, (ctx, d) => people.addCompensation(ctx, d), { admin: true, success: "Salary revision saved." });

/* ------------------------------------------------------------ search */

/** Ctrl+K inside Corpus365 HR: colleagues and services. */
export async function hrSearchAction(query: string): Promise<SearchHit[]> {
  const { ctx } = await currentHrUser();
  const q = query.trim().slice(0, 60);
  if (!ctx || q.length < 2) return [];
  const lower = q.toLowerCase();
  const services = HR_SERVICES.filter((s) => (!s.adminOnly || ctx.isAdmin) && `${s.title} ${s.description}`.toLowerCase().includes(lower))
    .slice(0, 5)
    .map((s) => ({ group: "Services", title: s.title, subtitle: s.description, href: s.href }));
  const employees = (await org.listEmployees(ctx.org.id, { q })).slice(0, 6).map(({ employee, department }) => ({
    group: "Employees",
    title: employee.name,
    subtitle: [employee.code, employee.designation, department].filter(Boolean).join(" · "),
    href: `/hr/employees/${employee.id}`,
  }));
  return [...services, ...employees];
}
