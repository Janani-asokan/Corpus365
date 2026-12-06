import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { getCurrentUser, HOME_FOR_ROLE } from "@/server/auth/guards";
import { Card } from "@/components/ui/card";
import { DeveloperSignupForm } from "@/components/forms/developer-signup-form";

export const metadata: Metadata = { title: "Become a publisher", alternates: { canonical: "/developers/join" } };

export default async function DeveloperJoinPage() {
  const user = await getCurrentUser();
  if (user) redirect(HOME_FOR_ROLE[user.role]);
  return (
    <div className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <p className="eyebrow">For developers</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Publish your application on Corpus365</h1>
        <p className="mt-3 text-lg">Create your publisher account, then submit your first application for review.</p>
        <ul className="mt-8 space-y-3">
          {["Free to create an account", "A professional product page for every app", "Subscriptions and free trials through Corpus365, or link to your site", "Analytics for views, enquiries, trials and subscriptions", "Separate from the channel partner programme"].map((t) => (
            <li key={t} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />{t}</li>
          ))}
        </ul>
        <p className="mt-8 text-sm">Want to refer and resell instead? <Link href="/partners/apply" className="font-medium text-brand hover:underline">Apply as a channel partner</Link>.</p>
      </div>
      <Card className="p-6 shadow-[var(--shadow-card)] sm:p-8">
        <DeveloperSignupForm />
        <p className="mt-5 text-center text-sm">Already publishing? <Link href="/login" className="font-medium text-brand hover:underline">Sign in</Link></p>
      </Card>
    </div>
  );
}
