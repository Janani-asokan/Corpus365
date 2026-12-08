import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Clock3, Users } from "lucide-react";
import { currentHrUser, hrSignInUrl } from "@/server/hr/context";
import { SetupForm } from "@/components/hr/setup-form";

export const metadata: Metadata = { title: "Set up Corpus365 HR", robots: { index: false } };

export default async function HrSetupPage() {
  const { user, ctx } = await currentHrUser();
  if (!user) redirect(await hrSignInUrl("/hr/setup"));
  return (
    <main id="main" className="min-h-dvh bg-[#f4f6f9] px-4 py-10 sm:py-16">
      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-[1fr_420px] md:items-start">
        <div className="pt-2">
          <Link href="/hr" className="text-sm font-medium text-brand">Corpus365 HR</Link>
          <h1 className="mt-3 text-3xl font-bold text-ink">Set up your organisation</h1>
          <p className="mt-3 text-ink-soft">You’ll be the HR administrator. Add your team next; each person gets access by signing in to Corpus365 with the email you add.</p>
          <ul className="mt-8 space-y-4 text-sm text-ink-soft">
            <li className="flex gap-3"><Users className="size-5 shrink-0 text-brand" aria-hidden />Employee records, reporting lines and documents</li>
            <li className="flex gap-3"><CalendarDays className="size-5 shrink-0 text-brand" aria-hidden />Leave types (Casual, Sick, Earned) ready to use</li>
            <li className="flex gap-3"><Clock3 className="size-5 shrink-0 text-brand" aria-hidden />A General shift, 9:00 AM – 6:00 PM, you can change</li>
          </ul>
          {ctx && <p className="mt-8 text-sm">Already set up? <Link href="/hr/home" className="font-medium text-brand">Open {ctx.org.name}</Link></p>}
          {!ctx && <p className="mt-8 rounded-lg bg-white p-4 text-sm text-ink-soft">Joining a company that already uses Corpus365 HR? Ask your HR team to add <strong className="text-ink">{user.email}</strong>, then open HR again.</p>}
        </div>
        <div className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <SetupForm />
        </div>
      </div>
    </main>
  );
}
