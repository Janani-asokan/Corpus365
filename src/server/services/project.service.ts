import "server-only";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, type Executor } from "@/server/db/client";
import { first, single } from "@/server/db/query";
import {
  partnerProfiles,
  products,
  projectEvents,
  projectShares,
  projects,
  users,
  type Project,
  type QuoteLine,
} from "@/server/db/schema";
import { getIntegration, saveIntegration } from "@/server/integrations/settings";
import { getMailer } from "@/server/mail/mailer";
import { config } from "@/lib/config";
import { UserFacingError } from "@/lib/errors";
import { formatMoney } from "@/domain/money";
import {
  DEFAULT_RATES,
  STAGE_LABEL,
  addMonths,
  advanceFor,
  blockedReason,
  eligibleForInstallation,
  isoDate,
  licenceActive,
  renewedUntil,
  splitSale,
  validateRates,
  type PartnerType,
  type ProjectAction,
  type ProjectRelation,
  type RevenueRates,
  type SolutionArea,
} from "@/domain/project";
import type { Role } from "@/domain/constants";
import { audit } from "./audit.service";
import { isUuid } from "./catalog.service";
import { findApprovedPartnerByCode } from "./partner.service";

export interface Actor {
  id: string;
  role: Role;
  email: string;
  name: string;
}

/* ------------------------------------------------------------ rates */

export async function getRevenueRates(): Promise<RevenueRates> {
  return { ...DEFAULT_RATES, ...(await getIntegration("revenue")) };
}

export async function saveRevenueRates(adminId: string, rates: RevenueRates): Promise<void> {
  const problem = validateRates(rates);
  if (problem) throw new UserFacingError(problem);
  await saveIntegration("revenue", rates, adminId);
  await audit(db, { actorId: adminId, action: "revenue.rates_updated", detail: JSON.stringify(rates) });
}

/* ------------------------------------------------------------ helpers */

function relationsFor(actor: Actor, p: Project): ProjectRelation[] {
  const r: ProjectRelation[] = [];
  if (actor.role === "admin") r.push("admin");
  if (p.clientId === actor.id || (actor.role === "client" && !p.clientId && p.contactEmail.toLowerCase() === actor.email.toLowerCase())) r.push("client");
  if (p.sellerId === actor.id) r.push("seller");
  if (p.installerId === actor.id) r.push("installer");
  if (p.technologistId === actor.id) r.push("technologist");
  return r.length ? r : ["none"];
}

async function event(tx: Executor, projectId: string, actorId: string | null, action: string, note?: string | null) {
  await tx.insert(projectEvents).values({ projectId, actorId, action, note: note || null });
}

/** Sends a notification without letting a mail failure undo the change. */
async function notify(to: string | null | undefined, subject: string, lines: string[]): Promise<void> {
  if (!to) return;
  try {
    await getMailer().send({ to, subject, text: lines.join("\n\n") });
  } catch (error) {
    console.error("[projects] notification failed", error);
  }
}

async function emailOf(userId: string | null): Promise<string | null> {
  if (!userId) return null;
  return (await first(db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1)))?.email ?? null;
}

async function partnerStanding(executor: Executor, userId: string) {
  return first(
    executor
      .select({ status: partnerProfiles.status, mouSignedAt: partnerProfiles.mouSignedAt, licenceValidUntil: partnerProfiles.licenceValidUntil, partnerTypes: partnerProfiles.partnerTypes })
      .from(partnerProfiles)
      .where(eq(partnerProfiles.userId, userId))
      .limit(1),
  );
}

/* ------------------------------------------------------------ create */

export interface NewProjectInput {
  title: string;
  area: SolutionArea;
  description: string;
  siteAddress: string;
  city: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  companyName?: string | null;
  productSlug?: string | null;
  referralCode?: string | null;
}

export async function createProject(actor: Actor, input: NewProjectInput): Promise<Project> {
  let clientId: string | null = null;
  let sellerId: string | null = null;
  let contactEmail = input.contactEmail.trim().toLowerCase();

  if (actor.role === "client") {
    clientId = actor.id;
    contactEmail = actor.email.toLowerCase();
    const partner = input.referralCode ? await findApprovedPartnerByCode(input.referralCode) : null;
    if (partner?.partnerTypes.includes("b2b")) sellerId = partner.userId;
  } else if (actor.role === "partner") {
    const standing = await partnerStanding(db, actor.id);
    if (standing?.status !== "approved") throw new UserFacingError("Your partner account must be approved before you open projects.");
    if (!standing.partnerTypes.includes("b2b")) throw new UserFacingError("Only B2B partners open projects for their clients.");
    sellerId = actor.id;
  } else if (actor.role !== "admin") {
    throw new UserFacingError("Projects are opened by clients, B2B partners or Corpus365.");
  }

  if (!clientId) {
    const existing = await first(db.select({ id: users.id, role: users.role }).from(users).where(sql`lower(${users.email}) = ${contactEmail}`).limit(1));
    if (existing?.role === "client") clientId = existing.id;
  }

  let productId: string | null = null;
  let technologistId: string | null = null;
  if (input.productSlug) {
    const product = await first(
      db.select({ id: products.id, developerId: products.developerId }).from(products).where(and(eq(products.slug, input.productSlug), eq(products.listingStatus, "published"))).limit(1),
    );
    if (product) {
      productId = product.id;
      technologistId = product.developerId;
    }
  }

  const project = await db.transaction(async (tx) => {
    const created = await single(
      tx
        .insert(projects)
        .values({
          clientId,
          contactName: input.contactName,
          contactEmail,
          contactPhone: input.contactPhone,
          companyName: input.companyName || null,
          title: input.title,
          area: input.area,
          description: input.description,
          siteAddress: input.siteAddress,
          city: input.city,
          productId,
          technologistId,
          sellerId,
          createdBy: actor.id,
        })
        .returning(),
    );
    await event(tx, created.id, actor.id, "created");
    await audit(tx, { actorId: actor.id, action: "project.created", entityId: created.id });
    return created;
  });

  await notify(config.supportEmail, `New project enquiry ${project.number}`, [
    `${project.contactName} (${project.city}) asked for: ${project.title}.`,
    `Assign an MoU-signed partner at ${config.appUrl}/admin/projects/${project.id}`,
  ]);
  if (actor.role !== "client") {
    await notify(contactEmail, `Your Corpus365 project ${project.number}`, [
      `Hi ${project.contactName},`,
      `${actor.name} opened a project for you on Corpus365: ${project.title}.`,
      `Sign in or create an account with this email at ${config.appUrl}/login to follow it, accept the quotation and sign off the work.`,
    ]);
  }
  return project;
}

/* ------------------------------------------------------------ read */

const sellerUser = alias(users, "seller_user");
const installerUser = alias(users, "installer_user");

export async function listProjectsFor(actor: Actor, opts: { stage?: string } = {}) {
  let scope;
  switch (actor.role) {
    case "admin":
      scope = undefined;
      break;
    case "client":
      // Projects a partner opened with this email join the client's account now.
      await db
        .update(projects)
        .set({ clientId: actor.id })
        .where(and(isNull(projects.clientId), sql`lower(${projects.contactEmail}) = ${actor.email.toLowerCase()}`));
      scope = eq(projects.clientId, actor.id);
      break;
    case "partner":
      scope = or(eq(projects.sellerId, actor.id), eq(projects.installerId, actor.id));
      break;
    case "developer":
      scope = eq(projects.technologistId, actor.id);
      break;
  }
  const stage = opts.stage && (STAGE_LABEL as Record<string, string>)[opts.stage] ? eq(projects.stage, opts.stage as Project["stage"]) : undefined;
  return db
    .select({ project: projects, productName: products.name, sellerName: sellerUser.name, installerName: installerUser.name })
    .from(projects)
    .leftJoin(products, eq(products.id, projects.productId))
    .leftJoin(sellerUser, eq(sellerUser.id, projects.sellerId))
    .leftJoin(installerUser, eq(installerUser.id, projects.installerId))
    .where(and(scope, stage))
    .orderBy(desc(projects.createdAt))
    .limit(300);
}

export async function getProjectFor(actor: Actor, projectId: string) {
  if (!isUuid(projectId)) return null;
  const project = await first(db.select().from(projects).where(eq(projects.id, projectId)).limit(1));
  if (!project) return null;
  const relations = relationsFor(actor, project);
  if (relations.includes("none")) return null;
  if (relations.includes("client") && !project.clientId) {
    await db.update(projects).set({ clientId: actor.id }).where(and(eq(projects.id, project.id), isNull(projects.clientId)));
    project.clientId = actor.id;
  }

  const ids = [project.sellerId, project.installerId, project.technologistId, project.clientId].filter(Boolean) as string[];
  const [people, events, shares, product] = await Promise.all([
    ids.length ? db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, city: users.city }).from(users).where(inArray(users.id, ids)) : [],
    db
      .select({ event: projectEvents, actorName: users.name })
      .from(projectEvents)
      .leftJoin(users, eq(users.id, projectEvents.actorId))
      .where(eq(projectEvents.projectId, project.id))
      .orderBy(asc(projectEvents.createdAt)),
    db.select().from(projectShares).where(eq(projectShares.projectId, project.id)).orderBy(asc(projectShares.createdAt)),
    project.productId ? first(db.select({ name: products.name, slug: products.slug }).from(products).where(eq(products.id, project.productId)).limit(1)) : undefined,
  ]);
  const person = (id: string | null) => people.find((p) => p.id === id) ?? null;

  // Each participant sees their own share; admins see the whole split.
  const visibleShares = relations.includes("admin") ? shares : shares.filter((s) => s.userId === actor.id);
  return {
    project,
    relations,
    events,
    shares: visibleShares,
    product: product ?? null,
    seller: person(project.sellerId),
    installer: person(project.installerId),
    technologist: person(project.technologistId),
    client: person(project.clientId),
  };
}

export type ProjectView = NonNullable<Awaited<ReturnType<typeof getProjectFor>>>;

/** Partners who may be given installation and AMC work. */
export async function listEligibleInstallers(now = new Date()) {
  const rows = await db
    .select({ id: users.id, name: users.name, city: users.city, region: partnerProfiles.region, status: partnerProfiles.status, mouSignedAt: partnerProfiles.mouSignedAt, licenceValidUntil: partnerProfiles.licenceValidUntil, partnerTypes: partnerProfiles.partnerTypes })
    .from(partnerProfiles)
    .innerJoin(users, eq(users.id, partnerProfiles.userId))
    .where(eq(partnerProfiles.status, "approved"))
    .orderBy(asc(users.name));
  return rows.filter((r) => eligibleForInstallation(r, now));
}

export async function listB2bPartners() {
  return db
    .select({ id: users.id, name: users.name, city: users.city })
    .from(partnerProfiles)
    .innerJoin(users, eq(users.id, partnerProfiles.userId))
    .where(and(eq(partnerProfiles.status, "approved"), sql`'b2b' = any(${partnerProfiles.partnerTypes})`))
    .orderBy(asc(users.name));
}

/* ------------------------------------------------------------ actions */

export type ActionInput = {
  sellerId?: string | null;
  installerId?: string | null;
  surveyDate?: string;
  note?: string | null;
  lines?: QuoteLine[];
  warrantyMonths?: number;
  amount?: number | null; // paise
  reference?: string;
  months?: number;
};

/** Performs one step of the flow after checking the actor's right to it. */
export async function performProjectAction(actor: Actor, projectId: string, action: ProjectAction, input: ActionInput, now = new Date()): Promise<Project> {
  if (!isUuid(projectId)) throw new UserFacingError("Project not found.");
  const rates = action === "record_advance" || action === "sign_off" ? await getRevenueRates() : DEFAULT_RATES;

  const result = await db.transaction(async (tx) => {
    const p = await first(tx.select().from(projects).where(eq(projects.id, projectId)).for("update").limit(1));
    if (!p) throw new UserFacingError("Project not found.");
    const relations = relationsFor(actor, p);
    const blocked = blockedReason(action, relations, p);
    if (blocked) throw new UserFacingError(blocked);

    let patch: Partial<typeof projects.$inferInsert> = {};
    let note = input.note ?? null;
    switch (action) {
      case "assign": {
        if (input.installerId) {
          const standing = await partnerStanding(tx, input.installerId);
          if (!standing || !eligibleForInstallation(standing, now)) {
            throw new UserFacingError("Only approved partners with a signed MoU and a current licence can be given installation work.");
          }
        }
        if (input.sellerId) {
          const standing = await partnerStanding(tx, input.sellerId);
          if (standing?.status !== "approved" || !standing.partnerTypes.includes("b2b")) throw new UserFacingError("Choose an approved B2B partner.");
        }
        if (p.signedOffAt) throw new UserFacingError("Partners cannot change after sign-off.");
        patch = { sellerId: input.sellerId ?? null, installerId: input.installerId ?? null };
        note = [input.installerId ? "installation partner set" : "installation partner cleared", input.sellerId ? "B2B partner set" : null].filter(Boolean).join(", ");
        break;
      }
      case "record_survey":
        if (!input.surveyDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.surveyDate)) throw new UserFacingError("Enter the survey date.");
        patch = { stage: "site_survey", surveyDate: input.surveyDate, surveyNotes: input.note || null };
        break;
      case "send_quote": {
        const lines = (input.lines ?? []).filter((l) => l.description.trim() && l.amount > 0);
        if (lines.length === 0) throw new UserFacingError("Add at least one priced line to the quotation.");
        const amount = lines.reduce((t, l) => t + l.amount, 0);
        patch = { stage: "quotation", quoteLines: lines, quoteAmount: amount, quoteNotes: input.note || null, warrantyMonths: input.warrantyMonths ?? 12, quoteSentAt: now, quoteAcceptedAt: null };
        note = `Quotation ${formatMoney(amount)}`;
        break;
      }
      case "accept_quote":
        patch = { quoteAcceptedAt: now };
        break;
      case "record_advance": {
        const amount = input.amount ?? advanceFor(p.quoteAmount!, rates.advanceBps);
        if (amount < 0 || amount > p.quoteAmount!) throw new UserFacingError("The advance cannot be more than the quotation.");
        if (!input.reference?.trim()) throw new UserFacingError("Enter the payment reference.");
        patch = { stage: "advance_paid", advanceAmount: amount, advanceReference: input.reference.trim(), advancePaidAt: now };
        note = `Advance ${formatMoney(amount)} received (${input.reference.trim()})`;
        break;
      }
      case "report_installed":
        if (!input.note?.trim()) throw new UserFacingError("Describe the work done, so the client can check it.");
        patch = { stage: "installation", installationNotes: input.note.trim(), installedAt: now };
        break;
      case "sign_off":
        patch = {
          stage: "signed_off",
          signedOffAt: now,
          signOffNote: input.note || null,
          warrantyUntil: isoDate(addMonths(now, p.warrantyMonths ?? 12)),
        };
        break;
      case "report_problem":
        if (!input.note?.trim()) throw new UserFacingError("Tell the installer what is wrong.");
        patch = { stage: "advance_paid", installedAt: null };
        break;
      case "record_balance":
        if (p.balancePaidAt) throw new UserFacingError("The balance is already recorded.");
        if (!input.reference?.trim()) throw new UserFacingError("Enter the payment reference.");
        patch = { balanceReference: input.reference.trim(), balancePaidAt: now };
        note = `Balance received (${input.reference.trim()})`;
        break;
      case "start_amc": {
        const months = input.months ?? 12;
        if (months < 1 || months > 60) throw new UserFacingError("AMC runs for 1 to 60 months.");
        const today = isoDate(now);
        const from = p.amcUntil && p.amcUntil > today ? new Date(`${p.amcUntil}T00:00:00Z`) : now;
        patch = { stage: "amc", amcAmount: input.amount ?? p.amcAmount ?? 0, amcUntil: isoDate(addMonths(from, months)) };
        note = `AMC to ${patch.amcUntil}${input.amount ? `, ${formatMoney(input.amount)}` : ""}`;
        break;
      }
      case "cancel":
        patch = { stage: "cancelled" };
        break;
    }

    const updated = await single(tx.update(projects).set(patch).where(eq(projects.id, p.id)).returning());
    await event(tx, p.id, actor.id, action, note);

    if (action === "sign_off") {
      const lines = splitSale(updated.quoteAmount!, rates, { technologist: Boolean(updated.technologistId), partner: Boolean(updated.sellerId) });
      for (const line of lines) {
        const userId = line.role === "technologist" ? updated.technologistId : line.role === "b2b_partner" ? updated.sellerId : line.role === "var" ? updated.installerId : null;
        let status: "due" | "on_hold" = "due";
        if (userId && (line.role === "b2b_partner" || line.role === "var")) {
          const standing = await partnerStanding(tx, userId);
          if (!standing || !licenceActive(standing, now)) status = "on_hold";
        }
        await tx.insert(projectShares).values({ projectId: updated.id, role: line.role, userId, rate: line.rate, amount: line.amount, status });
      }
    }
    await audit(tx, { actorId: actor.id, action: `project.${action}`, entityId: p.id, detail: note ?? undefined });
    return { before: p, after: updated };
  });

  await notifyFor(action, result.after);
  return result.after;
}

async function notifyFor(action: ProjectAction, p: Project): Promise<void> {
  const link = (who: "account" | "partner" | "admin") => `${config.appUrl}/${who}/projects/${p.id}`;
  const clientEmail = (await emailOf(p.clientId)) ?? p.contactEmail;
  switch (action) {
    case "assign":
      await notify(await emailOf(p.installerId), `Installation work: ${p.number}`, [`You have been assigned ${p.title} in ${p.city}.`, `Record the site survey at ${link("partner")}`]);
      break;
    case "send_quote":
      await notify(clientEmail, `Your quotation for ${p.number}`, [`Hi ${p.contactName},`, `Your quotation for ${p.title} is ready: ${formatMoney(p.quoteAmount ?? 0)}.`, `Review and accept it at ${link("account")}`]);
      break;
    case "accept_quote":
      await notify(config.supportEmail, `Quotation accepted: ${p.number}`, [`${p.contactName} accepted ${formatMoney(p.quoteAmount ?? 0)}. Collect the advance and record it at ${link("admin")}`]);
      break;
    case "record_advance":
      await notify(await emailOf(p.installerId), `Go ahead with installation: ${p.number}`, [`The advance for ${p.title} is received. Install and report the work at ${link("partner")}`]);
      break;
    case "report_installed":
      await notify(clientEmail, `Please check and sign off ${p.number}`, [`Hi ${p.contactName},`, `The installer reports ${p.title} is complete.`, `Check the work, then sign it off or report a problem at ${link("account")}`]);
      break;
    case "report_problem":
      await notify(await emailOf(p.installerId), `Client reported a problem: ${p.number}`, [`The client did not sign off ${p.title}. See their note at ${link("partner")}`]);
      break;
    case "sign_off":
      await notify(config.supportEmail, `Signed off: ${p.number}`, [`${p.contactName} signed off ${p.title}. Record the balance and pay the shares at ${link("admin")}`]);
      break;
    default:
      break;
  }
}

/* ------------------------------------------------------------ shares */

export async function markSharePaid(adminId: string, shareId: string, reference: string, now = new Date()): Promise<void> {
  if (!isUuid(shareId)) throw new UserFacingError("Share not found.");
  if (!reference.trim()) throw new UserFacingError("Enter the payment reference.");
  const updated = await db
    .update(projectShares)
    .set({ status: "paid", reference: reference.trim(), paidAt: now })
    .where(and(eq(projectShares.id, shareId), eq(projectShares.status, "due")))
    .returning();
  if (updated.length === 0) throw new UserFacingError("Only a share that is due can be marked paid.");
  await audit(db, { actorId: adminId, action: "project.share_paid", entityId: shareId, detail: reference.trim() });
}

export async function listSharesFor(userId: string) {
  return db
    .select({ share: projectShares, number: projects.number, title: projects.title, projectId: projects.id })
    .from(projectShares)
    .innerJoin(projects, eq(projects.id, projectShares.projectId))
    .where(eq(projectShares.userId, userId))
    .orderBy(desc(projectShares.createdAt));
}

/* ------------------------------------------------------------ partner standing */

export async function setPartnerTypes(adminId: string, partnerId: string, types: PartnerType[]): Promise<void> {
  if (types.length === 0) throw new UserFacingError("Choose at least one partner type.");
  const updated = await db.update(partnerProfiles).set({ partnerTypes: types }).where(eq(partnerProfiles.userId, partnerId)).returning();
  if (updated.length === 0) throw new UserFacingError("Partner not found.");
  await audit(db, { actorId: adminId, action: "partner.types_set", entityId: partnerId, detail: types.join(",") });
}

export async function recordMou(adminId: string, partnerId: string, reference: string, now = new Date()): Promise<void> {
  if (!reference.trim()) throw new UserFacingError("Enter the MoU reference (for example its number or file name).");
  const updated = await db.update(partnerProfiles).set({ mouSignedAt: now, mouReference: reference.trim() }).where(eq(partnerProfiles.userId, partnerId)).returning();
  if (updated.length === 0) throw new UserFacingError("Partner not found.");
  await audit(db, { actorId: adminId, action: "partner.mou_signed", entityId: partnerId, detail: reference.trim() });
}

/** Records a paid licence renewal, extends it a year and releases shares held while it had lapsed. */
export async function renewPartnerLicence(adminId: string, partnerId: string, reference: string, now = new Date()): Promise<string> {
  if (!reference.trim()) throw new UserFacingError("Enter the licence payment reference.");
  return db.transaction(async (tx) => {
    const profile = await first(tx.select().from(partnerProfiles).where(eq(partnerProfiles.userId, partnerId)).for("update").limit(1));
    if (!profile) throw new UserFacingError("Partner not found.");
    const until = renewedUntil(profile.licenceValidUntil, now);
    await tx.update(partnerProfiles).set({ licenceValidUntil: until }).where(eq(partnerProfiles.userId, partnerId));
    await tx.update(projectShares).set({ status: "due" }).where(and(eq(projectShares.userId, partnerId), eq(projectShares.status, "on_hold")));
    await audit(tx, { actorId: adminId, action: "partner.licence_renewed", entityId: partnerId, detail: `${reference.trim()} · to ${until}` });
    return until;
  });
}
