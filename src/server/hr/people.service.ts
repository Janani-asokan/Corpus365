import "server-only";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/server/db/client";
import { first, isUniqueViolation, single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { UserFacingError } from "@/lib/errors";
import { formatDay, renderTemplate, todayIn } from "@/domain/hr";
import { isUuid } from "@/server/services/catalog.service";
import { storeUpload } from "@/server/services/media.service";
import type { HrContext } from "./context";
import { addEmployee, approvableEmployeeIds, canApproveFor, orgEmployee } from "./org.service";

const ONBOARDING_CHECKLIST = ["Offer letter signed", "ID and address proof collected", "Bank details collected", "Laptop and email ready", "Welcome session booked"];
const EXIT_CHECKLIST = ["Resignation accepted", "Knowledge handover done", "Company assets returned", "Access removed", "Final settlement processed", "Experience letter issued"];

const checklist = (items: string[]) => items.map((item) => ({ item, done: false }));

/* ------------------------------------------------------------ onboarding */

export async function candidates(orgId: string) {
  return db
    .select({ candidate: t.hrCandidates, department: t.hrDepartments.name })
    .from(t.hrCandidates)
    .leftJoin(t.hrDepartments, eq(t.hrDepartments.id, t.hrCandidates.departmentId))
    .where(eq(t.hrCandidates.orgId, orgId))
    .orderBy(asc(t.hrCandidates.joiningDate));
}

export async function addCandidate(ctx: HrContext, input: { name: string; email: string; phone: string | null; designation: string; departmentId: string | null; joiningDate: string }) {
  if (input.departmentId && !(await first(db.select({ id: t.hrDepartments.id }).from(t.hrDepartments).where(and(eq(t.hrDepartments.id, input.departmentId), eq(t.hrDepartments.orgId, ctx.org.id))))))
    throw new UserFacingError("Choose a department from the list.");
  await db.insert(t.hrCandidates).values({ ...input, email: input.email.toLowerCase(), orgId: ctx.org.id, checklist: checklist(ONBOARDING_CHECKLIST) });
}

async function orgCandidate(ctx: HrContext, id: string) {
  if (!isUuid(id)) return null;
  return (await first(db.select().from(t.hrCandidates).where(and(eq(t.hrCandidates.id, id), eq(t.hrCandidates.orgId, ctx.org.id))))) ?? null;
}

export async function toggleCandidateItem(ctx: HrContext, id: string, index: number) {
  const c = await orgCandidate(ctx, id);
  if (!c || !c.checklist[index]) throw new UserFacingError("Not found.");
  const next = c.checklist.map((x, i) => (i === index ? { ...x, done: !x.done } : x));
  await db.update(t.hrCandidates).set({ checklist: next }).where(eq(t.hrCandidates.id, c.id));
}

export async function setCandidateStatus(ctx: HrContext, id: string, status: "offer_sent" | "offer_accepted" | "withdrawn") {
  const c = await orgCandidate(ctx, id);
  if (!c) throw new UserFacingError("Not found.");
  if (c.status === "joined") throw new UserFacingError("This person has already joined.");
  await db.update(t.hrCandidates).set({ status }).where(eq(t.hrCandidates.id, c.id));
}

/** Turns a candidate into an employee record (and sends the invite email). */
export async function convertCandidate(ctx: HrContext, id: string) {
  const c = await orgCandidate(ctx, id);
  if (!c) throw new UserFacingError("Not found.");
  if (c.status === "joined") throw new UserFacingError("This person has already joined.");
  if (c.status === "withdrawn") throw new UserFacingError("This offer was withdrawn.");
  const general = await first(db.select({ id: t.hrShifts.id }).from(t.hrShifts).where(eq(t.hrShifts.orgId, ctx.org.id)).orderBy(asc(t.hrShifts.createdAt)));
  const employeeId = await addEmployee(ctx, {
    name: c.name,
    email: c.email,
    phone: c.phone,
    code: null,
    departmentId: c.departmentId,
    designation: c.designation,
    managerId: null,
    shiftId: general?.id ?? null,
    access: "employee",
    dateOfJoining: c.joiningDate,
    dateOfBirth: null,
    workLocation: null,
  });
  await db.update(t.hrCandidates).set({ status: "joined", employeeId }).where(eq(t.hrCandidates.id, c.id));
  return employeeId;
}

/* ------------------------------------------------------------ offboarding */

export async function exits(orgId: string) {
  return db
    .select({ exit: t.hrExits, employee: t.hrEmployees.name, code: t.hrEmployees.code, designation: t.hrEmployees.designation })
    .from(t.hrExits)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrExits.employeeId))
    .where(eq(t.hrEmployees.orgId, orgId))
    .orderBy(asc(t.hrExits.status), asc(t.hrExits.lastDay));
}

export async function startExit(ctx: HrContext, input: { employeeId: string; lastDay: string; reason: string }) {
  const employee = await orgEmployee(ctx.org.id, input.employeeId);
  if (!employee || employee.status !== "active") throw new UserFacingError("Choose an active employee.");
  if (employee.id === ctx.me.id) throw new UserFacingError("You can't start your own exit here.");
  try {
    await db.insert(t.hrExits).values({ ...input, checklist: checklist(EXIT_CHECKLIST) });
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("An exit is already in progress for this employee.");
    throw e;
  }
}

async function orgExit(ctx: HrContext, id: string) {
  if (!isUuid(id)) return null;
  return (await first(db.select({ exit: t.hrExits }).from(t.hrExits).innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrExits.employeeId)).where(and(eq(t.hrExits.id, id), eq(t.hrEmployees.orgId, ctx.org.id)))))?.exit ?? null;
}

export async function toggleExitItem(ctx: HrContext, id: string, index: number) {
  const x = await orgExit(ctx, id);
  if (!x || !x.checklist[index] || x.status !== "in_progress") throw new UserFacingError("Not found.");
  await db.update(t.hrExits).set({ checklist: x.checklist.map((c, i) => (i === index ? { ...c, done: !c.done } : c)) }).where(eq(t.hrExits.id, x.id));
}

export async function finishExit(ctx: HrContext, id: string, complete: boolean) {
  await db.transaction(async (tx) => {
    const x = await orgExit(ctx, id);
    if (!x || x.status !== "in_progress") throw new UserFacingError("Not found.");
    if (complete && x.checklist.some((c) => !c.done)) throw new UserFacingError("Finish the checklist first.");
    await tx.update(t.hrExits).set({ status: complete ? "completed" : "cancelled" }).where(eq(t.hrExits.id, x.id));
    if (complete) {
      await tx.update(t.hrEmployees).set({ status: "exited", managerId: null }).where(eq(t.hrEmployees.id, x.employeeId));
      await tx.update(t.hrEmployees).set({ managerId: null }).where(eq(t.hrEmployees.managerId, x.employeeId));
    }
  });
}

/* ------------------------------------------------------------ performance */

export async function objectives(orgId: string, ownerIds?: string[]) {
  const owner = alias(t.hrEmployees, "owner");
  const rows = await db
    .select({ objective: t.hrObjectives, owner: owner.name })
    .from(t.hrObjectives)
    .innerJoin(owner, eq(owner.id, t.hrObjectives.ownerId))
    .where(and(eq(t.hrObjectives.orgId, orgId), ownerIds ? inArray(t.hrObjectives.ownerId, ownerIds.length ? ownerIds : ["00000000-0000-0000-0000-000000000000"]) : undefined))
    .orderBy(desc(t.hrObjectives.period), asc(t.hrObjectives.title));
  const ids = rows.map((r) => r.objective.id);
  const krs = ids.length ? await db.select().from(t.hrKeyResults).where(inArray(t.hrKeyResults.objectiveId, ids)).orderBy(asc(t.hrKeyResults.createdAt)) : [];
  return rows.map((r) => {
    const keyResults = krs.filter((k) => k.objectiveId === r.objective.id);
    const progress = keyResults.length ? Math.round(keyResults.reduce((s, k) => s + Math.min(1, k.current / k.target), 0) / keyResults.length * 100) : 0;
    return { ...r, keyResults, progress };
  });
}

export async function addObjective(ctx: HrContext, input: { title: string; period: string; ownerId: string | null }) {
  const ownerId = input.ownerId ?? ctx.me.id;
  const owner = await orgEmployee(ctx.org.id, ownerId);
  if (!owner) throw new UserFacingError("Choose an owner.");
  if (owner.id !== ctx.me.id && !ctx.isAdmin && owner.managerId !== ctx.me.id) throw new UserFacingError("You can set objectives for yourself and your team.");
  await db.insert(t.hrObjectives).values({ orgId: ctx.org.id, ownerId, title: input.title, period: input.period });
}

async function editableObjective(ctx: HrContext, objectiveId: string) {
  if (!isUuid(objectiveId)) return null;
  const row = await first(db.select({ o: t.hrObjectives, managerId: t.hrEmployees.managerId }).from(t.hrObjectives).innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrObjectives.ownerId)).where(and(eq(t.hrObjectives.id, objectiveId), eq(t.hrObjectives.orgId, ctx.org.id))));
  if (!row) return null;
  return row.o.ownerId === ctx.me.id || ctx.isAdmin || row.managerId === ctx.me.id ? row.o : null;
}

export async function addKeyResult(ctx: HrContext, input: { objectiveId: string; title: string; target: number; unit: string }) {
  if (!(await editableObjective(ctx, input.objectiveId))) throw new UserFacingError("Objective not found.");
  await db.insert(t.hrKeyResults).values(input);
}

export async function updateKeyResult(ctx: HrContext, id: string, current: number) {
  if (!isUuid(id)) return;
  const kr = await first(db.select().from(t.hrKeyResults).where(eq(t.hrKeyResults.id, id)));
  if (!kr || !(await editableObjective(ctx, kr.objectiveId))) throw new UserFacingError("Key result not found.");
  await db.update(t.hrKeyResults).set({ current: Math.max(0, current) }).where(eq(t.hrKeyResults.id, id));
}

export async function reviews(orgId: string, employeeIds: string[]) {
  if (employeeIds.length === 0) return [];
  const reviewer = alias(t.hrEmployees, "reviewer");
  return db
    .select({ review: t.hrReviews, employee: t.hrEmployees.name, reviewer: reviewer.name })
    .from(t.hrReviews)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrReviews.employeeId))
    .innerJoin(reviewer, eq(reviewer.id, t.hrReviews.reviewerId))
    .where(and(eq(t.hrEmployees.orgId, orgId), inArray(t.hrReviews.employeeId, employeeIds)))
    .orderBy(desc(t.hrReviews.createdAt));
}

export async function addReview(ctx: HrContext, input: { employeeId: string; period: string; rating: number; strengths: string; improvements: string }) {
  const employee = await orgEmployee(ctx.org.id, input.employeeId);
  if (!employee || !(await canApproveFor(ctx, employee))) throw new UserFacingError("You can review the people who report to you.");
  await db.insert(t.hrReviews).values({ ...input, reviewerId: ctx.me.id });
}

/* ------------------------------------------------------------------ tasks */

export async function tasks(ctx: HrContext, view: "mine" | "assigned") {
  const assignee = alias(t.hrEmployees, "assignee");
  const creator = alias(t.hrEmployees, "creator");
  return db
    .select({ task: t.hrTasks, assignee: assignee.name, creator: creator.name })
    .from(t.hrTasks)
    .innerJoin(assignee, eq(assignee.id, t.hrTasks.assigneeId))
    .leftJoin(creator, eq(creator.id, t.hrTasks.createdById))
    .where(and(eq(t.hrTasks.orgId, ctx.org.id), view === "mine" ? eq(t.hrTasks.assigneeId, ctx.me.id) : eq(t.hrTasks.createdById, ctx.me.id)))
    .orderBy(asc(t.hrTasks.status), sql`${t.hrTasks.dueDate} asc nulls last`);
}

export async function addTask(ctx: HrContext, input: { title: string; details: string | null; assigneeId: string | null; dueDate: string | null }) {
  const assigneeId = input.assigneeId ?? ctx.me.id;
  if (!(await orgEmployee(ctx.org.id, assigneeId))) throw new UserFacingError("Choose who should do this.");
  await db.insert(t.hrTasks).values({ ...input, assigneeId, orgId: ctx.org.id, createdById: ctx.me.id });
}

export async function setTaskStatus(ctx: HrContext, id: string, done: boolean) {
  if (!isUuid(id)) return;
  await db
    .update(t.hrTasks)
    .set({ status: done ? "done" : "open" })
    .where(and(eq(t.hrTasks.id, id), eq(t.hrTasks.orgId, ctx.org.id), or(eq(t.hrTasks.assigneeId, ctx.me.id), eq(t.hrTasks.createdById, ctx.me.id))));
}

/* ------------------------------------------------------------------ files */

/** Organisation files plus the caller's own; HR sees everyone's. */
export async function files(ctx: HrContext, employeeId?: string) {
  const owner = alias(t.hrEmployees, "owner");
  const scope = employeeId
    ? eq(t.hrFiles.employeeId, employeeId)
    : ctx.isAdmin
      ? undefined
      : or(isNull(t.hrFiles.employeeId), eq(t.hrFiles.employeeId, ctx.me.id));
  return db
    .select({ file: t.hrFiles, owner: owner.name, size: t.mediaAssets.byteSize, type: t.mediaAssets.contentType })
    .from(t.hrFiles)
    .innerJoin(t.mediaAssets, eq(t.mediaAssets.id, t.hrFiles.assetId))
    .leftJoin(owner, eq(owner.id, t.hrFiles.employeeId))
    .where(and(eq(t.hrFiles.orgId, ctx.org.id), scope))
    .orderBy(desc(t.hrFiles.createdAt));
}

export async function uploadFile(ctx: HrContext, input: { name: string; employeeId: string | null; file: File }) {
  if (input.employeeId === null && !ctx.isAdmin) throw new UserFacingError("Only HR can share files with everyone.");
  if (input.employeeId && input.employeeId !== ctx.me.id) {
    if (!ctx.isAdmin) throw new UserFacingError("You can upload to your own documents.");
    if (!(await orgEmployee(ctx.org.id, input.employeeId))) throw new UserFacingError("Choose an employee.");
  }
  const kind = input.file.type.startsWith("image/") ? "image" : "document";
  await db.transaction(async (tx) => {
    const assetId = await storeUpload(ctx.user.id, input.file, kind, tx, { isPrivate: true });
    await tx.insert(t.hrFiles).values({ orgId: ctx.org.id, employeeId: input.employeeId, name: input.name, assetId, uploadedBy: ctx.me.id });
  });
}

/** The asset behind a file, if the caller may open it. */
export async function fileAsset(ctx: HrContext, fileId: string) {
  if (!isUuid(fileId)) return null;
  const f = await first(db.select().from(t.hrFiles).where(and(eq(t.hrFiles.id, fileId), eq(t.hrFiles.orgId, ctx.org.id))));
  if (!f) return null;
  if (f.employeeId && f.employeeId !== ctx.me.id && !ctx.isAdmin) return null;
  return f;
}

export async function deleteFile(ctx: HrContext, fileId: string) {
  const f = await fileAsset(ctx, fileId);
  if (!f) return;
  if (!ctx.isAdmin && f.uploadedBy !== ctx.me.id) throw new UserFacingError("Only HR or the uploader can delete this file.");
  await db.delete(t.mediaAssets).where(eq(t.mediaAssets.id, f.assetId));
}

/* ------------------------------------------------------------ engagement */

export async function posts(orgId: string, limit = 30) {
  const author = alias(t.hrEmployees, "author");
  const about = alias(t.hrEmployees, "about");
  return db
    .select({ post: t.hrPosts, author: author.name, authorDesignation: author.designation, about: about.name })
    .from(t.hrPosts)
    .innerJoin(author, eq(author.id, t.hrPosts.authorId))
    .leftJoin(about, eq(about.id, t.hrPosts.aboutId))
    .where(eq(t.hrPosts.orgId, orgId))
    .orderBy(desc(t.hrPosts.createdAt))
    .limit(limit);
}

export async function addPost(ctx: HrContext, input: { kind: "announcement" | "praise"; title: string; body: string; aboutId: string | null }) {
  if (input.kind === "announcement" && !ctx.isAdmin) throw new UserFacingError("Only HR can post announcements. You can praise a colleague.");
  if (input.kind === "praise") {
    if (!input.aboutId || input.aboutId === ctx.me.id || !(await orgEmployee(ctx.org.id, input.aboutId))) throw new UserFacingError("Choose a colleague to praise.");
  }
  await db.insert(t.hrPosts).values({ ...input, aboutId: input.kind === "praise" ? input.aboutId : null, orgId: ctx.org.id, authorId: ctx.me.id });
}

export async function deletePost(ctx: HrContext, id: string) {
  if (!isUuid(id)) return;
  await db.delete(t.hrPosts).where(and(eq(t.hrPosts.id, id), eq(t.hrPosts.orgId, ctx.org.id), ctx.isAdmin ? undefined : eq(t.hrPosts.authorId, ctx.me.id)));
}

/* ------------------------------------------------------------ letters */

export async function letterTemplates(orgId: string) {
  return db.select().from(t.hrLetterTemplates).where(eq(t.hrLetterTemplates.orgId, orgId)).orderBy(asc(t.hrLetterTemplates.name));
}

export async function saveLetterTemplate(ctx: HrContext, input: { name: string; body: string }) {
  await db
    .insert(t.hrLetterTemplates)
    .values({ ...input, orgId: ctx.org.id })
    .onConflictDoUpdate({ target: [t.hrLetterTemplates.orgId, t.hrLetterTemplates.name], set: { body: input.body } });
}

export async function issueLetter(ctx: HrContext, input: { employeeId: string; templateId: string }) {
  const employee = await orgEmployee(ctx.org.id, input.employeeId);
  if (!employee) throw new UserFacingError("Choose an employee.");
  const template = isUuid(input.templateId) && (await first(db.select().from(t.hrLetterTemplates).where(and(eq(t.hrLetterTemplates.id, input.templateId), eq(t.hrLetterTemplates.orgId, ctx.org.id)))));
  if (!template) throw new UserFacingError("Choose a template.");
  const dept = employee.departmentId ? (await first(db.select({ n: t.hrDepartments.name }).from(t.hrDepartments).where(eq(t.hrDepartments.id, employee.departmentId))))?.n : null;
  const body = renderTemplate(template.body, {
    name: employee.name,
    employee_code: employee.code,
    designation: employee.designation,
    department: dept ?? "—",
    date_of_joining: formatDay(employee.dateOfJoining),
    organisation: ctx.org.name,
    today: formatDay(todayIn()),
  });
  const letter = await single(db.insert(t.hrLetters).values({ employeeId: employee.id, title: template.name, body, issuedBy: ctx.me.id }).returning({ id: t.hrLetters.id }));
  return letter.id;
}

export async function letters(ctx: HrContext) {
  return db
    .select({ letter: t.hrLetters, employee: t.hrEmployees.name })
    .from(t.hrLetters)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrLetters.employeeId))
    .where(and(eq(t.hrEmployees.orgId, ctx.org.id), ctx.isAdmin ? undefined : eq(t.hrLetters.employeeId, ctx.me.id)))
    .orderBy(desc(t.hrLetters.createdAt))
    .limit(100);
}

export async function letter(ctx: HrContext, id: string) {
  if (!isUuid(id)) return null;
  const row = await first(
    db.select({ letter: t.hrLetters, employee: t.hrEmployees }).from(t.hrLetters).innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrLetters.employeeId)).where(and(eq(t.hrLetters.id, id), eq(t.hrEmployees.orgId, ctx.org.id))),
  );
  if (!row || (!ctx.isAdmin && row.employee.id !== ctx.me.id)) return null;
  return row;
}

/* ------------------------------------------------------ travel & benefits */

export type RequestKind = (typeof t.HR_REQUEST_KINDS)[number];

export async function myRequests(ctx: HrContext, kind: RequestKind) {
  return db.select().from(t.hrRequests).where(and(eq(t.hrRequests.employeeId, ctx.me.id), eq(t.hrRequests.kind, kind))).orderBy(desc(t.hrRequests.createdAt)).limit(50);
}

export async function createRequest(ctx: HrContext, input: { kind: RequestKind; title: string; details: Record<string, string>; amount: number | null }) {
  await db.insert(t.hrRequests).values({ ...input, employeeId: ctx.me.id });
}

export async function pendingRequests(ctx: HrContext, kind?: RequestKind) {
  const ids = await approvableEmployeeIds(ctx);
  if (ids.length === 0) return [];
  return db
    .select({ request: t.hrRequests, employee: t.hrEmployees.name })
    .from(t.hrRequests)
    .innerJoin(t.hrEmployees, eq(t.hrEmployees.id, t.hrRequests.employeeId))
    .where(and(inArray(t.hrRequests.employeeId, ids), eq(t.hrRequests.status, "pending"), kind ? eq(t.hrRequests.kind, kind) : undefined))
    .orderBy(asc(t.hrRequests.createdAt));
}

export async function decideRequest(ctx: HrContext, id: string, approve: boolean, note: string | null) {
  await db.transaction(async (tx) => {
    if (!isUuid(id)) throw new UserFacingError("Request not found.");
    const row = await first(tx.select().from(t.hrRequests).where(eq(t.hrRequests.id, id)).for("update"));
    const employee = row && (await orgEmployee(ctx.org.id, row.employeeId, tx));
    if (!row || !employee || !(await canApproveFor(ctx, employee))) throw new UserFacingError("Request not found.");
    if (row.status !== "pending") throw new UserFacingError("This request was already decided.");
    await tx.update(t.hrRequests).set({ status: approve ? "approved" : "rejected", decidedBy: ctx.me.id, decidedAt: new Date(), note }).where(eq(t.hrRequests.id, id));
  });
}

export async function cancelRequest(ctx: HrContext, id: string) {
  if (!isUuid(id)) return;
  await db.update(t.hrRequests).set({ status: "cancelled" }).where(and(eq(t.hrRequests.id, id), eq(t.hrRequests.employeeId, ctx.me.id), eq(t.hrRequests.status, "pending")));
}

/* ------------------------------------------------------------ compensation */

export async function compensationFor(employeeId: string) {
  return db.select().from(t.hrCompensation).where(eq(t.hrCompensation.employeeId, employeeId)).orderBy(desc(t.hrCompensation.effectiveFrom));
}

export async function addCompensation(ctx: HrContext, input: { employeeId: string; effectiveFrom: string; basic: number; hra: number; allowances: number; note: string | null }) {
  if (!(await orgEmployee(ctx.org.id, input.employeeId))) throw new UserFacingError("Choose an employee.");
  try {
    await db.insert(t.hrCompensation).values(input);
  } catch (e) {
    if (isUniqueViolation(e)) throw new UserFacingError("There is already a revision on that date.");
    throw e;
  }
}

/** Latest salary structure per active employee (HR only). */
export async function payroll(orgId: string) {
  return db
    .select({
      employee: t.hrEmployees,
      department: t.hrDepartments.name,
      latest: sql<{ effective_from: string; basic: number; hra: number; allowances: number } | null>`(
        select row_to_json(c) from (
          select effective_from, basic, hra, allowances from ${t.hrCompensation}
          where ${t.hrCompensation.employeeId} = ${t.hrEmployees.id}
          order by effective_from desc limit 1
        ) c)`,
    })
    .from(t.hrEmployees)
    .leftJoin(t.hrDepartments, eq(t.hrDepartments.id, t.hrEmployees.departmentId))
    .where(and(eq(t.hrEmployees.orgId, orgId), eq(t.hrEmployees.status, "active")))
    .orderBy(asc(t.hrEmployees.name));
}
