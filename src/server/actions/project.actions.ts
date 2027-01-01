"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readReferralCode } from "@/server/referral";
import {
  createProject,
  markSharePaid,
  performProjectAction,
  recordMou,
  renewPartnerLicence,
  saveRevenueRates,
  setPartnerTypes,
  type ActionInput,
} from "@/server/services/project.service";
import { PARTNER_TYPES, PROJECT_ACTIONS, SOLUTION_AREA_SLUGS, type ProjectAction } from "@/domain/project";
import { rupees } from "@/domain/money";
import { email, fieldErrorsOf, formToObject, name, phone, type ActionState } from "@/lib/validation";
import { attempt } from "./helpers";

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).transform((v) => (v === "" ? null : v)).nullable().optional();

const projectSchema = z.object({
  title: text(120).min(3, "Give the project a short title."),
  area: z.enum(SOLUTION_AREA_SLUGS, { error: "Choose a solution area." }),
  description: text(2000).min(10, "Describe what you need in a sentence or two."),
  siteAddress: text(300).min(5, "Enter the site address."),
  city: text(80).min(2, "Enter the city."),
  contactName: name,
  contactEmail: email,
  contactPhone: phone,
  companyName: optional(120),
  productSlug: optional(120),
});

export async function createProjectAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["client", "partner", "admin"]);
  const raw = formToObject(form);
  // A client's own name and email are used; they cannot open projects for someone else.
  if (user.role === "client") Object.assign(raw, { contactName: user.name, contactEmail: user.email });
  const parsed = projectSchema.safeParse(raw);
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  let id = "";
  const state = await attempt(async () => {
    const project = await createProject(user, { ...parsed.data, referralCode: await readReferralCode() });
    id = project.id;
  });
  if (!state.ok) return state;
  const base = user.role === "client" ? "/account" : `/${user.role}`;
  redirect(`${base}/projects/${id}`);
}

/* ---------------------------------------------------- one action for every step */

const money = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v.replace(/[,₹\s]/g, ""))))
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100_000_000), "Enter an amount in rupees.")
  .transform((v) => (v === null ? null : rupees(v)));

const stepSchema = z.object({
  projectId: z.string().min(1),
  step: z.enum(Object.keys(PROJECT_ACTIONS) as [ProjectAction, ...ProjectAction[]]),
  note: optional(2000),
  surveyDate: z.string().optional(),
  sellerId: z.string().optional(),
  installerId: z.string().optional(),
  reference: text(120).optional(),
  amount: money.optional(),
  months: z.coerce.number().int().min(1).max(60).optional(),
  warrantyMonths: z.coerce.number().int().min(0).max(120).optional(),
});

function quoteLines(form: FormData): ActionInput["lines"] {
  const descriptions = form.getAll("lineDescription").map(String);
  const amounts = form.getAll("lineAmount").map(String);
  return descriptions
    .map((description, i) => ({ description: description.trim().slice(0, 200), amount: rupees(Number((amounts[i] ?? "").replace(/[,₹\s]/g, "")) || 0) }))
    .filter((l) => l.description && l.amount > 0);
}

export async function projectStepAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["client", "partner", "admin", "developer"]);
  const raw = formToObject(form);
  delete raw.lineDescription;
  delete raw.lineAmount;
  for (const key of ["months", "warrantyMonths"]) if (raw[key] === "") delete raw[key];
  const parsed = stepSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: z.flattenError(parsed.error).formErrors[0] ?? Object.values(z.flattenError(parsed.error).fieldErrors).flat()[0] ?? "Please check the form." };
  const { projectId, step, sellerId, installerId, ...rest } = parsed.data;
  const input: ActionInput = {
    ...rest,
    sellerId: sellerId || null,
    installerId: installerId || null,
    lines: step === "send_quote" ? quoteLines(form) : undefined,
  };
  const result = await attempt(() => performProjectAction(user, projectId, step, input), "Saved.");
  revalidatePath("/", "layout");
  return result;
}

/* ---------------------------------------------------- admin */

export async function markSharePaidAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const result = await attempt(() => markSharePaid(admin.id, String(form.get("shareId") ?? ""), String(form.get("reference") ?? "")), "Marked paid.");
  revalidatePath("/admin/projects", "layout");
  return result;
}

const percent = z.coerce.number().min(0).max(100).transform((v) => Math.round(v * 100));
const ratesSchema = z.object({
  technologist: percent,
  partner: percent,
  platform: percent,
  advance: percent,
  licenceFee: z.coerce.number().min(0).max(10_000_000).transform(rupees),
});

export async function saveRatesAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const parsed = ratesSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const d = parsed.data;
  const result = await attempt(
    () => saveRevenueRates(admin.id, { technologistBps: d.technologist, partnerBps: d.partner, platformBps: d.platform, advanceBps: d.advance, licenceFee: d.licenceFee }),
    "Rates saved. They apply to projects signed off from now on.",
  );
  revalidatePath("/admin/projects", "layout");
  return result;
}

export async function partnerStandingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const partnerId = String(form.get("partnerId") ?? "");
  const kind = String(form.get("kind") ?? "");
  const reference = String(form.get("reference") ?? "");
  const result = await attempt(async () => {
    if (kind === "types") {
      const types = form.getAll("types").map(String).filter((t): t is (typeof PARTNER_TYPES)[number] => (PARTNER_TYPES as readonly string[]).includes(t));
      await setPartnerTypes(admin.id, partnerId, types);
    } else if (kind === "mou") {
      await recordMou(admin.id, partnerId, reference);
    } else if (kind === "licence") {
      await renewPartnerLicence(admin.id, partnerId, reference);
    }
  }, kind === "licence" ? "Licence renewed for a year." : "Saved.");
  revalidatePath("/admin/partners");
  return result;
}
