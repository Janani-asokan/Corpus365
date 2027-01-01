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

export const metadata: Metadata = { title: "Open a project for a client" };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ area?: string; solution?: string }> }) {
  const user = await requireUser(["admin"], "/admin/projects/new");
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
