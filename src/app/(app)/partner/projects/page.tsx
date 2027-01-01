import type { Metadata } from "next";
import { requireUser } from "@/server/auth/guards";
import { listProjectsFor } from "@/server/services/project.service";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/button";
import { ProjectTable } from "@/components/projects/project-view";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireUser(["partner"]);
  const rows = await listProjectsFor(user);
  return (
    <>
      <PageHeader title="Projects" description="Projects you brought as a B2B partner, and installation work given to you as an MoU-signed partner." actions={<LinkButton href="/partner/projects/new" size="sm" variant="white">New project</LinkButton>} />
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="No projects yet" action={<LinkButton href="/partner/projects/new">Start a project</LinkButton>}>
            {"Projects appear here as they are opened."}
          </EmptyState>
        ) : (
          <ProjectTable rows={rows} role="partner" />
        )}
      </Card>
    </>
  );
}
