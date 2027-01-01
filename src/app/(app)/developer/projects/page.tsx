import type { Metadata } from "next";
import { requireUser } from "@/server/auth/guards";
import { listProjectsFor } from "@/server/services/project.service";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProjectTable } from "@/components/projects/project-view";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireUser(["developer"]);
  const rows = await listProjectsFor(user);
  return (
    <>
      <PageHeader title="Projects" description="Client projects that use your listed solutions, and the royalty they earn." />
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="No projects yet" action={undefined}>
            {"Projects appear here as they are opened."}
          </EmptyState>
        ) : (
          <ProjectTable rows={rows} role="developer" />
        )}
      </Card>
    </>
  );
}
