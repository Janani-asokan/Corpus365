import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb, db } from "@/server/db/client";
import { single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { setMailer } from "@/server/mail/mailer";
import { getProductBySlug, startingPrice } from "@/server/services/catalog.service";
import { checkout, createRenewalOrder, priceRetailLines } from "@/server/services/order.service";
import { addDays } from "@/domain/pricing";
import { rupees } from "@/domain/money";

/*
 * A listing whose app is now sold on the publisher's own site (the HR listing, which sends buyers to
 * corpus360lite.com): its plans are retired, not deleted. They stop being shown and sold, and the
 * subscriptions already on them still renew.
 */
let product: t.Product;
let monthly: t.Plan;
let client: t.User;

beforeAll(async () => {
  setMailer({ send: async () => {} });
  product = await single(
    db.insert(t.products).values({ slug: "hr-moved", name: "HR", type: "app", category: "human-resources", tagline: "t", description: "d", features: [], worksWith: [], status: "live", icon: "users", websiteUrl: "https://corpus360lite.com" }).returning(),
  );
  monthly = await single(db.insert(t.plans).values({ productId: product.id, name: "Monthly", interval: "month", price: rupees(999) }).returning());
  client = await single(db.insert(t.users).values({ email: "hr-client@example.com", name: "Client", role: "client", passwordHash: "x" }).returning());
});

afterAll(async () => {
  await closeDb();
});

describe("retired plans", () => {
  it("are hidden from the listing and can't be bought, while existing subscriptions still renew", async () => {
    // A customer subscribed while the plan was on sale.
    const now = new Date();
    const sub = await single(
      db.insert(t.subscriptions).values({ userId: client.id, productId: product.id, planId: monthly.id, status: "active", licenseKey: "LIC-HR-1", currentPeriodStart: addDays(now, -25), currentPeriodEnd: addDays(now, 5) }).returning(),
    );
    expect((await getProductBySlug("hr-moved"))!.plans).toHaveLength(1);

    await db.update(t.plans).set({ archivedAt: now }).where(eq(t.plans.id, monthly.id));

    const listing = (await getProductBySlug("hr-moved"))!;
    expect(listing.plans).toHaveLength(0);
    expect(startingPrice(listing)).toBeNull();
    expect(listing.websiteUrl).toBe("https://corpus360lite.com");
    expect(await priceRetailLines([{ productId: product.id, planId: monthly.id, quantity: 1 }])).toEqual([]);
    const buyer = await single(db.insert(t.users).values({ email: "hr-new@example.com", name: "New", role: "client", passwordHash: "x" }).returning());
    await expect(checkout({ buyer, lines: [{ productId: product.id, planId: monthly.id, quantity: 1 }], billing: { billingName: "New" } })).rejects.toThrow(/no longer available/);

    const renewal = await createRenewalOrder(sub.id, now, client.id);
    expect(renewal.description).toMatch(/Monthly renewal/);
    expect(renewal.order.total).toBeGreaterThan(0);
  });
});
