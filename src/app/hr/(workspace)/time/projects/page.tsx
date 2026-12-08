import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { employeeOptions } from "@/server/hr/org.service";
import { projects } from "@/server/hr/time.service";
import { formatMinutes } from "@/domain/hr";
import { addProjectAction, projectStatusAction } from "@/server/actions/hr.actions";
import { TimeTabs } from "@/components/hr/section-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const ctx = await requireHr();
  const [list, people] = await Promise.all([projects(ctx.org.id), ctx.isAdmin ? employeeOptions(ctx.org.id) : Promise.resolve([])]);
  return (
    <>
      <TimeTabs />
      <PageTitle title="Projects" />
      <div className={ctx.isAdmin ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]" : ""}>
        <Panel padded={false}>
          {list.length === 0 ? <Empty>No projects yet.</Empty> : (
            <Table>
              <thead><tr><Th>Project</Th><Th>Owner</Th><Th className="text-right">Jobs</Th><Th className="text-right">Time logged</Th><Th>Status</Th>{ctx.isAdmin && <Th><span className="sr-only">Update</span></Th>}</tr></thead>
              <tbody>
                {list.map(({ project, owner, jobs, openJobs, minutes }) => (
                  <tr key={project.id}>
                    <Td><span className="font-medium text-ink">{project.name}</span>{project.client && <span className="block text-xs text-ink-muted">{project.client}</span>}</Td>
                    <Td>{owner ?? "—"}</Td>
                    <Td className="text-right tabular-nums">{openJobs} open / {jobs}</Td>
                    <Td className="text-right tabular-nums">{formatMinutes(minutes)}</Td>
                    <Td><HrStatus status={project.status} /></Td>
                    {ctx.isAdmin && <Td className="text-right"><MiniAction action={projectStatusAction} values={{ id: project.id, status: project.status === "active" ? "completed" : "active" }} label={project.status === "active" ? "Complete" : "Reopen"} /></Td>}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
        {ctx.isAdmin && (
          <Panel title="New project" className="xl:self-start">
            <HrForm action={addProjectAction} submitLabel="Create project" fields={[{ name: "name", label: "Project name", placeholder: "Website revamp" }, { name: "client", label: "Client", optional: true }, { name: "ownerId", label: "Owner", type: "select", options: people.map((p) => ({ value: p.id, label: p.name })), optional: true }]} />
          </Panel>
        )}
      </div>
    </>
  );
}
