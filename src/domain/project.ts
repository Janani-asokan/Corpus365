/**
 * The Corpus365 project flow: one order tracked from enquiry to annual
 * maintenance, and how its value is shared once the client signs off.
 * Pure functions only, so the rules can be tested without a database.
 */
import { applyRate, type BasisPoints, type Minor } from "./money";

/** The solution areas Corpus365 covers. Slugs are stored; labels are shown. */
export const SOLUTION_AREAS = [
  { slug: "it-hardware", label: "IT hardware", blurb: "Computers, printers, POS and accessories." },
  { slug: "networking", label: "Networking", blurb: "Wi-Fi, servers, cabling and storage." },
  { slug: "security", label: "Security", blurb: "CCTV, access control and alarms." },
  { slug: "business-software", label: "Business software", blurb: "Billing, ERP, CRM and cloud subscriptions." },
  { slug: "home-building-automation", label: "Home and building automation", blurb: "Smart lighting, devices and building controls." },
  { slug: "audio-visual", label: "Audio-visual", blurb: "Home theatre and conference rooms." },
  { slug: "solar", label: "Solar systems", blurb: "Sizing, installation and monitoring." },
  { slug: "integration-iot", label: "Integration and IoT", blurb: "Connectors, custom setup and smart devices." },
] as const;
export type SolutionArea = (typeof SOLUTION_AREAS)[number]["slug"];
export const SOLUTION_AREA_SLUGS = SOLUTION_AREAS.map((a) => a.slug) as unknown as readonly [SolutionArea, ...SolutionArea[]];

export function solutionAreaLabel(slug: string): string {
  return SOLUTION_AREAS.find((a) => a.slug === slug)?.label ?? slug;
}

export const PROJECT_STAGES = [
  "enquiry",
  "site_survey",
  "quotation",
  "advance_paid",
  "installation",
  "signed_off",
  "amc",
  "cancelled",
] as const;
export type ProjectStage = (typeof PROJECT_STAGES)[number];

/** The seven steps shown to everyone, in order (cancelled is not a step). */
export const PROJECT_STEPS: { stage: Exclude<ProjectStage, "cancelled">; label: string; detail: string }[] = [
  { stage: "enquiry", label: "Enquiry", detail: "The client describes the site and what they need." },
  { stage: "site_survey", label: "Site survey", detail: "An MoU-signed partner visits and records the site." },
  { stage: "quotation", label: "Quotation", detail: "One priced quotation covering product, installation and support." },
  { stage: "advance_paid", label: "Advance payment", detail: "The client pays the advance through Corpus365." },
  { stage: "installation", label: "Installation", detail: "The partner installs and reports the work done." },
  { stage: "signed_off", label: "Client sign-off", detail: "The client confirms the work; the balance is settled." },
  { stage: "amc", label: "Warranty and AMC", detail: "Warranty and annual maintenance on orders billed through Corpus365." },
];

export const STAGE_LABEL: Record<ProjectStage, string> = {
  enquiry: "Enquiry",
  site_survey: "Site survey",
  quotation: "Quotation",
  advance_paid: "Advance paid",
  installation: "Installed, awaiting sign-off",
  signed_off: "Signed off",
  amc: "Warranty and AMC",
  cancelled: "Cancelled",
};

export function stepIndex(stage: ProjectStage): number {
  return PROJECT_STEPS.findIndex((s) => s.stage === stage);
}

/**
 * Every change a project can go through, the stage it must be in, and the
 * stage it moves to. Who may perform each is decided by `canPerform`.
 */
export const PROJECT_ACTIONS = {
  assign: { from: ["enquiry", "site_survey", "quotation", "advance_paid", "installation"], to: null },
  record_survey: { from: ["enquiry", "site_survey"], to: "site_survey" },
  send_quote: { from: ["site_survey", "quotation"], to: "quotation" },
  accept_quote: { from: ["quotation"], to: null },
  record_advance: { from: ["quotation"], to: "advance_paid" },
  report_installed: { from: ["advance_paid"], to: "installation" },
  sign_off: { from: ["installation"], to: "signed_off" },
  report_problem: { from: ["installation"], to: "advance_paid" },
  record_balance: { from: ["signed_off", "amc"], to: null },
  start_amc: { from: ["signed_off", "amc"], to: "amc" },
  cancel: { from: ["enquiry", "site_survey", "quotation"], to: "cancelled" },
} as const satisfies Record<string, { from: readonly ProjectStage[]; to: ProjectStage | null }>;
export type ProjectAction = keyof typeof PROJECT_ACTIONS;

/** How the acting user relates to the project. */
export type ProjectRelation = "admin" | "client" | "seller" | "installer" | "technologist" | "none";

const PERMITTED: Record<ProjectAction, readonly ProjectRelation[]> = {
  assign: ["admin"],
  record_survey: ["admin", "installer"],
  send_quote: ["admin", "installer"],
  accept_quote: ["client"],
  record_advance: ["admin"],
  report_installed: ["admin", "installer"],
  sign_off: ["client"],
  report_problem: ["client"],
  record_balance: ["admin"],
  start_amc: ["admin", "installer"],
  cancel: ["admin", "client"],
};

export interface ProjectFacts {
  stage: ProjectStage;
  installerId: string | null;
  quoteAmount: Minor | null;
  quoteAcceptedAt: Date | null;
}

/** Returns why the action is not allowed, or null when it is. */
export function blockedReason(action: ProjectAction, relations: readonly ProjectRelation[], project: ProjectFacts): string | null {
  if (!relations.some((r) => PERMITTED[action].includes(r))) return "You cannot do that on this project.";
  if (!(PROJECT_ACTIONS[action].from as readonly ProjectStage[]).includes(project.stage)) {
    return `This step is not available while the project is at "${STAGE_LABEL[project.stage]}".`;
  }
  if ((action === "record_survey" || action === "send_quote" || action === "report_installed") && !project.installerId) {
    return "Assign an MoU-signed installation partner first.";
  }
  if (action === "accept_quote" && project.quoteAcceptedAt) return "You have already accepted this quotation.";
  if (action === "record_advance" && (!project.quoteAmount || !project.quoteAcceptedAt)) {
    return "The client has to accept the quotation before the advance is recorded.";
  }
  // A changed quote needs the client's acceptance again, so it cannot change after acceptance.
  if (action === "send_quote" && project.quoteAcceptedAt) return "The client has accepted this quotation; it can no longer be changed.";
  return null;
}

export function canPerform(action: ProjectAction, relations: readonly ProjectRelation[], project: ProjectFacts): boolean {
  return blockedReason(action, relations, project) === null;
}

/* ------------------------------------------------------------------ */
/* Revenue sharing                                                     */
/* ------------------------------------------------------------------ */

export const SHARE_ROLES = ["technologist", "b2b_partner", "corpus365", "var"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];

export const SHARE_ROLE_LABEL: Record<ShareRole, string> = {
  technologist: "Technologist royalty",
  b2b_partner: "B2B partner share",
  corpus365: "Corpus365 commission",
  var: "VAR: hardware, installation and margin",
};

export interface RevenueRates {
  technologistBps: BasisPoints;
  partnerBps: BasisPoints;
  platformBps: BasisPoints;
  /** Share of the quotation collected as advance. */
  advanceBps: BasisPoints;
  /** Yearly partner licence fee, in paise. */
  licenceFee: Minor;
}

/** Working assumptions from the December 2026 business model; admins can change them. */
export const DEFAULT_RATES: RevenueRates = {
  technologistBps: 1000,
  partnerBps: 1500,
  platformBps: 1000,
  advanceBps: 5000,
  licenceFee: 1_000_000,
};

export function validateRates(rates: RevenueRates): string | null {
  const all = [rates.technologistBps, rates.partnerBps, rates.platformBps, rates.advanceBps];
  if (all.some((r) => !Number.isInteger(r) || r < 0 || r > 10_000)) return "Each rate must be between 0% and 100%.";
  if (rates.technologistBps + rates.partnerBps + rates.platformBps > 10_000) {
    return "Royalty, partner share and commission together cannot exceed 100% of the sale.";
  }
  if (!Number.isInteger(rates.licenceFee) || rates.licenceFee < 0) return "The licence fee cannot be negative.";
  return null;
}

export interface ShareLine {
  role: ShareRole;
  rate: BasisPoints | null;
  amount: Minor;
}

/**
 * Splits a sale. A Technologist royalty applies only when the project uses a
 * Technologist's listed solution, and a partner share only when a B2B partner
 * brought the client; otherwise that part stays with the VAR, who receives
 * whatever remains (hardware, installation and their margin). Lines always add
 * up to the sale exactly.
 */
export function splitSale(amount: Minor, rates: Pick<RevenueRates, "technologistBps" | "partnerBps" | "platformBps">, has: { technologist: boolean; partner: boolean }): ShareLine[] {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("A sale must be a positive amount.");
  const lines: ShareLine[] = [];
  if (has.technologist && rates.technologistBps > 0) lines.push({ role: "technologist", rate: rates.technologistBps, amount: applyRate(amount, rates.technologistBps) });
  if (has.partner && rates.partnerBps > 0) lines.push({ role: "b2b_partner", rate: rates.partnerBps, amount: applyRate(amount, rates.partnerBps) });
  if (rates.platformBps > 0) lines.push({ role: "corpus365", rate: rates.platformBps, amount: applyRate(amount, rates.platformBps) });
  const taken = lines.reduce((t, l) => t + l.amount, 0);
  lines.push({ role: "var", rate: null, amount: amount - taken });
  return lines;
}

export function advanceFor(amount: Minor, advanceBps: BasisPoints): Minor {
  return applyRate(amount, advanceBps);
}

/* ------------------------------------------------------------------ */
/* Partner MoU and licence                                             */
/* ------------------------------------------------------------------ */

export const PARTNER_TYPES = ["b2b", "var"] as const;
export type PartnerType = (typeof PARTNER_TYPES)[number];
export const PARTNER_TYPE_LABEL: Record<PartnerType, string> = { b2b: "B2B partner", var: "Value Added Reseller" };

export interface PartnerStanding {
  status: string;
  mouSignedAt: Date | null;
  licenceValidUntil: string | null; // YYYY-MM-DD
}

/** ISO date (YYYY-MM-DD) in UTC. */
export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function licenceActive(p: Pick<PartnerStanding, "licenceValidUntil">, now = new Date()): boolean {
  return Boolean(p.licenceValidUntil && p.licenceValidUntil >= isoDate(now));
}

/** Only approved, MoU-signed partners with a current licence are listed for installation and AMC. */
export function eligibleForInstallation(p: PartnerStanding, now = new Date()): boolean {
  return p.status === "approved" && Boolean(p.mouSignedAt) && licenceActive(p, now);
}

/** A renewal adds one year from the later of today and the current end date. */
export function renewedUntil(current: string | null, now = new Date()): string {
  const today = isoDate(now);
  const base = current && current > today ? current : today;
  const [y, m, d] = base.split("-").map(Number) as [number, number, number];
  const next = new Date(Date.UTC(y + 1, m - 1, d));
  // 29 Feb + 1 year rolls to 1 Mar; keep it on 28 Feb instead.
  if (next.getUTCMonth() !== m - 1) next.setUTCDate(0);
  return isoDate(next);
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + months);
  const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, last));
  return next;
}
