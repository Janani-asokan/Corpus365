import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb, db } from "@/server/db/client";
import { single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { setMailer } from "@/server/mail/mailer";
import type { HrContext } from "@/server/hr/context";
import * as org from "@/server/hr/org.service";
import * as off from "@/server/hr/time-off.service";
import * as time from "@/server/hr/time.service";
import * as people from "@/server/hr/people.service";
import { issueSsoTicket, redeemSsoTicket, safeHrPath } from "@/server/auth/sso";
import { addDays, parseDuration, renderTemplate, todayIn, weekStart, workingDays } from "@/domain/hr";

const sent: string[] = [];

async function user(email: string) {
  return single(db.insert(t.users).values({ email, name: email.split("@")[0]!, role: "client", passwordHash: "x", emailVerifiedAt: new Date() }).returning());
}

/** Builds the context the HR pages get from requireHr(), for a given employee. */
async function contextFor(employeeId: string): Promise<HrContext> {
  const me = await single(db.select().from(t.hrEmployees).where(eq(t.hrEmployees.id, employeeId)));
  const o = await single(db.select().from(t.hrOrgs).where(eq(t.hrOrgs.id, me.orgId)));
  const u = await single(db.select().from(t.users).where(eq(t.users.id, me.userId!)));
  const reports = await org.reportees(me.id);
  return { user: u, org: o, me, isAdmin: me.access === "admin", isManager: reports.length > 0, orgs: [{ id: o.id, name: o.name }] };
}

let admin: HrContext;
let manager: HrContext;
let staff: HrContext;
let outsider: HrContext;

beforeAll(async () => {
  setMailer({ send: async (e) => { sent.push(e.to); } });
  const owner = await user("owner@hr.example");
  const orgId = await org.createOrganisation(owner, { name: "Acme", gstin: null, designation: "HR Manager", saturdaysOff: true });
  const ownerEmp = await single(db.select().from(t.hrEmployees).where(eq(t.hrEmployees.orgId, orgId)));
  admin = await contextFor(ownerEmp.id);

  const base = { phone: null, code: null, departmentId: null, shiftId: null, dateOfBirth: null, workLocation: null, dateOfJoining: "2026-01-01" };
  const mgrUser = await user("manager@hr.example");
  const mgrId = await org.addEmployee(admin, { ...base, name: "Manager", email: "MANAGER@hr.example", designation: "Lead", managerId: null, access: "manager" });
  await db.update(t.hrEmployees).set({ userId: mgrUser.id }).where(eq(t.hrEmployees.id, mgrId));
  const staffUser = await user("staff@hr.example");
  const staffId = await org.addEmployee(admin, { ...base, name: "Staff", email: "staff@hr.example", designation: "Engineer", managerId: mgrId, access: "employee" });
  await db.update(t.hrEmployees).set({ userId: staffUser.id }).where(eq(t.hrEmployees.id, staffId));
  manager = await contextFor(mgrId);
  staff = await contextFor(staffId);

  const other = await user("other@elsewhere.example");
  await org.createOrganisation(other, { name: "Other Co", gstin: null, designation: "Owner", saturdaysOff: false });
  const otherEmp = await single(db.select().from(t.hrEmployees).where(eq(t.hrEmployees.userId, other.id)));
  outsider = await contextFor(otherEmp.id);
});

afterAll(async () => {
  setMailer(null);
  await closeDb();
});

describe("HR date helpers", () => {
  it("skips weekly offs and holidays when counting leave", () => {
    // Mon 21 Dec 2026 – Sun 27 Dec 2026, Sat+Sun off, Christmas on Friday.
    expect(workingDays("2026-12-21", "2026-12-27", [0, 6], new Set(["2026-12-25"]))).toBe(4);
    expect(weekStart("2026-12-27")).toBe("2026-12-21");
  });

  it("understands the ways people type durations", () => {
    expect(parseDuration("1:30")).toBe(90);
    expect(parseDuration("1.5")).toBe(90);
    expect(parseDuration("45m")).toBe(45);
    expect(parseDuration("2h 15m")).toBe(135);
    expect(parseDuration("soon")).toBeNull();
  });

  it("fills letter placeholders and leaves unknown ones visible", () => {
    expect(renderTemplate("Dear {{ name }}, {{unknown}}", { name: "Asha" })).toBe("Dear Asha, {{unknown}}");
  });
});

describe("organisation setup", () => {
  it("creates defaults and numbers employees automatically, emailing each new person", async () => {
    expect((await off.leaveTypes(admin.org.id)).map((l) => l.name)).toContain("Casual Leave");
    expect(staff.me.code).toBe("EMP-003");
    expect(manager.me.email).toBe("manager@hr.example");
    expect(sent).toContain("staff@hr.example");
  });

  it("refuses reporting loops", async () => {
    const input = { ...manager.me, phone: null, code: null, departmentId: null, shiftId: null, dateOfBirth: null, workLocation: null, access: "manager" as const, managerId: staff.me.id };
    await expect(org.updateEmployee(admin, manager.me.id, input)).rejects.toThrow(/own team/);
  });

  it("records career history when a designation changes", async () => {
    const input = { ...staff.me, phone: null, code: null, departmentId: null, shiftId: null, dateOfBirth: null, workLocation: null, access: "employee" as const, designation: "Senior Engineer" };
    await org.updateEmployee(admin, staff.me.id, input);
    const history = await org.careerHistory(staff.me.id);
    expect(history[0]).toMatchObject({ field: "Designation", fromValue: "Engineer", toValue: "Senior Engineer" });
  });
});

describe("leave", () => {
  it("enforces balances, overlaps and who may approve", async () => {
    const casual = (await off.leaveTypes(admin.org.id)).find((l) => l.name === "Casual Leave")!;
    const year = Number(todayIn().slice(0, 4)) + 1;
    const monday = weekStart(`${year}-03-10`);
    await off.applyLeave(staff, { leaveTypeId: casual.id, fromDate: monday, toDate: addDays(monday, 4), reason: "Trip" }); // Mon–Fri: 5 days
    await expect(off.applyLeave(staff, { leaveTypeId: casual.id, fromDate: addDays(monday, 2), toDate: addDays(monday, 2), reason: "Again" })).rejects.toThrow(/already have leave/);
    await expect(off.applyLeave(staff, { leaveTypeId: casual.id, fromDate: `${year}-04-01`, toDate: `${year}-04-14`, reason: "Long" })).rejects.toThrow(/Not enough Casual Leave/);

    const [request] = await off.leaveRequests([staff.me.id], { status: "pending" });
    expect(request!.request.days).toBe(5);
    // Not themselves, not another organisation; their manager can.
    await expect(off.decideLeave(staff, request!.request.id, true, null)).rejects.toThrow(/not found/);
    await expect(off.decideLeave(outsider, request!.request.id, true, null)).rejects.toThrow(/not found/);
    await off.decideLeave(manager, request!.request.id, true, null);
    await expect(off.decideLeave(admin, request!.request.id, false, null)).rejects.toThrow(/already decided/);
  });

  it("lets a delegate approve while the manager is away", async () => {
    const colleague = admin; // HR can always approve; use a plain employee as delegate instead
    expect(await org.canApproveFor(colleague, staff.me)).toBe(true);
    const peerUser = await user("peer@hr.example");
    const peerId = await org.addEmployee(admin, { name: "Peer", email: "peer@hr.example", phone: null, code: null, departmentId: null, designation: "Engineer", managerId: null, shiftId: null, access: "employee", dateOfJoining: "2026-01-01", dateOfBirth: null, workLocation: null });
    await db.update(t.hrEmployees).set({ userId: peerUser.id }).where(eq(t.hrEmployees.id, peerId));
    const peer = await contextFor(peerId);
    expect(await org.canApproveFor(peer, staff.me)).toBe(false);
    await org.addDelegation(manager, { toEmployeeId: peerId, fromDate: todayIn(), toDate: addDays(todayIn(), 3) });
    expect(await org.canApproveFor(peer, staff.me)).toBe(true);
  });
});

describe("attendance and time", () => {
  it("checks in once a day", async () => {
    await off.checkIn(staff);
    await expect(off.checkIn(staff)).rejects.toThrow(/already checked in/);
    await off.checkOut(staff);
    expect((await off.todayEntry(staff.me.id))?.checkOut).toBeInstanceOf(Date);
  });

  it("locks a week once its timesheet is submitted", async () => {
    await time.addProject(admin, { name: "Build", client: null, ownerId: null });
    const project = (await time.projects(admin.org.id))[0]!.project;
    await time.addJob(admin, { projectId: project.id, name: "API", assigneeId: staff.me.id, startDate: null, dueDate: null, plannedHours: 10 });
    const job = (await time.jobs(admin.org.id))[0]!.job;
    await expect(time.addJob(outsider, { projectId: project.id, name: "Steal", assigneeId: null, startDate: null, dueDate: null, plannedHours: null })).rejects.toThrow(/Choose a project/);

    const day = todayIn();
    await time.logTime(staff, { jobId: job.id, day, minutes: 90, description: "Endpoints", billable: true });
    await expect(time.logTime(outsider, { jobId: job.id, day, minutes: 30, description: null, billable: true })).rejects.toThrow(/Choose a job/);
    await time.submitTimesheet(staff, day);
    await expect(time.logTime(staff, { jobId: job.id, day, minutes: 30, description: null, billable: true })).rejects.toThrow(/already submitted/);
    const [sheet] = await time.pendingTimesheets(manager);
    expect(sheet!.sheet.totalMinutes).toBe(90);
    await time.decideTimesheet(manager, sheet!.sheet.id, false); // rejected → editable again
    await time.logTime(staff, { jobId: job.id, day, minutes: 30, description: null, billable: false });
  });
});

describe("people services", () => {
  it("keeps personal files and salary private, and letters per employee", async () => {
    const pdf = new File([new TextEncoder().encode("%PDF-1.4 test")], "offer.pdf", { type: "application/pdf" });
    await people.uploadFile(admin, { name: "Offer letter", employeeId: staff.me.id, file: pdf });
    await expect(people.uploadFile(staff, { name: "Policy", employeeId: null, file: pdf })).rejects.toThrow(/Only HR/);
    const file = (await people.files(admin, staff.me.id))[0]!.file;
    expect(await people.fileAsset(staff, file.id)).not.toBeNull();
    expect(await people.fileAsset(manager, file.id)).toBeNull();
    expect(await people.fileAsset(outsider, file.id)).toBeNull();

    const template = (await people.letterTemplates(admin.org.id))[0]!;
    const letterId = await people.issueLetter(admin, { employeeId: staff.me.id, templateId: template.id });
    expect((await people.letter(staff, letterId))?.letter.body).toContain("Staff");
    expect(await people.letter(manager, letterId)).toBeNull();
  });

  it("only lets HR post announcements, and nobody praise themselves", async () => {
    await expect(people.addPost(staff, { kind: "announcement", title: "Hi", body: "x", aboutId: null })).rejects.toThrow(/Only HR/);
    await expect(people.addPost(staff, { kind: "praise", title: "Me", body: "x", aboutId: staff.me.id })).rejects.toThrow(/colleague/);
    await people.addPost(staff, { kind: "praise", title: "Great help", body: "Thanks", aboutId: manager.me.id });
  });

  it("completing an exit marks the employee exited", async () => {
    const id = await org.addEmployee(admin, { name: "Leaver", email: "leaver@hr.example", phone: null, code: null, departmentId: null, designation: "Clerk", managerId: null, shiftId: null, access: "employee", dateOfJoining: "2026-01-01", dateOfBirth: null, workLocation: null });
    await people.startExit(admin, { employeeId: id, lastDay: todayIn(), reason: "Moving city" });
    const x = (await people.exits(admin.org.id)).find((e) => e.exit.employeeId === id)!.exit;
    await expect(people.finishExit(admin, x.id, true)).rejects.toThrow(/checklist/);
    for (let i = 0; i < x.checklist.length; i++) await people.toggleExitItem(admin, x.id, i);
    await people.finishExit(admin, x.id, true);
    expect((await org.orgEmployee(admin.org.id, id))?.status).toBe("exited");
  });
});

describe("single sign-on hand-off", () => {
  it("tickets work once, and only lead into Corpus365 HR", async () => {
    const ticket = await issueSsoTicket(staff.user.id);
    expect(await redeemSsoTicket(ticket)).toBe(staff.user.id);
    expect(await redeemSsoTicket(ticket)).toBeNull();
    expect(await redeemSsoTicket("forged")).toBeNull();
    expect(safeHrPath("/hr/leave")).toBe("/hr/leave");
    expect(safeHrPath("https://evil.example")).toBe("/hr/home");
    expect(safeHrPath("//evil.example/hr")).toBe("/hr/home");
  });
});
