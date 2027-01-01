import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/guards";
import { getProjectFor, getRevenueRates } from "@/server/services/project.service";
import { listB2bPartners, listEligibleInstallers } from "@/server/services/project.service";
import { ProjectDetail } from "@/components/projects/project-view";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["admin"]);
  const view = await getProjectFor(user, (await params).id);
  if (!view) notFound();
  const [installers, sellers] = await Promise.all([listEligibleInstallers(), listB2bPartners()]);
  return <ProjectDetail view={view} viewerRole={user.role} rates={await getRevenueRates()} installers={installers} sellers={sellers} />;
}
