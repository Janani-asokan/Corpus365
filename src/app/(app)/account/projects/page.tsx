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
  const user = await requireUser(["client"]);
  const rows = await listProjectsFor(user);
  return (
    <>
      <PageHeader title="Projects" description="Installations and services from enquiry to warranty and AMC. Corpus365 bills, and only MoU-signed partners install." actions={<LinkButton href="/account/projects/new" size="sm" variant="white">New project</LinkButton>} />
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="No projects yet" action={<LinkButton href="/account/projects/new">Start a project</LinkButton>}>
            {"Each project follows one path: enquiry, site survey, quotation, advance, installation, your sign-off, then warranty and AMC."}
          </EmptyState>
        ) : (
          <ProjectTable rows={rows} role="client" />
        )}
      </Card>
    </>
  );
}
