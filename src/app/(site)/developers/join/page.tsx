import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { getCurrentUser, HOME_FOR_ROLE } from "@/server/auth/guards";
import { Card } from "@/components/ui/card";
import { DeveloperSignupForm } from "@/components/forms/developer-signup-form";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export const metadata: Metadata = { title: "Become a publisher", alternates: { canonical: "/developers/join" } };

export default async function DeveloperJoinPage() {
  const user = await getCurrentUser();
  if (user) redirect(HOME_FOR_ROLE[user.role]);
  return (
    <PageHero3D decor={false}>
    <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-start">
      <div className="lg:pt-6">
        <p className="eyebrow !text-amber">For developers</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Publish your application on <span className="text-flame">Corpus365</span></h1>
        <p className="mt-3 text-lg text-white/75">Create your publisher account, then submit your first application for review.</p>
        <ul className="mt-8 space-y-3">
          {["Free to create an account", "A professional product page for every app", "Subscriptions and free trials through Corpus365, or link to your site", "Analytics for views, enquiries, trials and subscriptions", "Separate from the channel partner programme"].map((t) => (
            <li key={t} className="flex gap-3 text-white/85"><Check className="mt-0.5 size-5 shrink-0 text-amber" aria-hidden />{t}</li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-white/70">Want to refer and resell instead? <Link href="/partners/apply" className="font-medium text-amber hover:underline">Apply as a channel partner</Link>.</p>
      </div>
      <Card className="glow-border p-6 text-ink-muted shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] sm:p-8">
        <DeveloperSignupForm />
        <p className="mt-5 text-center text-sm">Already publishing? <Link href="/login" className="font-medium text-brand hover:underline">Sign in</Link></p>
      </Card>
    </div>
    </PageHero3D>
  );
}
