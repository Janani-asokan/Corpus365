import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { approvableEmployeeIds } from "@/server/hr/org.service";
import { leaveRequests, pendingRegularisations } from "@/server/hr/time-off.service";
import { pendingTimesheets } from "@/server/hr/time.service";
import { pendingRequests } from "@/server/hr/people.service";
import { formatDay, formatMinutes, requestDetailLine } from "@/domain/hr";
import { formatMoney } from "@/lib/format";
import { decideLeaveAction, decideRegularisationAction, decideRequestAction, decideTimesheetAction } from "@/server/actions/hr.actions";
import { Decision } from "@/components/hr/decision";
import { Avatar, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Approvals" };

function Row({ name, title, detail, children }: { name: string; title: string; detail: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={name} size="sm" />
        <div className="min-w-0"><p className="text-sm font-medium text-ink">{name} · {title}</p><p className="truncate text-xs text-ink-muted">{detail}</p></div>
      </div>
      {children}
    </li>
  );
}

export default async function ApprovalsPage() {
  const ctx = await requireHr();
  const ids = await approvableEmployeeIds(ctx);
  const [leave, corrections, sheets, requests] = await Promise.all([leaveRequests(ids, { status: "pending" }), pendingRegularisations(ctx), pendingTimesheets(ctx), pendingRequests(ctx)]);
  const total = leave.length + corrections.length + sheets.length + requests.length;
  return (
    <>
      <PageTitle title="Approvals" description={total === 0 ? "You’re all caught up." : `${total} request${total === 1 ? "" : "s"} waiting for your decision.`} />
      {total === 0 && <div className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card px-6 py-14 text-center text-sm text-ink-muted">Nothing to approve. Requests from people who report to you (or whose manager delegated to you) appear here.</div>}
      {leave.length > 0 && (
        <Panel title={`Leave (${leave.length})`} padded={false}>
          <ul className="divide-y divide-line">{leave.map(({ request: r, type, employee }) => <Row key={r.id} name={employee} title={`${type}, ${r.days} day${r.days === 1 ? "" : "s"}`} detail={`${formatDay(r.fromDate)} – ${formatDay(r.toDate)} · ${r.reason}`}><Decision action={decideLeaveAction} id={r.id} /></Row>)}</ul>
        </Panel>
      )}
      {corrections.length > 0 && (
        <Panel title={`Attendance corrections (${corrections.length})`} padded={false}>
          <ul className="divide-y divide-line">{corrections.map(({ request: c, employee }) => <Row key={c.id} name={employee} title={`${formatDay(c.day)}, ${c.checkIn}–${c.checkOut}`} detail={c.reason}><Decision action={decideRegularisationAction} id={c.id} /></Row>)}</ul>
        </Panel>
      )}
      {sheets.length > 0 && (
        <Panel title={`Timesheets (${sheets.length})`} padded={false}>
          <ul className="divide-y divide-line">{sheets.map(({ sheet, employee }) => <Row key={sheet.id} name={employee} title={`Week of ${formatDay(sheet.weekStart)}`} detail={`${formatMinutes(sheet.totalMinutes)} logged`}><Decision action={decideTimesheetAction} id={sheet.id} /></Row>)}</ul>
        </Panel>
      )}
      {requests.length > 0 && (
        <Panel title={`Travel and benefit claims (${requests.length})`} padded={false}>
          <ul className="divide-y divide-line">
            {requests.map(({ request: r, employee }) => (
              <Row key={r.id} name={employee} title={`${r.kind === "travel" ? "Travel" : "Claim"}: ${r.title}`} detail={[r.amount ? formatMoney(r.amount) : null, ...requestDetailLine(r.details)].filter(Boolean).join(" · ")}>
                <Decision action={decideRequestAction} id={r.id} />
              </Row>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
