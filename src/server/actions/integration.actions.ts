"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { getIntegration, removeIntegration, saveIntegration, type EmailSettings, type SmsSettings, type WhatsAppSettings } from "@/server/integrations/settings";
import { sendWith as sendEmailWith } from "@/server/mail/mailer";
import { sendWith as sendSmsWith } from "@/server/sms/sms";
import { sendWith as sendWhatsAppWith } from "@/server/whatsapp/whatsapp";
import { audit } from "@/server/services/audit.service";
import { db } from "@/server/db/client";
import { normalizePhone } from "@/lib/phone";
import { fieldErrorsOf, formToObject, type ActionState } from "@/lib/validation";
import { attempt } from "./helpers";

const keepOrNew = (submitted: string | undefined, saved: string | undefined) => (submitted?.trim() ? submitted.trim() : saved ?? "");
const required = (value: string, label: string): ActionState | null => (value ? null : { ok: false, message: `${label} is required.` });

const emailSchema = z.object({
  provider: z.enum(["resend", "brevo"]),
  apiKey: z.string().max(300).optional(),
  fromEmail: z.string().trim().toLowerCase().pipe(z.email("Enter the address emails are sent from.")),
  fromName: z.string().trim().min(2, "Enter a sender name.").max(80),
});

export async function saveEmailIntegrationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const parsed = emailSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const saved = await getIntegration("email");
  const settings: EmailSettings = { ...parsed.data, apiKey: keepOrNew(parsed.data.apiKey, saved?.provider === parsed.data.provider ? saved.apiKey : undefined) };
  const missing = required(settings.apiKey, "API key");
  if (missing) return missing;
  await saveIntegration("email", settings, admin.id);
  await audit(db, { actorId: admin.id, action: "integration.email_saved", entityId: admin.id, detail: settings.provider });
  revalidatePath("/admin/integrations");
  return { ok: true, message: "Email settings saved. Send a test email to check them." };
}

export async function testEmailAction(_prev: ActionState): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const settings = await getIntegration("email");
  if (!settings) return { ok: false, message: "Save the email settings first." };
  return attempt(
    () => sendEmailWith(settings, { to: admin.email, subject: "Corpus365 test email", text: "Email delivery from Corpus365 is working." }),
    `Test email sent to ${admin.email}. Check your inbox (and spam folder).`,
  );
}

const smsSchema = z.discriminatedUnion("provider", [
  z.object({ provider: z.literal("msg91"), authKey: z.string().max(200).optional(), templateId: z.string().trim().min(4, "Enter the DLT template ID.").max(80) }),
  z.object({
    provider: z.literal("twilio"),
    accountSid: z.string().trim().regex(/^AC[0-9a-f]{32}$/i, "Account SID starts with AC."),
    authToken: z.string().max(200).optional(),
    from: z.string().trim().min(4, "Enter the sender number or Messaging Service SID.").max(40),
  }),
]);

export async function saveSmsIntegrationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const parsed = smsSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const saved = await getIntegration("sms");
  let settings: SmsSettings;
  if (parsed.data.provider === "msg91") {
    settings = { provider: "msg91", templateId: parsed.data.templateId, authKey: keepOrNew(parsed.data.authKey, saved?.provider === "msg91" ? saved.authKey : undefined) };
    const missing = required(settings.authKey, "Auth key");
    if (missing) return missing;
  } else {
    settings = { provider: "twilio", accountSid: parsed.data.accountSid, from: parsed.data.from, authToken: keepOrNew(parsed.data.authToken, saved?.provider === "twilio" ? saved.authToken : undefined) };
    const missing = required(settings.authToken, "Auth token");
    if (missing) return missing;
  }
  await saveIntegration("sms", settings, admin.id);
  await audit(db, { actorId: admin.id, action: "integration.sms_saved", entityId: admin.id, detail: settings.provider });
  revalidatePath("/admin/integrations");
  return { ok: true, message: "SMS settings saved. Send a test code to check them." };
}

export async function testSmsAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const settings = await getIntegration("sms");
  if (!settings) return { ok: false, message: "Save the SMS settings first." };
  const phone = normalizePhone(form.get("phone")?.toString() ?? "");
  if (!phone) return { ok: false, fieldErrors: { phone: ["Enter a valid mobile number."] } };
  return attempt(() => sendSmsWith(settings, phone, "123456"), `Test code 123456 sent to ${phone}.`);
}

const whatsappSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal("meta"),
    phoneNumberId: z.string().trim().regex(/^\d{6,25}$/, "The phone number ID is a long number from API setup."),
    accessToken: z.string().max(600).optional(),
    templateName: z.string().trim().regex(/^[a-z0-9_]{1,512}$/, "Template names use lowercase letters, numbers and underscores."),
    language: z.string().trim().regex(/^[a-z]{2,3}(_[A-Z]{2})?$/, "Use a language code such as en or en_US."),
  }),
  z.object({
    provider: z.literal("twilio"),
    accountSid: z.string().trim().regex(/^AC[0-9a-f]{32}$/i, "Account SID starts with AC."),
    authToken: z.string().max(200).optional(),
    from: z.string().trim().regex(/^(whatsapp:)?\+[1-9]\d{7,14}$/, "Enter the sender number with country code, e.g. +14155238886."),
    contentSid: z.string().trim().regex(/^HX[0-9a-f]{32}$/i, "Content SIDs start with HX."),
  }),
]);

export async function saveWhatsAppIntegrationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const parsed = whatsappSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const saved = await getIntegration("whatsapp");
  let settings: WhatsAppSettings;
  if (parsed.data.provider === "meta") {
    const { accessToken, ...rest } = parsed.data;
    settings = { ...rest, accessToken: keepOrNew(accessToken, saved?.provider === "meta" ? saved.accessToken : undefined) };
    const missing = required(settings.accessToken, "Access token");
    if (missing) return missing;
  } else {
    const { authToken, ...rest } = parsed.data;
    settings = { ...rest, authToken: keepOrNew(authToken, saved?.provider === "twilio" ? saved.authToken : undefined) };
    const missing = required(settings.authToken, "Auth token");
    if (missing) return missing;
  }
  await saveIntegration("whatsapp", settings, admin.id);
  await audit(db, { actorId: admin.id, action: "integration.whatsapp_saved", entityId: admin.id, detail: settings.provider });
  revalidatePath("/admin/integrations");
  return { ok: true, message: "WhatsApp settings saved. Send a test code to check them." };
}

export async function testWhatsAppAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const settings = await getIntegration("whatsapp");
  if (!settings) return { ok: false, message: "Save the WhatsApp settings first." };
  const phone = normalizePhone(form.get("phone")?.toString() ?? "");
  if (!phone) return { ok: false, fieldErrors: { phone: ["Enter a valid mobile number."] } };
  return attempt(() => sendWhatsAppWith(settings, phone, "123456"), `Test code 123456 sent on WhatsApp to ${phone}.`);
}

const googleSchema = z.object({
  clientId: z.string().trim().regex(/\.apps\.googleusercontent\.com$/, "Client IDs end with .apps.googleusercontent.com"),
  clientSecret: z.string().max(200).optional(),
});

export async function saveGoogleIntegrationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const parsed = googleSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const saved = await getIntegration("google");
  const clientSecret = keepOrNew(parsed.data.clientSecret, saved?.clientSecret);
  const missing = required(clientSecret, "Client secret");
  if (missing) return missing;
  await saveIntegration("google", { clientId: parsed.data.clientId, clientSecret }, admin.id);
  await audit(db, { actorId: admin.id, action: "integration.google_saved", entityId: admin.id });
  revalidatePath("/admin/integrations");
  return { ok: true, message: "Google sign-in is on. Try it from the sign-in page." };
}

export async function removeIntegrationAction(form: FormData): Promise<void> {
  const admin = await requireUser(["admin"]);
  const key = z.enum(["email", "sms", "whatsapp", "google"]).parse(form.get("key"));
  await removeIntegration(key);
  await audit(db, { actorId: admin.id, action: `integration.${key}_removed`, entityId: admin.id });
  revalidatePath("/admin/integrations");
}
