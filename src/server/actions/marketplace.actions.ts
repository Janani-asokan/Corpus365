"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, requireUser } from "@/server/auth/guards";
import { rateLimit } from "@/server/auth/rate-limit";
import * as engagement from "@/server/services/engagement.service";
import { enquirySchema, fieldErrorsOf, formToObject, reviewSchema, supportSchema, type ActionState } from "@/lib/validation";
import { attempt, clientIp } from "./helpers";

export async function enquiryAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = enquirySchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const limit = rateLimit(`enquiry:${await clientIp()}`, 5, 60 * 60_000);
  if (!limit.allowed) return { ok: false, message: "You've sent several enquiries recently. Please try again later." };
  const user = await getCurrentUser();
  return attempt(
    () => engagement.createEnquiry({ ...parsed.data, company: parsed.data.company ?? null, userId: user?.id ?? null }),
    "Sent. The publisher will reply to your email address.",
  );
}

export async function toggleSaveAction(form: FormData): Promise<void> {
  const slug = String(form.get("slug") ?? "");
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/marketplace/${slug}`)}`);
  await engagement.toggleSaved(user.id, String(form.get("productId") ?? ""));
  revalidatePath(`/marketplace/${slug}`);
  revalidatePath("/account/saved");
}

export async function reviewAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["client"]);
  const parsed = reviewSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const result = await attempt(() => engagement.upsertReview({ userId: user.id, ...parsed.data }), "Thanks, your review is published.");
  revalidatePath("/marketplace", "layout");
  return result;
}

export async function supportRequestAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["client"]);
  const parsed = supportSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const result = await attempt(
    () => engagement.createSupportRequest({ userId: user.id, productId: parsed.data.productId ?? null, subject: parsed.data.subject, message: parsed.data.message }),
    "Request sent. You'll get a reply by email and here.",
  );
  revalidatePath("/account/support");
  return result;
}

export async function closeSupportAction(form: FormData): Promise<void> {
  const user = await requireUser();
  await engagement.closeSupportRequest(user.id, String(form.get("requestId") ?? ""));
  revalidatePath("/account/support");
  revalidatePath("/support-hub");
}
