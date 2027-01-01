import type { Metadata } from "next";
import { requireUser } from "@/server/auth/guards";
import { listProjectsFor } from "@/server/services/project.service";
import { getRevenueRates } from "@/server/services/project.service";
import { RatesForm } from "@/components/projects/rates-form";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { PROJECT_STAGES, STAGE_LABEL } from "@/domain/project";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/button";
import { ProjectTable } from "@/components/projects/project-view";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ stage?: string }> }) {
  const user = await requireUser(["admin"]);
  const stage = (await searchParams).stage as (typeof PROJECT_STAGES)[number] | undefined;
  const rows = await listProjectsFor(user, { stage });
  return (
    <>
      <PageHeader title="Projects" description="Every project from enquiry to AMC. Assign MoU-signed partners, record payments and pay the shares." actions={<LinkButton href="/admin/projects/new" size="sm" variant="white">New project</LinkButton>} />
      <nav aria-label="Filter by stage" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...PROJECT_STAGES].map((s) => (
          <Link
            key={s ?? "all"}
            href={s ? `/admin/projects?stage=${s}` : "/admin/projects"}
            aria-current={stage === s ? "page" : undefined}
            className={cn("rounded-full border px-3 py-1.5 text-sm", stage === s ? "border-brand bg-brand-tint font-medium text-brand" : "border-line bg-surface hover:border-line-strong")}
          >
            {s ? STAGE_LABEL[s] : "All"}
          </Link>
        ))}
      </nav>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="No projects yet" action={<LinkButton href="/admin/projects/new">Start a project</LinkButton>}>
            {"Projects appear here as they are opened."}
          </EmptyState>
        ) : (
          <ProjectTable rows={rows} role="admin" />
        )}
      </Card>
      <div className="mt-6">
        <RatesForm rates={await getRevenueRates()} />
      </div>
    </>
  );
}
