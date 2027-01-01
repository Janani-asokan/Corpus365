import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { first } from "@/server/db/query";
import { products } from "@/server/db/schema";
import { getPartnerProfile } from "@/server/services/partner.service";
import { Alert } from "@/components/ui/alert";
import { SOLUTION_AREA_SLUGS } from "@/domain/project";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { NewProjectForm } from "@/components/projects/project-forms";

export const metadata: Metadata = { title: "Open a project for a client" };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ area?: string; solution?: string }> }) {
  const user = await requireUser(["partner"], "/partner/projects/new");
  const profile = await getPartnerProfile(user.id);
  if (!profile || profile.status !== "approved" || !profile.partnerTypes.includes("b2b")) {
    return (
      <>
        <PageHeader title="Open a project" />
        <Alert tone="warning">Opening projects for clients is for approved B2B partners. Contact Corpus365 to change your partner type.</Alert>
      </>
    );
  }
  const sp = await searchParams;
  const area = (SOLUTION_AREA_SLUGS as readonly string[]).includes(sp.area ?? "") ? sp.area : undefined;
  const product = sp.solution
    ? ((await first(db.select({ slug: products.slug, name: products.name }).from(products).where(and(eq(products.slug, sp.solution), eq(products.listingStatus, "published"))).limit(1))) ?? null)
    : null;
  return (
    <>
      <PageHeader title="Open a project for a client" description="Enter the client and the site. The client gets an email to follow the project, accept the quotation and sign off the work." />
      <Card className="max-w-3xl p-6">
        <NewProjectForm forClient={true} defaultArea={area} product={product} defaultPhone={user.phone} />
      </Card>
    </>
  );
}
