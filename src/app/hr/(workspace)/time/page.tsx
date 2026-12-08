import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { jobs, runningTimer, timeLogs } from "@/server/hr/time.service";
import { addDays, formatDay, formatMinutes, isIsoDay, todayIn, weekStart } from "@/domain/hr";
import { deleteLogAction, logTimeAction } from "@/server/actions/hr.actions";
import { TimeTabs } from "@/components/hr/section-tabs";
import { TimerWidget } from "@/components/hr/timer-widget";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Empty, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Time Logs" };

export default async function TimeLogsPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { week } = await searchParams;
  const ctx = await requireHr();
  const today = todayIn();
  const start = weekStart(week && isIsoDay(week) ? week : today);
  const end = addDays(start, 6);
  const [allJobs, logs, timer] = await Promise.all([jobs(ctx.org.id), timeLogs([ctx.me.id], start, end), runningTimer(ctx.me.id)]);
  const openJobs = allJobs.filter((j) => j.job.status !== "done").map((j) => ({ value: j.job.id, label: `${j.project} · ${j.job.name}` }));
  const runningJob = timer?.jobId ? allJobs.find((j) => j.job.id === timer.jobId) : null;
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i)).reverse();
  const total = logs.reduce((s, l) => s + l.log.minutes, 0);
  const billable = logs.filter((l) => l.log.billable).reduce((s, l) => s + l.log.minutes, 0);

  return (
    <>
      <TimeTabs />
      <PageTitle title="Time Logs" description={`${formatMinutes(total)} logged this week · ${formatMinutes(billable)} billable`} />
      <TimerWidget jobs={openJobs} running={timer?.timerStartedAt ? { startedAt: timer.timerStartedAt.toISOString(), label: runningJob ? `${runningJob.project} · ${runningJob.job.name}` : (timer.description ?? "General work") } : null} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel
          title={<span className="flex items-center gap-2">
            <Link href={`/hr/time?week=${addDays(start, -7)}`} aria-label="Previous week" className="grid size-8 place-items-center rounded-lg border border-line hover:bg-paper"><ChevronLeft className="size-4" /></Link>
            <span className="px-1">{formatDay(start, { day: "numeric", month: "short" })} – {formatDay(end)}</span>
            <Link href={`/hr/time?week=${addDays(start, 7)}`} aria-label="Next week" className="grid size-8 place-items-center rounded-lg border border-line hover:bg-paper"><ChevronRight className="size-4" /></Link>
          </span>}
          padded={false}
        >
          {logs.length === 0 ? <Empty>No time logged this week.</Empty> : (
            <div className="divide-y divide-line">
              {days.map((d) => {
                const dayLogs = logs.filter((l) => l.log.day === d);
                if (dayLogs.length === 0) return null;
                return (
                  <div key={d}>
                    <div className="flex justify-between bg-paper/60 px-5 py-2 text-xs font-medium text-ink-muted"><span>{formatDay(d, { weekday: "long", day: "numeric", month: "short" })}</span><span className="tabular-nums">{formatMinutes(dayLogs.reduce((s, l) => s + l.log.minutes, 0))}</span></div>
                    <ul className="divide-y divide-line/70">
                      {dayLogs.map(({ log, job, project }) => (
                        <li key={log.id} className="flex items-center gap-4 px-5 py-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">{job ? `${project} · ${job}` : "General work"}</p>
                            <p className="truncate text-xs text-ink-muted">{log.description ?? "—"}{log.billable ? " · billable" : ""}{log.timerStartedAt ? " · running" : ""}</p>
                          </div>
                          <span className="text-sm font-medium text-ink tabular-nums">{formatMinutes(log.minutes)}</span>
                          {!log.timesheetId && !log.timerStartedAt ? <MiniAction action={deleteLogAction} values={{ id: log.id }} label="Delete" tone="danger" confirm="Delete this time log?" /> : <span className="w-[62px] text-right text-xs text-ink-muted">{log.timesheetId ? "Submitted" : ""}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
        <Panel title="Log time" className="xl:self-start">
          <HrForm
            action={logTimeAction}
            submitLabel="Log time"
            fields={[
              { name: "jobId", label: "Job", type: "select", options: openJobs, optional: true },
              { name: "day", label: "Date", type: "date", defaultValue: today },
              { name: "duration", label: "Hours", placeholder: "1:30", hint: "1:30, 1.5 or 45m" },
              { name: "description", label: "Description", type: "textarea", optional: true },
              { name: "billable", label: "Billable", type: "checkbox", defaultValue: "on" },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
