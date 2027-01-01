import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb, db } from "@/server/db/client";
import { single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import {
  DEFAULT_RATES,
  addMonths,
  blockedReason,
  eligibleForInstallation,
  renewedUntil,
  splitSale,
  validateRates,
} from "@/domain/project";
import {
  createProject,
  getProjectFor,
  listProjectsFor,
  markSharePaid,
  performProjectAction,
  recordMou,
  renewPartnerLicence,
  type Actor,
} from "@/server/services/project.service";

afterAll(async () => closeDb());

const lakh = 10_000_000; // ₹1,00,000 in paise

describe("revenue split", () => {
  it("matches the business model's worked example and always adds up", () => {
    const lines = splitSale(lakh, DEFAULT_RATES, { technologist: true, partner: true });
    expect(Object.fromEntries(lines.map((l) => [l.role, l.amount]))).toEqual({
      technologist: 1_000_000,
      b2b_partner: 1_500_000,
      corpus365: 1_000_000,
      var: 6_500_000,
    });
    for (const has of [{ technologist: false, partner: false }, { technologist: true, partner: false }]) {
      const split = splitSale(123_457, DEFAULT_RATES, has);
      expect(split.reduce((s, l) => s + l.amount, 0)).toBe(123_457);
    }
    // Without a Technologist or a B2B partner, that part stays with the VAR.
    expect(splitSale(lakh, DEFAULT_RATES, { technologist: false, partner: false }).map((l) => l.role)).toEqual(["corpus365", "var"]);
  });

  it("rejects rates that do not make sense", () => {
    expect(validateRates(DEFAULT_RATES)).toBeNull();
    expect(validateRates({ ...DEFAULT_RATES, partnerBps: 9000 })).toMatch(/cannot exceed/);
    expect(validateRates({ ...DEFAULT_RATES, platformBps: -1 })).toMatch(/between/);
  });
});

describe("partner standing", () => {
  const now = new Date("2027-01-01T10:00:00Z");
  it("lists only approved, MoU-signed partners with a current licence", () => {
    const ok = { status: "approved", mouSignedAt: now, licenceValidUntil: "2027-06-30" };
    expect(eligibleForInstallation(ok, now)).toBe(true);
    expect(eligibleForInstallation({ ...ok, mouSignedAt: null }, now)).toBe(false);
    expect(eligibleForInstallation({ ...ok, licenceValidUntil: "2026-12-31" }, now)).toBe(false);
    expect(eligibleForInstallation({ ...ok, status: "suspended" }, now)).toBe(false);
  });
  it("renews a year from the later of today and the current end", () => {
    expect(renewedUntil(null, now)).toBe("2028-01-01");
    expect(renewedUntil("2027-03-10", now)).toBe("2028-03-10");
    expect(renewedUntil("2026-05-01", now)).toBe("2028-01-01");
    expect(renewedUntil("2028-02-29", now)).toBe("2029-02-28");
    expect(addMonths(new Date("2027-01-31T00:00:00Z"), 1).toISOString().slice(0, 10)).toBe("2027-02-28");
  });
  it("lets each participant do only their own steps", () => {
    const facts = { stage: "quotation" as const, installerId: "x", quoteAmount: lakh, quoteAcceptedAt: null };
    expect(blockedReason("accept_quote", ["client"], facts)).toBeNull();
    expect(blockedReason("accept_quote", ["installer"], facts)).toMatch(/cannot/);
    expect(blockedReason("record_advance", ["admin"], facts)).toMatch(/accept/);
    expect(blockedReason("sign_off", ["client"], facts)).toMatch(/not available/);
  });
});

const makeUser = (email: string, role: t.User["role"]) =>
  single(db.insert(t.users).values({ email, name: email.split("@")[0]!, role, passwordHash: "x", phone: "9000000000", city: "Bengaluru" }).returning());

async function makePartner(email: string, types: string[], code: string) {
  const user = await makeUser(email, "partner");
  await db.insert(t.partnerProfiles).values({ userId: user.id, code, status: "approved", approvedAt: new Date(), profession: "IT dealer", region: "Karnataka", partnerTypes: types, agreementAcceptedAt: new Date() });
  return user;
}
const actor = (u: t.User): Actor => ({ id: u.id, role: u.role, email: u.email, name: u.name });

describe("project flow", () => {
  it("runs one order from enquiry to AMC and shares the value at sign-off", async () => {
    const admin = actor(await makeUser("prj-admin@example.com", "admin"));
    const client = actor(await makeUser("prj-client@example.com", "client"));
    const stranger = actor(await makeUser("prj-stranger@example.com", "client"));
    const seller = actor(await makePartner("prj-seller@example.com", ["b2b"], "PRJSELL1"));
    const installer = actor(await makePartner("prj-var@example.com", ["var"], "PRJVAR01"));

    // A B2B partner opens the project for a client by email; it joins the client's account.
    const project = await createProject(seller, {
      title: "Smart lighting for office",
      area: "home-building-automation",
      description: "12 rooms, app control",
      siteAddress: "1 MG Road",
      city: "Bengaluru",
      contactName: "Client Co",
      contactEmail: "PRJ-CLIENT@example.com",
      contactPhone: "9000000001",
    });
    expect(project.number).toMatch(/^PRJ-\d{6}$/);
    expect(project.sellerId).toBe(seller.id);
    expect(project.clientId).toBe(client.id);
    expect((await listProjectsFor(client)).map((r) => r.project.id)).toContain(project.id);
    expect(await getProjectFor(stranger, project.id)).toBeNull();

    // Only an MoU-signed partner with a current licence can be given the work.
    await expect(performProjectAction(admin, project.id, "assign", { installerId: installer.id, sellerId: seller.id })).rejects.toThrow(/MoU/);
    await recordMou(admin.id, installer.id, "MOU-2027-001");
    await renewPartnerLicence(admin.id, installer.id, "LIC-1");
    await performProjectAction(admin, project.id, "assign", { installerId: installer.id, sellerId: seller.id });

    await expect(performProjectAction(client, project.id, "record_survey", { surveyDate: "2027-01-05" })).rejects.toThrow(/cannot/);
    await performProjectAction(installer, project.id, "record_survey", { surveyDate: "2027-01-05", note: "Wiring ok" });
    await performProjectAction(installer, project.id, "send_quote", {
      lines: [{ description: "Switches and hub", amount: 7_000_000 }, { description: "Installation", amount: 3_000_000 }],
      warrantyMonths: 12,
    });
    await expect(performProjectAction(admin, project.id, "record_advance", { reference: "UTR1" })).rejects.toThrow(/accept/);
    await performProjectAction(client, project.id, "accept_quote", {});
    const advanced = await performProjectAction(admin, project.id, "record_advance", { reference: "UTR1" });
    expect(advanced.advanceAmount).toBe(lakh / 2);

    await performProjectAction(installer, project.id, "report_installed", { note: "All rooms done" });
    await performProjectAction(client, project.id, "report_problem", { note: "Room 3 switch loose" });
    await performProjectAction(installer, project.id, "report_installed", { note: "Fixed room 3" });

    // The B2B partner's licence has lapsed, so their share is held until they renew.
    const signed = await performProjectAction(client, project.id, "sign_off", { note: "Looks good" }, new Date("2027-01-20T10:00:00Z"));
    expect(signed.stage).toBe("signed_off");
    expect(signed.warrantyUntil).toBe("2028-01-20");

    const shares = await db.select().from(t.projectShares).where(eq(t.projectShares.projectId, project.id));
    expect(shares.reduce((s, x) => s + x.amount, 0)).toBe(lakh);
    const byRole = Object.fromEntries(shares.map((s) => [s.role, s]));
    expect(byRole.b2b_partner).toMatchObject({ userId: seller.id, amount: 1_500_000, status: "on_hold" });
    expect(byRole.var).toMatchObject({ userId: installer.id, amount: 7_500_000, status: "due" });
    expect(byRole.corpus365).toMatchObject({ userId: null, amount: 1_000_000 });
    expect(byRole.technologist).toBeUndefined();

    // Each participant sees only their own share; the client sees none.
    expect((await getProjectFor(seller, project.id))!.shares.map((s) => s.role)).toEqual(["b2b_partner"]);
    expect((await getProjectFor(client, project.id))!.shares).toHaveLength(0);

    await expect(markSharePaid(admin.id, byRole.b2b_partner!.id, "NEFT9")).rejects.toThrow(/due/);
    await renewPartnerLicence(admin.id, seller.id, "LIC-2");
    await markSharePaid(admin.id, byRole.b2b_partner!.id, "NEFT9");

    await performProjectAction(admin, project.id, "record_balance", { reference: "UTR2" });
    const amc = await performProjectAction(installer, project.id, "start_amc", { amount: 500_000, months: 12 }, new Date("2027-01-21T10:00:00Z"));
    expect(amc).toMatchObject({ stage: "amc", amcUntil: "2028-01-21", amcAmount: 500_000 });

    const view = await getProjectFor(admin, project.id);
    expect(view!.events.map((e) => e.event.action)).toEqual([
      "created", "assign", "record_survey", "send_quote", "accept_quote", "record_advance",
      "report_installed", "report_problem", "report_installed", "sign_off", "record_balance", "start_amc",
    ]);
  });

  it("does not let a client edit a quotation they accepted, or cancel after the advance", async () => {
    const admin = actor(await makeUser("prj2-admin@example.com", "admin"));
    const client = actor(await makeUser("prj2-client@example.com", "client"));
    const installer = actor(await makePartner("prj2-var@example.com", ["var", "b2b"], "PRJVAR02"));
    await recordMou(admin.id, installer.id, "MOU-2");
    await renewPartnerLicence(admin.id, installer.id, "LIC-3");
    const project = await createProject(client, {
      title: "CCTV", area: "security", description: "8 cameras", siteAddress: "Shop 4", city: "Mysuru",
      contactName: "x", contactEmail: "ignored@example.com", contactPhone: "9000000002",
    });
    expect(project.contactEmail).toBe("prj2-client@example.com");
    await performProjectAction(admin, project.id, "assign", { installerId: installer.id });
    await performProjectAction(installer, project.id, "record_survey", { surveyDate: "2027-01-05" });
    await performProjectAction(installer, project.id, "send_quote", { lines: [{ description: "Kit", amount: 100_000 }] });
    await performProjectAction(client, project.id, "accept_quote", {});
    await expect(performProjectAction(installer, project.id, "send_quote", { lines: [{ description: "Kit", amount: 900_000 }] })).rejects.toThrow(/accepted/);
    await performProjectAction(admin, project.id, "record_advance", { reference: "UTR", amount: 50_000 });
    await expect(performProjectAction(client, project.id, "cancel", {})).rejects.toThrow(/not available/);
  });
});
