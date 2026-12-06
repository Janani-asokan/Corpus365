import type { Metadata } from "next";
import { requireUser } from "@/server/auth/guards";
import { getDeveloperProfile } from "@/server/services/developer.service";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { ListingForm } from "@/components/developer/listing-form";

export const metadata: Metadata = { title: "Submit application" };

export default async function NewListingPage() {
  const user = await requireUser(["developer"]);
  const profile = await getDeveloperProfile(user.id);
  return (
    <>
      <PageHeader title="Submit an application" description="Start with the details. Next you'll add a logo, screenshots and documentation, then send it for review." />
      <Card className="p-6 sm:p-8">
        <ListingForm
          defaults={{
            name: "", tagline: "", description: "", category: "", industries: [], features: [],
            websiteUrl: null, documentationUrl: null, demoVideoUrl: null, supportEmail: profile?.supportEmail ?? null, supportUrl: null,
            systemRequirements: null, trialDays: 14, monthlyPrice: null, yearlyPrice: null,
          }}
        />
      </Card>
    </>
  );
}
