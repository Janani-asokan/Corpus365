import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, HOME_FOR_ROLE } from "@/server/auth/guards";
import { readReferralCode } from "@/server/referral";
import { findApprovedPartnerByCode } from "@/server/services/partner.service";
import { getUser } from "@/server/services/user.service";
import { safeNextPath } from "@/lib/validation";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthOptions } from "@/components/auth/auth-options";
import { methodsPhrase, signInMethods } from "@/server/integrations/settings";
import { ClientSignupForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Create a business account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const [user, methods] = await Promise.all([getCurrentUser(), signInMethods()]);
  if (user) redirect(safeNextPath(next, HOME_FOR_ROLE[user.role]));

  const code = await readReferralCode();
  const partner = code ? await findApprovedPartnerByCode(code) : null;
  const partnerUser = partner ? await getUser(partner.userId) : null;

  return (
    <AuthShell
      title="Create your account"
      description={
        partnerUser
          ? <>You were referred by <span className="font-medium text-ink">{partnerUser.name}</span>, your local Corpus365 partner.</>
          : `Sign up with ${methodsPhrase(methods, methods.whatsapp ? "your WhatsApp number" : "your mobile number")}.`
      }
      footer={
        <>
          Already have an account? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-brand hover:underline">Sign in</Link>
          {" · "}
          Want to sell Corpus365? <Link href="/partners/apply" className="font-medium text-brand hover:underline">Apply as a partner</Link>
        </>
      }
    >
      <AuthOptions mode="signup" {...methods} next={next ? safeNextPath(next) : undefined} emailForm={<ClientSignupForm next={next ? safeNextPath(next) : undefined} />} />
    </AuthShell>
  );
}
