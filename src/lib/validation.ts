import { z } from "zod";
import { APP_CATEGORY_SLUGS, INDUSTRY_SLUGS } from "@/domain/marketplace";
import type { PendingPayment } from "./payment-types";

/** Result shape every form server action returns to `useActionState`. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  /** What the user submitted, echoed back on failure (never passwords). */
  values?: Record<string, string>;
  /** Set when the browser must complete payment in the provider's checkout. */
  payment?: PendingPayment;
  /** Multi-step flows (mobile OTP): which step the form should show next. */
  step?: string;
  /** Non-sensitive data the next step needs (e.g. the normalised phone number). */
  data?: Record<string, string>;
};

export const initialActionState: ActionState = {};

export function fieldErrorsOf(error: z.ZodError): ActionState {
  return {
    ok: false,
    message: "Please check the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as ActionState["fieldErrors"],
  };
}

/** Converts FormData into a plain object (single values; checkboxes become "on"). */
export function formToObject(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  trimmed(max).transform((v) => (v === "" ? null : v)).nullable().optional();

export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

export const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use at most 128 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{7,16}$/, "Enter a valid phone number.");

export const name = trimmed(80).min(2, "Enter your full name.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

export const phoneOtpRequestSchema = z.object({
  phone: z.string().trim().min(6, "Enter your mobile number.").max(20),
});

export const otpSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
});

export const phoneOtpVerifySchema = otpSchema.extend({
  phone: z.string().trim().max(20),
  next: z.string().optional(),
});

export const phoneSignupSchema = z.object({
  name,
  email,
  companyName: trimmed(120).min(2, "Enter your business name."),
  city: trimmed(80).min(2, "Enter your city."),
  next: z.string().optional(),
});

export const clientSignupSchema = z.object({
  name,
  email,
  password,
  companyName: trimmed(120).min(2, "Enter your business name."),
  phone,
  city: trimmed(80).min(2, "Enter your city."),
  next: z.string().optional(),
});

export const PROFESSIONS = [
  "Accountant / bookkeeper",
  "IT shop / reseller",
  "Business consultant",
  "Freelancer",
  "Student",
  "Other",
] as const;

export const partnerSignupSchema = z.object({
  name,
  email,
  password,
  phone,
  city: trimmed(80).min(2, "Enter your city."),
  region: trimmed(80).min(2, "Enter your state or region."),
  profession: z.enum(PROFESSIONS, { error: "Choose what best describes you." }),
  experience: optionalText(600),
  type_b2b: z.literal("on").optional(),
  type_var: z.literal("on").optional(),
  agreement: z.literal("on", { error: "You must accept the partner agreement to apply." }),
})
  .transform(({ type_b2b, type_var, ...rest }) => ({ ...rest, partnerTypes: [type_b2b && "b2b", type_var && "var"].filter(Boolean) as ("b2b" | "var")[] }))
  .refine((v) => v.partnerTypes.length > 0, { path: ["partnerTypes"], message: "Choose at least one." });

export const profileSchema = z.object({
  name,
  phone: phone.or(z.literal("")).transform((v) => (v === "" ? null : v)),
  companyName: optionalText(120),
  city: optionalText(80),
});

export const changePasswordSchema = z
  .object({
    // Empty only for accounts without a password (Google / mobile sign-up); the service checks.
    currentPassword: z.string().default(""),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ token: z.string().min(20), password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const checkoutSchema = z.object({
  billingName: name,
  billingCompany: optionalText(120),
  billingGstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^[0-9]{2}[A-Z0-9]{13}$/, "GSTIN is 15 characters, e.g. 29ABCDE1234F1Z5.")
    .transform((v) => (v === "" ? null : v)),
  partnerCode: trimmed(20).toUpperCase().optional(),
});

export const leadSchema = z.object({
  businessName: trimmed(120).min(2, "Enter the business name."),
  contactName: trimmed(80).min(2, "Enter a contact name."),
  email: email.or(z.literal("")).transform((v) => (v === "" ? null : v)),
  phone: phone.or(z.literal("")).transform((v) => (v === "" ? null : v)),
  productId: z.string().transform((v) => (v === "" ? null : v)),
  notes: optionalText(1000),
});

export const quoteSchema = z.object({
  productId: z.string().min(1),
  name,
  email,
  phone,
  city: trimmed(80).min(2, "Enter the site city."),
  message: optionalText(1000),
});

export const payoutSettingsSchema = z.object({
  payoutUpi: z
    .string()
    .trim()
    .regex(/^[\w.-]{2,64}@[A-Za-z]{2,32}$/, "Enter a UPI ID like name@bank."),
});

/** Only allow same-site relative redirects after login, to prevent open redirects. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/* ------------------------------------------------------------ marketplace */


const url = (message = "Enter a full web address starting with https://") =>
  z
    .string()
    .trim()
    .max(300)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .refine((v) => v === null || /^https?:\/\/[^\s]+\.[^\s]+$/.test(v), message);

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .refine((v) => v === null || z.email().safeParse(v).success, "Enter a valid email address.");

/** Rupees typed by a person → paise. Blank means "no plan". */
const rupeesToPaise = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .refine((v) => v === null || /^\d{1,7}(\.\d{1,2})?$/.test(v), "Enter a price in rupees, e.g. 999")
  .transform((v) => (v === null ? null : Math.round(Number(v) * 100)))
  .refine((v) => v === null || v > 0, "Price must be more than zero.");

export const developerSignupSchema = z.object({
  name,
  email,
  password,
  phone,
  displayName: trimmed(80).min(2, "Enter your company or publisher name."),
  website: url(),
  country: trimmed(60).min(2, "Enter your country."),
  supportEmail: email,
  agreement: z.literal("on", { error: "You must accept the publisher terms to continue." }),
});

export const developerProfileSchema = z.object({
  displayName: trimmed(80).min(2, "Enter your publisher name."),
  website: url(),
  bio: optionalText(1000),
  country: trimmed(60).min(2, "Enter your country."),
  supportEmail: email,
});

export const listingSchema = z.object({
  id: z.string().optional(),
  name: trimmed(60).min(2, "Enter the application name."),
  tagline: trimmed(140).min(10, "Write a short description of at least 10 characters."),
  description: trimmed(5000).min(80, "Write an overview of at least 80 characters."),
  category: z.enum(APP_CATEGORY_SLUGS, { error: "Choose a category." }),
  industries: z.array(z.enum(INDUSTRY_SLUGS)).max(10),
  features: z
    .string()
    .max(3000)
    .transform((v) => v.split("\n").map((f) => f.trim()).filter(Boolean).slice(0, 12))
    .refine((v) => v.every((f) => f.length <= 120), "Keep each feature under 120 characters."),
  websiteUrl: url(),
  documentationUrl: url(),
  demoVideoUrl: url("Paste a YouTube or Vimeo link."),
  supportEmail: optionalEmail,
  supportUrl: url(),
  systemRequirements: optionalText(1000),
  trialDays: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .nullable()
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 90), "Trial length must be 1–90 days."),
  monthlyPrice: rupeesToPaise,
  yearlyPrice: rupeesToPaise,
});

export const enquirySchema = z.object({
  productId: z.string().min(1),
  name,
  email,
  company: optionalText(120),
  phone: phone.or(z.literal("")).transform((v) => (v === "" ? null : v)),
  message: trimmed(2000).min(10, "Tell the publisher a little about what you need."),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Choose a rating.").max(5),
  title: trimmed(100).min(3, "Add a short title."),
  body: trimmed(3000).min(20, "Write at least a couple of sentences."),
});

export const supportSchema = z.object({
  productId: z.string().optional(),
  subject: trimmed(120).min(5, "Add a subject."),
  message: trimmed(4000).min(20, "Describe the problem in a few sentences."),
});

export const releaseSchema = z.object({
  productId: z.string().min(1),
  version: z.string().trim().regex(/^[0-9A-Za-z][0-9A-Za-z.+-]{0,31}$/, "Use a version like 1.2.0"),
  notes: trimmed(3000).min(5, "Describe what changed."),
});

/** Multi-value form fields (checkbox groups) need getAll. */
export function formToObjectWithLists(form: FormData, listKeys: string[]): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = formToObject(form);
  for (const key of listKeys) out[key] = form.getAll(key).filter((v): v is string => typeof v === "string");
  return out;
}
