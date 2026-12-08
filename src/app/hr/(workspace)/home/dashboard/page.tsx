import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { reportScope } from "@/server/hr/reports.service";
import { listEmployees } from "@/server/hr/org.service";
import { attendanceBetween, leaveBalances, onLeave } from "@/server/hr/time-off.service";
import { jobs, timeLogs } from "@/server/hr/time.service";
import { tasks } from "@/server/hr/people.service";
import { pendingApprovalCount } from "@/server/hr/approvals";
import { addDays, formatMinutes, todayIn, weekStart } from "@/domain/hr";
import { HomeTabs } from "@/components/hr/home-tabs";
import { Panel, Progress, StatTile } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Dashboard" };

export default async function HrDashboardPage() {
  const ctx = await requireHr();
  const today = todayIn();
  const start = weekStart(today);
  const scope = await reportScope(ctx);
  const [people, present, away, myLogs, balances, myTasks, openJobs, approvals] = await Promise.all([
    listEmployees(ctx.org.id),
    attendanceBetween(scope, today, today),
    onLeave(ctx.org.id, today, today),
    timeLogs([ctx.me.id], start, addDays(start, 6)),
    leaveBalances(ctx.org.id, [ctx.me.id]),
    tasks(ctx, "mine"),
    jobs(ctx.org.id, { assigneeId: ctx.me.id }),
    pendingApprovalCount(ctx),
  ]);
  const inScope = people.filter((p) => scope.includes(p.employee.id));
  const leaveLeft = balances.types.filter((t) => t.paid).reduce((s, t) => { const r = balances.rows.find((x) => x.typeId === t.id); return s + t.annualDays - (r?.booked ?? 0) - (r?.pending ?? 0); }, 0);
  const byDept = new Map<string, number>();
  inScope.forEach((p) => byDept.set(p.department ?? "No department", (byDept.get(p.department ?? "No department") ?? 0) + 1));
  const deptRows = [...byDept].sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...deptRows.map((d) => d[1]));
  return (
    <>
      <HomeTabs />
      <section>
        <h2 className="mb-3 text-sm font-medium text-ink-muted uppercase">{ctx.isAdmin ? "Organization today" : scope.length > 1 ? "My team today" : "Today"}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="People" value={inScope.length} hint={ctx.isAdmin ? "Active employees" : "You and your reportees"} />
          <StatTile label="Checked in" value={`${present.length} / ${inScope.length}`} hint={`${Math.round((present.length / Math.max(1, inScope.length)) * 100)}% present`} />
          <StatTile label="On leave" value={away.filter((a) => scope.includes(a.employeeId)).length} hint="Approved leave today" />
          <StatTile label="Waiting for you" value={approvals} hint="Requests to approve" />
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-sm font-medium text-ink-muted uppercase">Me</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Logged this week" value={formatMinutes(myLogs.reduce((s, l) => s + l.log.minutes, 0))} />
          <StatTile label="Paid leave left" value={`${leaveLeft} days`} hint="This calendar year" />
          <StatTile label="Open tasks" value={myTasks.filter((t) => t.task.status === "open").length} />
          <StatTile label="Active jobs" value={openJobs.filter((j) => j.job.status !== "done").length} />
        </div>
      </section>
      <Panel title="People by department">
        <ul className="space-y-3">
          {deptRows.map(([name, n]) => (
            <li key={name} className="grid grid-cols-[140px_1fr_40px] items-center gap-3 text-sm sm:grid-cols-[200px_1fr_40px]">
              <span className="truncate text-ink-soft">{name}</span>
              <Progress value={(n / max) * 100} />
              <span className="text-right font-medium text-ink tabular-nums">{n}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
