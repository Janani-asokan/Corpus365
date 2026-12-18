"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { createSession } from "@/server/auth/session";
import { afterSignIn } from "@/server/auth/after-sign-in";
import { registerDeveloper, updateDeveloperProfile } from "@/server/services/developer.service";
import * as listings from "@/server/services/listing.service";
import { respondToSupport, setEnquiryStatus } from "@/server/services/engagement.service";
import { ENQUIRY_STATUSES } from "@/domain/constants";
import {
  developerProfileSchema,
  developerSignupSchema,
  fieldErrorsOf,
  formToObject,
  formToObjectWithLists,
  listingSchema,
  releaseSchema,
  type ActionState,
} from "@/lib/validation";
import { attempt } from "./helpers";

const requireDeveloper = () => requireUser(["developer"]);

export async function developerSignupAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = developerSignupSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const { agreement: _agreement, ...input } = parsed.data;

  let userId = "";
  const result = await attempt(async () => {
    userId = (await registerDeveloper(input)).id;
  });
  if (!result.ok) return result;
  await createSession(userId, "signup");
  redirect(await afterSignIn({ id: userId, emailVerifiedAt: null }, "/developer?welcome=1"));
}

export async function saveListingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const developer = await requireDeveloper();
  const parsed = listingSchema.safeParse(formToObjectWithLists(form, ["industries"]));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const { id, ...input } = parsed.data;

  let productId = id ?? "";
  const result = await attempt(async () => {
    if (id) await listings.updateListing(developer.id, id, input);
    else productId = (await listings.createListing(developer.id, input)).id;
  });
  if (!result.ok) return result;
  revalidatePath("/developer", "layout");
  if (!id) redirect(`/developer/apps/${productId}?created=1`);
  return { ok: true, message: "Saved." };
}

const idSchema = z.object({ productId: z.string().min(1) });

export async function uploadLogoAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const developer = await requireDeveloper();
  const { productId } = idSchema.parse(formToObject(form));
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Choose an image." };
  const result = await attempt(() => listings.setListingLogo(developer.id, productId, file), "Logo updated.");
  revalidatePath(`/developer/apps/${productId}`);
  return result;
}

export async function uploadScreenshotAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const developer = await requireDeveloper();
  const { productId } = idSchema.parse(formToObject(form));
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Choose an image." };
  const caption = String(form.get("caption") ?? "").trim().slice(0, 140) || null;
  const result = await attempt(() => listings.addScreenshot(developer.id, productId, file, caption), "Screenshot added.");
  revalidatePath(`/developer/apps/${productId}`);
  return result;
}

export async function uploadDocumentationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const developer = await requireDeveloper();
  const { productId } = idSchema.parse(formToObject(form));
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Choose a PDF." };
  const result = await attempt(() => listings.setListingDocumentation(developer.id, productId, file), "Documentation uploaded.");
  revalidatePath(`/developer/apps/${productId}`);
  return result;
}

export async function removeScreenshotAction(form: FormData): Promise<void> {
  const developer = await requireDeveloper();
  const productId = String(form.get("productId") ?? "");
  await listings.removeScreenshot(developer.id, productId, String(form.get("screenshotId") ?? ""));
  revalidatePath(`/developer/apps/${productId}`);
}

const workflowSchema = z.object({ productId: z.string().min(1), to: z.enum(["in_review", "draft", "published", "approved"]) });

export async function listingWorkflowAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const developer = await requireDeveloper();
  const parsed = workflowSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: "Invalid request." };
  const { productId, to } = parsed.data;
  const messages = {
    in_review: "Submitted for review. We'll email you when there's a decision.",
    draft: "Moved back to draft.",
    published: "Published. Your application is now live in the marketplace.",
    approved: "Unpublished. It's hidden from the marketplace but stays approved.",
  } as const;
  const result = await attempt(
    () => (to === "in_review" ? listings.submitForReview(developer.id, productId) : listings.developerTransition(developer.id, productId, to)),
    messages[to],
  );
  revalidatePath("/developer", "layout");
  revalidatePath("/marketplace");
  return result;
}

export async function addReleaseAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const developer = await requireDeveloper();
  const parsed = releaseSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const result = await attempt(() => listings.addRelease(developer.id, parsed.data.productId, parsed.data.version, parsed.data.notes), "Release notes published.");
  revalidatePath(`/developer/apps/${parsed.data.productId}`);
  return result;
}

export async function updateDeveloperProfileAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const developer = await requireDeveloper();
  const parsed = developerProfileSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const result = await attempt(() => updateDeveloperProfile(developer.id, parsed.data), "Profile saved.");
  revalidatePath("/developer", "layout");
  return result;
}

export async function setEnquiryStatusAction(form: FormData): Promise<void> {
  const developer = await requireDeveloper();
  const parsed = z.object({ enquiryId: z.string().min(1), status: z.enum(ENQUIRY_STATUSES) }).safeParse(formToObject(form));
  if (!parsed.success) return;
  await setEnquiryStatus(developer.id, parsed.data.enquiryId, parsed.data.status);
  revalidatePath("/developer/interest");
}

/** Publishers answer support requests about their apps; admins answer any. */
export async function respondSupportAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requireUser(["developer", "admin"]);
  const parsed = z
    .object({ requestId: z.string().min(1), response: z.string().trim().min(5, "Write a reply.").max(4000) })
    .safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid request." };
  const result = await attempt(() => respondToSupport(viewer, parsed.data.requestId, parsed.data.response), "Reply sent to the customer.");
  revalidatePath("/developer/interest");
  revalidatePath("/admin/support");
  return result;
}
