"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { afterSignIn } from "@/server/auth/after-sign-in";
import { smsDeliveryAvailable } from "@/server/sms/sms";
import { whatsappAvailable } from "@/server/whatsapp/whatsapp";
import { issuePhoneTicket } from "@/server/services/verification.service";
import { getCurrentUser } from "@/server/auth/guards";
import { normalizePhone, maskPhone } from "@/lib/phone";
import { COOKIE, config } from "@/lib/config";
import { createSession, destroySession } from "@/server/auth/session";
import { HOME_FOR_ROLE } from "@/server/auth/guards";
import { rateLimit, resetRateLimit } from "@/server/auth/rate-limit";
import { readReferralCode } from "@/server/referral";
import * as users from "@/server/services/user.service";
import { findApprovedPartnerByCode } from "@/server/services/partner.service";
import {
  clientSignupSchema,
  fieldErrorsOf,
  forgotPasswordSchema,
  formToObject,
  otpSchema,
  phoneOtpRequestSchema,
  phoneOtpVerifySchema,
  phoneSignupSchema,
  loginSchema,
  partnerSignupSchema,
  resetPasswordSchema,
  safeNextPath,
  type ActionState,
} from "@/lib/validation";
import { attempt, clientIp } from "./helpers";

const LOGIN_LIMIT = 5;

/** "whatsapp" when the person asked for the code on WhatsApp, otherwise SMS. */
const otpChannel = (form: FormData): users.OtpChannel => (form.get("channel") === "whatsapp" ? "whatsapp" : "sms");
const channelAvailable = (channel: users.OtpChannel) => (channel === "whatsapp" ? whatsappAvailable() : smsDeliveryAvailable());
const LOGIN_WINDOW_MS = 15 * 60_000;

export async function loginAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const { email, password, next } = parsed.data;

  const limiterKey = `login:${email}:${await clientIp()}`;
  const limit = rateLimit(limiterKey, LOGIN_LIMIT, LOGIN_WINDOW_MS);
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);
    return { ok: false, message: `Too many sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
  }

  const user = await users.authenticate(email, password);
  if (!user) return { ok: false, message: "That email and password don’t match an account." };

  resetRateLimit(limiterKey);
  await createSession(user.id, "password");
  redirect(await afterSignIn(user, safeNextPath(next, HOME_FOR_ROLE[user.role])));
}

export async function clientSignupAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = clientSignupSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const { next, ...input } = parsed.data;

  const referral = await readReferralCode();
  const partner = referral ? await findApprovedPartnerByCode(referral) : null;

  let userId = "";
  const result = await attempt(async () => {
    userId = (await users.registerClient({ ...input, referredByPartnerId: partner?.userId ?? null })).id;
  });
  if (!result.ok) return result;

  await createSession(userId, "signup");
  redirect(await afterSignIn({ id: userId, emailVerifiedAt: null }, safeNextPath(next, "/account?welcome=1")));
}

export async function partnerSignupAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = partnerSignupSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const { agreement: _agreement, ...input } = parsed.data;

  let userId = "";
  const result = await attempt(async () => {
    userId = (await users.registerPartnerApplication(input)).id;
  });
  if (!result.ok) return result;

  await createSession(userId, "signup");
  redirect(await afterSignIn({ id: userId, emailVerifiedAt: null }, "/partner"));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);

  const limit = rateLimit(`reset:${await clientIp()}`, 5, 60 * 60_000);
  if (limit.allowed) await users.requestPasswordReset(parsed.data.email);
  // Same answer either way, so the form cannot be used to discover accounts.
  return { ok: true, message: "If an account exists for that email, we’ve sent a link to reset the password." };
}

export async function resetPasswordAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);

  const result = await attempt(() => users.resetPassword(parsed.data.token, parsed.data.password));
  if (!result.ok) return result;
  redirect("/login?reset=1");
}

/* ------------------------------------------------------------ email code */

export async function verifyEmailAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const parsed = otpSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const result = await attempt(() => users.verifyEmail(user.id, parsed.data.code));
  if (!result.ok) return result;
  redirect(safeNextPath(form.get("next")?.toString(), HOME_FOR_ROLE[user.role]));
}

export async function resendEmailCodeAction(_prev: ActionState): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return attempt(() => users.sendEmailVerification(user.id), `We sent a new code to ${user.email}.`);
}

/* ------------------------------------------------------------ mobile OTP */

export async function sendPhoneOtpAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = phoneOtpRequestSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { ok: false, fieldErrors: { phone: ["Enter a valid mobile number, e.g. 98470 12345."] } };
  const channel = otpChannel(form);
  if (!(await channelAvailable(channel))) {
    return { ok: false, message: channel === "whatsapp" ? "WhatsApp codes are being set up. Please use SMS, email or Google for now." : "SMS codes are being set up. Please use WhatsApp, email or Google for now." };
  }
  const limit = rateLimit(`otp:${await clientIp()}`, 10, 60 * 60_000);
  if (!limit.allowed) return { ok: false, message: "Too many codes requested from this network. Try again later." };

  const result = await attempt(() => users.sendPhoneLoginCode(phone, channel));
  if (!result.ok) return { ...result, message: result.message?.startsWith("Too many") || result.message?.startsWith("Please wait") ? result.message : "We couldn’t send the code. Check the number and try again." };
  const where = channel === "whatsapp" ? `on WhatsApp to ${maskPhone(phone)}` : `by SMS to ${maskPhone(phone)}`;
  return { ok: true, step: "code", data: { phone, masked: maskPhone(phone), channel }, message: `We sent a 6-digit code ${where}.` };
}

export async function verifyPhoneOtpAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = phoneOtpVerifySchema.safeParse(formToObject(form));
  const phone = normalizePhone(form.get("phone")?.toString() ?? "");
  const channel = otpChannel(form);
  const keep = phone ? { step: "code", data: { phone, masked: maskPhone(phone), channel } } : {};
  if (!parsed.success) return { ...fieldErrorsOf(parsed.error), ...keep };
  if (!phone) return { ok: false, message: "Start again with your mobile number." };

  let outcome: Awaited<ReturnType<typeof users.verifyPhoneLogin>> | null = null;
  const result = await attempt(async () => {
    outcome = await users.verifyPhoneLogin(phone, parsed.data.code);
  });
  if (!result.ok || !outcome) return { ...result, ...keep };
  const done = outcome as Awaited<ReturnType<typeof users.verifyPhoneLogin>>;

  if (done.kind === "signed_in") {
    await createSession(done.user.id, channel);
    redirect(await afterSignIn(done.user, safeNextPath(parsed.data.next, HOME_FOR_ROLE[done.user.role])));
  }
  const ticket = await issuePhoneTicket(phone);
  (await cookies()).set(COOKIE.phoneTicket, ticket, { httpOnly: true, secure: config.isProduction, sameSite: "lax", path: "/", maxAge: 20 * 60 });
  return { ok: true, step: "profile", data: { phone, masked: maskPhone(phone), channel }, message: "Number verified. Tell us about your business to finish." };
}

export async function completePhoneSignupAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = phoneSignupSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ...fieldErrorsOf(parsed.error), step: "profile" };
  const store = await cookies();
  const ticket = store.get(COOKIE.phoneTicket)?.value;
  if (!ticket) return { ok: false, message: "Your mobile verification expired. Please verify your number again." };

  const { next, ...input } = parsed.data;
  const referral = await readReferralCode();
  const partner = referral ? await findApprovedPartnerByCode(referral) : null;
  let userId = "";
  const result = await attempt(async () => {
    userId = (await users.registerWithPhone(ticket, { ...input, referredByPartnerId: partner?.userId ?? null })).id;
  });
  if (!result.ok) return { ...result, step: "profile" };
  store.delete(COOKIE.phoneTicket);
  await createSession(userId, otpChannel(form));
  redirect(await afterSignIn({ id: userId, emailVerifiedAt: null }, safeNextPath(next, "/account?welcome=1")));
}

/* ------------------------------------------------- add a mobile number */

export async function sendPhoneLinkAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const phone = normalizePhone(form.get("phone")?.toString() ?? "");
  if (!phone) return { ok: false, fieldErrors: { phone: ["Enter a valid mobile number, e.g. 98470 12345."] } };
  const channel = otpChannel(form);
  if (!(await channelAvailable(channel))) return { ok: false, message: "Mobile codes aren’t set up yet, so mobile numbers can’t be verified right now." };
  const result = await attempt(() => users.sendPhoneLinkCode(user.id, phone, channel));
  if (!result.ok) return result;
  return { ok: true, step: "code", data: { phone, masked: maskPhone(phone), channel }, message: `We sent a 6-digit code ${channel === "whatsapp" ? "on WhatsApp" : "by SMS"} to ${maskPhone(phone)}.` };
}

export async function verifyPhoneLinkAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const phone = normalizePhone(form.get("phone")?.toString() ?? "");
  const parsed = otpSchema.safeParse(formToObject(form));
  const keep = phone ? { step: "code", data: { phone, masked: maskPhone(phone) } } : {};
  if (!parsed.success) return { ...fieldErrorsOf(parsed.error), ...keep };
  if (!phone) return { ok: false, message: "Start again with your mobile number." };
  const result = await attempt(() => users.verifyPhoneLink(user.id, phone, parsed.data.code), "Mobile number verified. You can now sign in with it.");
  return result.ok ? { ...result, step: "done" } : { ...result, ...keep };
}
