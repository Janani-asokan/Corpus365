import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getDeveloperProfile } from "@/server/services/developer.service";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { DeveloperProfileForm } from "@/components/developer/profile-form";

export const metadata: Metadata = { title: "Publisher profile" };

export default async function DeveloperProfilePage() {
  const user = await requireUser(["developer"]);
  const profile = await getDeveloperProfile(user.id);
  if (!profile) return <Alert tone="danger">Publisher profile missing. Contact support.</Alert>;
  return (
    <>
      <PageHeader title="Publisher profile" description={<>Shown on your public page: <Link href={`/developers/${profile.slug}`} className="font-medium text-brand hover:underline">/developers/{profile.slug}</Link></>} />
      {profile.verifiedAt ? (
        <Alert tone="success" title="Verified publisher" className="mb-6"><span className="inline-flex items-center gap-1"><BadgeCheck className="size-4" aria-hidden />Customers see a verified badge on your applications.</span></Alert>
      ) : (
        <Alert tone="info" title="Not yet verified" className="mb-6">Corpus365 verifies publishers after confirming their business identity. Email support to start verification.</Alert>
      )}
      <Card className="p-6 sm:p-8"><DeveloperProfileForm defaults={profile} /></Card>
    </>
  );
}
