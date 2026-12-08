import { z } from "zod";
import { isIsoDay, parseDuration } from "@/domain/hr";

const text = (max: number, message = "Fill this in.") => z.string().trim().min(1, message).max(max);
const optional = (max: number) => z.string().trim().max(max).transform((v) => (v === "" ? null : v)).nullable().optional().transform((v) => v ?? null);
const day = (message = "Choose a date.") => z.string().trim().refine(isIsoDay, message);
const optionalDay = z.string().trim().optional().transform((v) => (v ? v : null)).refine((v) => v === null || isIsoDay(v), "Choose a valid date.");
const id = (message = "Choose an option.") => z.string().trim().uuid(message);
const optionalId = z.string().trim().optional().transform((v) => (v ? v : null)).refine((v) => v === null || z.string().uuid().safeParse(v).success, "Choose an option.");
const time = z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM, for example 09:30.");
const checkbox = z.string().optional().transform((v) => v === "on" || v === "true");
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
const rupees = (message = "Enter an amount in rupees.") =>
  z.string().trim().regex(/^\d{1,9}(\.\d{1,2})?$/, message).transform((v) => Math.round(Number(v) * 100));
const optionalRupees = z.string().trim().optional().transform((v, ctx) => {
  if (!v) return 0;
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(v)) {
    ctx.addIssue({ code: "custom", message: "Enter an amount in rupees." });
    return z.NEVER;
  }
  return Math.round(Number(v) * 100);
});

export const orgSetupSchema = z.object({
  name: text(120, "Enter your organisation's name."),
  gstin: optional(15).refine((v) => v === null || /^[0-9]{2}[A-Z0-9]{13}$/i.test(v), "Enter a 15-character GSTIN, or leave it blank."),
  designation: text(80, "Enter your job title."),
  saturdaysOff: checkbox,
});

export const orgSettingsSchema = z.object({
  name: text(120),
  gstin: optional(15).refine((v) => v === null || /^[0-9]{2}[A-Z0-9]{13}$/i.test(v), "Enter a 15-character GSTIN, or leave it blank."),
  saturdaysOff: checkbox,
});

export const employeeSchema = z.object({
  name: text(80, "Enter the employee's full name."),
  email,
  phone: optional(20),
  code: optional(20),
  departmentId: optionalId,
  designation: text(80, "Enter a designation."),
  managerId: optionalId,
  shiftId: optionalId,
  access: z.enum(["admin", "manager", "employee"]),
  dateOfJoining: day("Choose the date of joining."),
  dateOfBirth: optionalDay,
  workLocation: optional(80),
});

export const nameSchema = z.object({ name: text(60, "Enter a name.") });
export const shiftSchema = z.object({ name: text(40), startTime: time, endTime: time, graceMinutes: z.coerce.number().int().min(0).max(120) });
export const holidaySchema = z.object({ day: day(), name: text(80, "Name the holiday.") });
export const leaveTypeSchema = z.object({ name: text(40), annualDays: z.coerce.number().int("Whole days only.").min(0).max(365), paid: checkbox });

export const leaveSchema = z.object({ leaveTypeId: id("Choose a leave type."), fromDate: day("Choose the first day."), toDate: day("Choose the last day."), reason: text(500, "Add a short reason.") });
export const decisionSchema = z.object({ id: id(), decision: z.enum(["approve", "reject"]), note: optional(500) });
export const idSchema = z.object({ id: id() });

export const regularisationSchema = z.object({ day: day(), checkIn: time, checkOut: time, reason: text(300, "Tell your manager what happened.") });
export const delegationSchema = z.object({ toEmployeeId: id("Choose a colleague."), fromDate: day(), toDate: day() });

export const projectSchema = z.object({ name: text(80, "Name the project."), client: optional(80), ownerId: optionalId });
export const jobSchema = z.object({
  projectId: id("Choose a project."),
  name: text(80, "Name the job."),
  assigneeId: optionalId,
  startDate: optionalDay,
  dueDate: optionalDay,
  plannedHours: z.string().trim().optional().transform((v) => (v ? Number(v) : null)).refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 10000), "Whole hours only."),
});
export const statusSchema = z.object({ id: id(), status: z.string().trim().max(20) });

export const timeLogSchema = z.object({
  jobId: optionalId,
  day: day(),
  duration: z.string().trim().transform((v, ctx) => {
    const m = parseDuration(v);
    if (m === null || m <= 0 || m > 1440) {
      ctx.addIssue({ code: "custom", message: "Use hours like 1:30, 1.5 or 45m." });
      return z.NEVER;
    }
    return m;
  }),
  description: optional(300),
  billable: checkbox,
});
export const timerSchema = z.object({ jobId: optionalId, description: optional(300), billable: checkbox });
export const weekSchema = z.object({ week: day() });

export const candidateSchema = z.object({
  name: text(80, "Enter the candidate's name."),
  email,
  phone: optional(20),
  designation: text(80, "Enter a designation."),
  departmentId: optionalId,
  joiningDate: day("Choose the joining date."),
});
export const checklistSchema = z.object({ id: id(), index: z.coerce.number().int().min(0).max(50) });
export const exitSchema = z.object({ employeeId: id("Choose an employee."), lastDay: day("Choose the last working day."), reason: text(300, "Add the reason for leaving.") });

export const objectiveSchema = z.object({ title: text(160, "Describe the objective."), period: z.string().trim().regex(/^\d{4}-Q[1-4]$/, "Use a quarter like 2026-Q4."), ownerId: optionalId });
export const keyResultSchema = z.object({ objectiveId: id(), title: text(160, "Describe the key result."), target: z.coerce.number().int().min(1, "Target must be at least 1.").max(1_000_000_000), unit: z.string().trim().max(12).default("%") });
export const keyResultProgressSchema = z.object({ id: id(), current: z.coerce.number().int().min(0).max(1_000_000_000) });
export const reviewSchema = z.object({
  employeeId: id("Choose an employee."),
  period: text(20, "Enter the review period."),
  rating: z.coerce.number().int().min(1, "Rate from 1 to 5.").max(5, "Rate from 1 to 5."),
  strengths: text(1000, "Add what went well."),
  improvements: text(1000, "Add what could improve."),
});

export const taskSchema = z.object({ title: text(160, "Describe the task."), details: optional(1000), assigneeId: optionalId, dueDate: optionalDay });
export const taskStatusSchema = z.object({ id: id(), done: checkbox });

export const fileSchema = z.object({ name: text(120, "Name the file."), employeeId: z.string().trim().optional().transform((v) => (v === "org" || !v ? null : v)) });

export const postSchema = z.object({ kind: z.enum(["announcement", "praise"]), title: text(120, "Add a title."), body: text(2000, "Write a message."), aboutId: optionalId });

export const letterTemplateSchema = z.object({ name: text(80, "Name the template."), body: text(5000, "Write the letter.") });
export const issueLetterSchema = z.object({ employeeId: id("Choose an employee."), templateId: id("Choose a template.") });

export const travelSchema = z.object({
  title: text(120, "Say what the trip is for."),
  from: text(80, "Where from?"),
  to: text(80, "Where to?"),
  departDate: day("Choose the departure date."),
  returnDate: day("Choose the return date."),
  amount: optionalRupees,
}).refine((v) => v.returnDate >= v.departDate, { message: "Return must be on or after departure.", path: ["returnDate"] });

export const benefitSchema = z.object({
  title: text(120, "What is the claim for?"),
  category: z.enum(["Medical", "Internet", "Fuel", "Meals", "Learning", "Other"]),
  billDate: day("Choose the bill date."),
  amount: rupees(),
});

export const compensationSchema = z.object({
  employeeId: id("Choose an employee."),
  effectiveFrom: day("Choose the effective date."),
  basic: rupees("Enter the annual basic pay."),
  hra: optionalRupees,
  allowances: optionalRupees,
  note: optional(200),
});
