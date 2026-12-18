"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { reviewPartner } from "@/server/services/partner.service";
import { setFeatured, setProductStatus } from "@/server/services/catalog.service";
import { reviewListing } from "@/server/services/listing.service";
import { setDeveloperVerified } from "@/server/services/developer.service";
import { setReviewHidden } from "@/server/services/engagement.service";
import { processDueRenewals } from "@/server/services/billing.service";
import { generatePayouts, markPayoutPaid } from "@/server/services/payout.service";
import { setQuoteStatus } from "@/server/services/quote.service";
import { audit } from "@/server/services/audit.service";
import { db } from "@/server/db/client";
import { PRODUCT_STATUSES, QUOTE_STATUSES } from "@/domain/constants";
import { formatMoney } from "@/domain/money";
import { email as emailField, fieldErrorsOf, formToObject, password as passwordField, type ActionState } from "@/lib/validation";
import { createAdmin } from "@/server/services/admin-users.service";
import { attempt } from "./helpers";

const requireAdmin = () => requireUser(["admin"]);

const reviewSchema = z.object({
  partnerId: z.string().min(1),
  decision: z.enum(["approved", "rejected", "suspended"]),
  note: z.string().trim().max(500).optional(),
});

export async function reviewPartnerAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = reviewSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: "Invalid request." };

  const result = await attempt(
    () => reviewPartner({ adminId: admin.id, ...parsed.data, note: parsed.data.note || null }),
    `Partner ${parsed.data.decision}.`,
  );
  revalidatePath("/admin", "layout");
  return result;
}

export async function setProductStatusAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ productId: z.string().min(1), status: z.enum(PRODUCT_STATUSES) })
    .safeParse(formToObject(form));
  if (!parsed.success) return;
  await setProductStatus(parsed.data.productId, parsed.data.status);
  await audit(db, { actorId: admin.id, action: "product.status", entityId: parsed.data.productId, detail: parsed.data.status });
  revalidatePath("/", "layout");
}

export async function runRenewalsAction(_prev: ActionState): Promise<ActionState> {
  const admin = await requireAdmin();
  let summary = "";
  const r = await attempt(async () => {
    const result = await processDueRenewals();
    await audit(db, { actorId: admin.id, action: "renewals.run", detail: JSON.stringify(result) });
    summary =
      `Renewed ${result.renewed}, payment links sent ${result.linksSent}, lapsed after grace ${result.lapsed}, ` +
      `cancelled ${result.cancelled}, trials ended ${result.trialsEnded}, failed ${result.failed}.`;
  });
  revalidatePath("/admin", "layout");
  return r.ok ? { ok: true, message: summary } : r;
}

export async function generatePayoutsAction(_prev: ActionState): Promise<ActionState> {
  const admin = await requireAdmin();
  const { created, total } = await generatePayouts(admin.id);
  revalidatePath("/admin/payouts");
  if (created === 0) return { ok: true, message: "No cleared commissions to pay out right now." };
  return {
    ok: true,
    message: `Created ${created} payout${created === 1 ? "" : "s"} totalling ${formatMoney(total)}. Mark each as paid once transferred.`,
  };
}

export async function markPayoutPaidAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ payoutId: z.string().min(1), reference: z.string().trim().min(3, "Enter the bank/UPI reference.").max(80) })
    .safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid request." };

  const result = await attempt(() => markPayoutPaid(admin.id, parsed.data.payoutId, parsed.data.reference), "Payout marked as paid.");
  revalidatePath("/admin/payouts");
  return result;
}

export async function setQuoteStatusAction(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z.object({ quoteId: z.string().min(1), status: z.enum(QUOTE_STATUSES) }).safeParse(formToObject(form));
  if (!parsed.success) return;
  await setQuoteStatus(parsed.data.quoteId, parsed.data.status);
  revalidatePath("/admin/quotes");
}

const listingReviewSchema = z.object({
  productId: z.string().min(1),
  decision: z.enum(["approved", "rejected", "suspended"]),
  note: z.string().trim().max(2000).optional(),
});

export async function reviewListingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = listingReviewSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: "Invalid request." };
  const result = await attempt(
    () => reviewListing({ adminId: admin.id, productId: parsed.data.productId, decision: parsed.data.decision, note: parsed.data.note || null }),
    `Application ${parsed.data.decision}. The publisher has been emailed.`,
  );
  revalidatePath("/admin", "layout");
  revalidatePath("/marketplace");
  return result;
}

export async function setDeveloperVerifiedAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setDeveloperVerified(admin.id, String(form.get("developerId") ?? ""), form.get("verified") === "true");
  revalidatePath("/admin/developers");
}

export async function setFeaturedAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const productId = String(form.get("productId") ?? "");
  const featured = form.get("featured") === "true";
  await setFeatured(productId, featured);
  await audit(db, { actorId: admin.id, action: featured ? "product.featured" : "product.unfeatured", entityId: productId });
  revalidatePath("/", "layout");
}

export async function setReviewHiddenAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const reviewId = String(form.get("reviewId") ?? "");
  const hidden = form.get("hidden") === "true";
  await setReviewHidden(reviewId, hidden);
  await audit(db, { actorId: admin.id, action: hidden ? "review.hidden" : "review.shown", entityId: reviewId });
  revalidatePath("/", "layout");
}

const newAdminSchema = z.object({ name: z.string().trim().min(2, "Enter a name.").max(80), email: emailField, password: passwordField });

export async function createAdminAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = newAdminSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const result = await attempt(() => createAdmin(admin.id, parsed.data), `Admin account created for ${parsed.data.email}. They can sign in now with that email and password, or with Google using the same email.`);
  if (result.ok) revalidatePath("/admin/users");
  return result;
}
