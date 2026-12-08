import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, HOME_FOR_ROLE } from "@/server/auth/guards";
import { safeNextPath } from "@/lib/validation";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthOptions } from "@/components/auth/auth-options";
import { LoginForm } from "@/components/forms/auth-forms";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  google_unavailable: "Google sign-in is being set up. Please use email or mobile OTP for now.",
  google_cancelled: "Google sign-in was cancelled.",
  google_state: "Your Google sign-in session expired. Please try again.",
  google_failed: "We couldn’t sign you in with Google. Please try again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string; error?: string }> }) {
  const { next, reset, error } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(safeNextPath(next, HOME_FOR_ROLE[user.role]));
  const safeNext = next ? safeNextPath(next) : undefined;

  return (
    <AuthShell
      title="Sign in to Corpus365"
      description="Use Google, your email, or a one-time code on your mobile."
      footer={
        <>
          New to Corpus365? <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-medium text-brand hover:underline">Create an account</Link>
          {" · "}
          <Link href="/partners/apply" className="font-medium text-brand hover:underline">Apply as a partner</Link>
        </>
      }
    >
      {reset && <Alert tone="success" className="mb-5">Password updated. Sign in with your new password.</Alert>}
      {error && ERRORS[error] && <Alert tone="danger" className="mb-5">{ERRORS[error]}</Alert>}
      <AuthOptions mode="signin" next={safeNext} emailForm={<LoginForm next={safeNext} />} />
    </AuthShell>
  );
}
