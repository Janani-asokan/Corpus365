import "server-only";
import { emailDeliveryAvailable } from "@/server/mail/mailer";
import { sendEmailVerification } from "@/server/services/user.service";

/**
 * Where to go after signing in or signing up. Accounts whose email is not yet
 * confirmed get a code and must confirm it first (when email delivery is set up).
 */
export async function afterSignIn(user: { id: string; emailVerifiedAt: Date | null }, destination: string): Promise<string> {
  if (user.emailVerifiedAt || !(await emailDeliveryAvailable())) return destination;
  await sendEmailVerification(user.id).catch((error) => console.error("[auth] verification email failed", error));
  return `/verify-email?next=${encodeURIComponent(destination)}`;
}
