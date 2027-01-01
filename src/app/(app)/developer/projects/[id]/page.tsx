import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/guards";
import { getProjectFor, getRevenueRates } from "@/server/services/project.service";
import { ProjectDetail } from "@/components/projects/project-view";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["developer"]);
  const view = await getProjectFor(user, (await params).id);
  if (!view) notFound();
  return <ProjectDetail view={view} viewerRole={user.role} rates={await getRevenueRates()} />;
}
