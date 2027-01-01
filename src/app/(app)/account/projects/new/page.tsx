import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { first } from "@/server/db/query";
import { products } from "@/server/db/schema";
import { SOLUTION_AREA_SLUGS } from "@/domain/project";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { NewProjectForm } from "@/components/projects/project-forms";

export const metadata: Metadata = { title: "Start a project" };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ area?: string; solution?: string }> }) {
  const user = await requireUser(["client"], "/account/projects/new");
  const sp = await searchParams;
  const area = (SOLUTION_AREA_SLUGS as readonly string[]).includes(sp.area ?? "") ? sp.area : undefined;
  const product = sp.solution
    ? ((await first(db.select({ slug: products.slug, name: products.name }).from(products).where(and(eq(products.slug, sp.solution), eq(products.listingStatus, "published"))).limit(1))) ?? null)
    : null;
  return (
    <>
      <PageHeader title="Start a project" description="Tell us about the site. An MoU-signed partner near you surveys it, then you get one quotation covering products, installation and support." />
      <Card className="max-w-3xl p-6">
        <NewProjectForm forClient={false} defaultArea={area} product={product} defaultPhone={user.phone} />
      </Card>
    </>
  );
}
