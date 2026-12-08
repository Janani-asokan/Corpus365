import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { scheduledJobs } from "@/server/hr/time.service";
import { addDays, formatDay, todayIn, weekStart } from "@/domain/hr";
import { TimeTabs } from "@/components/hr/section-tabs";
import { Empty, PageTitle, Panel } from "@/components/hr/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Job Schedule" };

const DAYS = 28;

export default async function JobSchedulePage() {
  const ctx = await requireHr();
  const today = todayIn();
  const from = weekStart(today);
  const to = addDays(from, DAYS - 1);
  const list = await scheduledJobs(ctx.org.id, from, to);
  const index = (d: string) => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
  return (
    <>
      <TimeTabs />
      <PageTitle title="Job Schedule" description={`${formatDay(from, { day: "numeric", month: "short" })} – ${formatDay(to)} · jobs with a start or due date`} />
      <Panel padded={false}>
        {list.length === 0 ? <Empty>No jobs are scheduled in the next four weeks. Add start and due dates on the Jobs tab.</Empty> : (
          <div className="overflow-x-auto">
            <div className="min-w-[900px]">
              <div className="grid grid-cols-[220px_1fr] border-b border-line bg-paper/60 text-[11px] text-ink-muted">
                <div className="px-4 py-2 font-medium uppercase">Job</div>
                <div className="grid" style={{ gridTemplateColumns: `repeat(${DAYS}, minmax(0, 1fr))` }}>
                  {Array.from({ length: DAYS }, (_, i) => addDays(from, i)).map((d) => (
                    <div key={d} className={cn("border-l border-line py-2 text-center", d === today && "bg-brand-tint font-medium text-brand")}>{Number(d.slice(8))}</div>
                  ))}
                </div>
              </div>
              {list.map(({ job, project, assignee }) => {
                const s = Math.max(0, index(job.startDate ?? job.dueDate!));
                const e = Math.min(DAYS - 1, index(job.dueDate ?? job.startDate!));
                return (
                  <div key={job.id} className="grid grid-cols-[220px_1fr] border-b border-line/70">
                    <div className="min-w-0 px-4 py-2.5"><p className="truncate text-sm font-medium text-ink">{job.name}</p><p className="truncate text-xs text-ink-muted">{project}{assignee ? ` · ${assignee}` : ""}</p></div>
                    <div className="relative grid items-center" style={{ gridTemplateColumns: `repeat(${DAYS}, minmax(0, 1fr))` }}>
                      <div className={cn("mx-0.5 h-6 rounded-md", job.status === "done" ? "bg-ink/25" : job.status === "in_progress" ? "bg-info" : "bg-brand")} style={{ gridColumn: `${s + 1} / ${e + 2}` }} title={`${formatDay(job.startDate)} – ${formatDay(job.dueDate)}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
