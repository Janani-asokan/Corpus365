import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { employeeOptions } from "@/server/hr/org.service";
import { jobs, projects } from "@/server/hr/time.service";
import { formatDay, formatMinutes } from "@/domain/hr";
import { addJobAction, jobStatusAction } from "@/server/actions/hr.actions";
import { TimeTabs } from "@/components/hr/section-tabs";
import { ViewSwitch } from "@/components/hr/hr-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Empty, HrStatus, PageTitle, Panel, Progress } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Jobs" };

const NEXT = { open: "in_progress", in_progress: "done", done: "open" } as const;
const NEXT_LABEL = { open: "Start", in_progress: "Mark done", done: "Reopen" } as const;

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const ctx = await requireHr();
  const all = view === "all";
  const [list, projectList, people] = await Promise.all([jobs(ctx.org.id, all ? {} : { assigneeId: ctx.me.id }), projects(ctx.org.id), ctx.isAdmin ? employeeOptions(ctx.org.id) : Promise.resolve([])]);
  return (
    <>
      <TimeTabs />
      <PageTitle title="Jobs" actions={<ViewSwitch views={[{ key: "mine", label: "My jobs" }, { key: "all", label: "All jobs" }]} />} />
      <div className={ctx.isAdmin ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]" : ""}>
        <Panel padded={false}>
          {list.length === 0 ? <Empty>{all ? "No jobs yet." : "No jobs assigned to you."}</Empty> : (
            <Table>
              <thead><tr><Th>Job</Th><Th>Assignee</Th><Th>Due</Th><Th>Logged</Th><Th>Status</Th><Th><span className="sr-only">Update</span></Th></tr></thead>
              <tbody>
                {list.map(({ job, project, assignee, minutes }) => {
                  const status = job.status as keyof typeof NEXT;
                  return (
                    <tr key={job.id}>
                      <Td><span className="font-medium text-ink">{job.name}</span><span className="block text-xs text-ink-muted">{project}</span></Td>
                      <Td>{assignee ?? "—"}</Td>
                      <Td className="whitespace-nowrap">{formatDay(job.dueDate)}</Td>
                      <Td className="min-w-32">
                        <span className="text-sm tabular-nums">{formatMinutes(minutes)}{job.plannedHours ? ` / ${job.plannedHours}h` : ""}</span>
                        {job.plannedHours ? <Progress value={(minutes / 60 / job.plannedHours) * 100} className="mt-1" /> : null}
                      </Td>
                      <Td><HrStatus status={job.status} /></Td>
                      <Td className="text-right">{(ctx.isAdmin || job.assigneeId === ctx.me.id) && <MiniAction action={jobStatusAction} values={{ id: job.id, status: NEXT[status] }} label={NEXT_LABEL[status]} />}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Panel>
        {ctx.isAdmin && (
          <Panel title="Add a job" className="xl:self-start">
            {projectList.length === 0 ? <p className="text-sm text-ink-muted">Create a project first on the Projects tab.</p> : (
              <HrForm
                action={addJobAction}
                submitLabel="Add job"
                columns={2}
                fields={[
                  { name: "projectId", label: "Project", type: "select", options: projectList.filter((p) => p.project.status === "active").map((p) => ({ value: p.project.id, label: p.project.name })), defaultValue: projectList.find((p) => p.project.status === "active")?.project.id, wide: true },
                  { name: "name", label: "Job name", placeholder: "Design review", wide: true },
                  { name: "assigneeId", label: "Assignee", type: "select", options: people.map((p) => ({ value: p.id, label: p.name })), optional: true, wide: true },
                  { name: "startDate", label: "Start", type: "date", optional: true },
                  { name: "dueDate", label: "Due", type: "date", optional: true },
                  { name: "plannedHours", label: "Planned hours", type: "number", optional: true, wide: true },
                ]}
              />
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
