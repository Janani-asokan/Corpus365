import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb, db } from "@/server/db/client";
import { single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { setMailer } from "@/server/mail/mailer";
import { setPaymentGateway } from "@/server/payments";
import { TestPaymentGateway } from "@/server/payments/test-gateway";
import { registerDeveloper } from "@/server/services/developer.service";
import * as listings from "@/server/services/listing.service";
import { getProductBySlug, listProducts } from "@/server/services/catalog.service";
import { priceRetailLines, startTrial } from "@/server/services/order.service";
import { canReview, upsertReview, developerStats, recordView, createEnquiry } from "@/server/services/engagement.service";

const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])], "logo.png", { type: "image/png" });

const input = (over: Partial<listings.ListingInput> = {}): listings.ListingInput => ({
  name: "Clinic Desk",
  tagline: "Appointments and billing for small clinics.",
  description: "Clinic Desk helps small clinics book appointments, keep patient notes, send reminders and bill patients, all in one simple screen.",
  category: "healthcare",
  industries: ["healthcare"],
  features: ["Online booking", "Patient notes", "SMS reminders"],
  websiteUrl: "https://clinicdesk.example",
  documentationUrl: null,
  demoVideoUrl: null,
  supportEmail: "help@clinicdesk.example",
  supportUrl: null,
  systemRequirements: "Any modern browser",
  trialDays: 14,
  monthlyPrice: 99_900,
  yearlyPrice: 999_000,
  ...over,
});

let dev: t.User;
let otherDev: t.User;
let admin: t.User;

beforeAll(async () => {
  setMailer({ send: async () => {} });
  setPaymentGateway(new TestPaymentGateway());
  const base = { password: "Strong1234", phone: "+91 90000 00000", website: null, country: "India" };
  dev = await registerDeveloper({ ...base, name: "Dev One", email: "dev1@example.com", displayName: "Clinic Soft", supportEmail: "s@clinicsoft.example" });
  otherDev = await registerDeveloper({ ...base, name: "Dev Two", email: "dev2@example.com", displayName: "Other Soft", supportEmail: "s@other.example" });
  admin = await single(db.insert(t.users).values({ email: "admin@example.com", name: "Admin", role: "admin", passwordHash: "x" }).returning());
});

afterAll(async () => {
  setPaymentGateway(null);
  await closeDb();
});

describe("publishing workflow", () => {
  it("takes an app from draft to the public marketplace only through review", async () => {
    const draft = await listings.createListing(dev.id, input());
    expect(draft).toMatchObject({ listingStatus: "draft", developerId: dev.id, slug: "clinic-desk" });

    // Drafts are invisible and cannot be bought.
    expect(await getProductBySlug("clinic-desk")).toBeNull();
    const draftPlans = await db.select().from(t.plans).where(eq(t.plans.productId, draft.id));
    expect(draftPlans).toHaveLength(2);
    expect(await priceRetailLines([{ productId: draft.id, planId: draftPlans[0]!.id, quantity: 1 }])).toHaveLength(0);

    // Submission requires a logo and screenshots.
    await expect(listings.submitForReview(dev.id, draft.id)).rejects.toThrow(/Upload a logo/);
    await listings.setListingLogo(dev.id, draft.id, png());
    await listings.addScreenshot(dev.id, draft.id, png(), "Calendar");
    await listings.submitForReview(dev.id, draft.id);

    // While in review: no edits, and the developer cannot approve or publish.
    await expect(listings.updateListing(dev.id, draft.id, input({ name: "Sneaky" }))).rejects.toThrow(/under review/);
    await expect(listings.developerTransition(dev.id, draft.id, "published")).rejects.toThrow(/can't be moved/);

    await listings.reviewListing({ adminId: admin.id, productId: draft.id, decision: "approved", note: null });
    expect(await getProductBySlug("clinic-desk")).toBeNull(); // approved ≠ published

    await listings.developerTransition(dev.id, draft.id, "published");
    const live = await getProductBySlug("clinic-desk");
    expect(live?.publisher).toMatchObject({ name: "Clinic Soft", firstParty: false });
    expect((await listProducts({ category: "healthcare" })).map((p) => p.slug)).toContain("clinic-desk");
    expect(await priceRetailLines([{ productId: draft.id, planId: draftPlans[0]!.id, quantity: 1 }])).toHaveLength(1);

    // Suspension removes it from public view and from sale.
    await listings.reviewListing({ adminId: admin.id, productId: draft.id, decision: "suspended", note: "Policy check" });
    expect(await getProductBySlug("clinic-desk")).toBeNull();
    expect(await priceRetailLines([{ productId: draft.id, planId: draftPlans[0]!.id, quantity: 1 }])).toHaveLength(0);
  });

  it("requires a reason to reject and lets the publisher resubmit", async () => {
    const app = await listings.createListing(dev.id, input({ name: "Rejectable App" }));
    await listings.setListingLogo(dev.id, app.id, png());
    await listings.addScreenshot(dev.id, app.id, png(), null);
    await listings.submitForReview(dev.id, app.id);
    await expect(listings.reviewListing({ adminId: admin.id, productId: app.id, decision: "rejected", note: null })).rejects.toThrow(/reason/);
    await listings.reviewListing({ adminId: admin.id, productId: app.id, decision: "rejected", note: "Add real screenshots" });
    const rejected = await single(db.select().from(t.products).where(eq(t.products.id, app.id)));
    expect(rejected).toMatchObject({ listingStatus: "rejected", reviewNote: "Add real screenshots" });
    await listings.updateListing(dev.id, app.id, input({ name: "Rejectable App" }));
    await listings.submitForReview(dev.id, app.id);
  });

  it("never lets one publisher touch another publisher's app", async () => {
    const app = await listings.createListing(dev.id, input({ name: "Private App" }));
    await expect(listings.updateListing(otherDev.id, app.id, input())).rejects.toThrow(/not found/);
    await expect(listings.setListingLogo(otherDev.id, app.id, png())).rejects.toThrow(/not found/);
    await expect(listings.submitForReview(otherDev.id, app.id)).rejects.toThrow(/not found/);
    expect(await listings.getListingForEditor(otherDev, app.id)).toBeNull();
    expect(await listings.getListingForEditor(admin, app.id)).not.toBeNull();
  });

  it("refuses disguised uploads", async () => {
    const app = await listings.createListing(dev.id, input({ name: "Upload Test" }));
    const svg = new File([new TextEncoder().encode("<svg onload=alert(1)>")], "logo.png", { type: "image/png" });
    await expect(listings.setListingLogo(dev.id, app.id, svg)).rejects.toThrow(/PNG, JPEG or WebP/);
  });
});

describe("engagement", () => {
  it("only accepts reviews from customers who have used the app, and feeds publisher analytics", async () => {
    const app = await listings.createListing(dev.id, input({ name: "Review Target" }));
    await listings.setListingLogo(dev.id, app.id, png());
    await listings.addScreenshot(dev.id, app.id, png(), null);
    await listings.submitForReview(dev.id, app.id);
    await listings.reviewListing({ adminId: admin.id, productId: app.id, decision: "approved", note: null });
    await listings.developerTransition(dev.id, app.id, "published");

    const customer = await single(db.insert(t.users).values({ email: "c@example.com", name: "Cust", role: "client", passwordHash: "x", companyName: "Clinic A" }).returning());
    expect(await canReview(customer.id, app.id)).toBe(false);
    await expect(upsertReview({ userId: customer.id, productId: app.id, rating: 5, title: "Great", body: "Really helpful for us." })).rejects.toThrow(/used this application/);

    await startTrial({ userId: customer.id, productId: app.id });
    await upsertReview({ userId: customer.id, productId: app.id, rating: 4, title: "Good", body: "Solid scheduling and billing." });
    expect((await getProductBySlug("review-target"))?.rating).toEqual({ average: 4, count: 1 });

    await recordView(app.id);
    await recordView(app.id);
    await createEnquiry({ productId: app.id, userId: null, name: "Prospect", email: "p@example.com", company: null, phone: null, message: "Do you support multiple branches?" });
    const stats = await developerStats(dev.id);
    expect(stats.views.total).toBe(2);
    expect(stats.enquiries).toBe(1);
    expect(stats.trials).toBe(1);
  });
});

describe("plan prices in the editor", () => {
  it("clearing a price retires that plan (kept for its customers); setting it again puts it back on sale", async () => {
    const draft = await listings.createListing(dev.id, input({ name: "Plan Switcher" }));
    const plansOf = () => db.select().from(t.plans).where(eq(t.plans.productId, draft.id));
    const monthly = (await plansOf()).find((p) => p.interval === "month")!;
    const buyer = await single(db.insert(t.users).values({ email: "plan-buyer@example.com", name: "B", role: "client", passwordHash: "x" }).returning());
    await db.insert(t.subscriptions).values({ userId: buyer.id, productId: draft.id, planId: monthly.id, status: "active", licenseKey: "LIC-PLAN-1", currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + 864e5) });

    await listings.updateListing(dev.id, draft.id, input({ name: "Plan Switcher", monthlyPrice: null }));
    expect((await plansOf()).find((p) => p.id === monthly.id)?.archivedAt).toBeInstanceOf(Date);
    expect((await listings.getListingForEditor(dev, draft.id))!.plans.map((p) => p.interval)).toEqual(["year"]);

    await listings.updateListing(dev.id, draft.id, input({ name: "Plan Switcher", monthlyPrice: 89_900 }));
    expect((await plansOf()).find((p) => p.id === monthly.id)).toMatchObject({ archivedAt: null, price: 89_900 });
  });
});
