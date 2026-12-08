import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, HOME_FOR_ROLE } from "@/server/auth/guards";
import { logoutAction } from "@/server/actions/auth.actions";
import { safeNextPath } from "@/lib/validation";
import { AuthShell } from "@/components/auth/auth-shell";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";

export const metadata: Metadata = { title: "Verify your email", robots: { index: false } };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const destination = safeNextPath(next, HOME_FOR_ROLE[user.role]);
  if (user.emailVerifiedAt) redirect(destination);

  return (
    <AuthShell
      title="Verify your email"
      description={<>Enter the 6-digit code we sent to <span className="font-medium text-ink">{user.email}</span>. It expires in 10 minutes.</>}
      footer={
        <form action={logoutAction}>
          Wrong account? <button type="submit" className="font-medium text-brand hover:underline">Sign out</button>
        </form>
      }
    >
      <VerifyEmailForm next={destination} />
    </AuthShell>
  );
}
