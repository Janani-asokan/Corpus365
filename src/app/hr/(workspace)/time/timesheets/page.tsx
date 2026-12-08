import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { pendingTimesheets, timeLogs, timesheets } from "@/server/hr/time.service";
import { addDays, formatDay, formatMinutes, todayIn, weekStart } from "@/domain/hr";
import { decideTimesheetAction, submitTimesheetAction } from "@/server/actions/hr.actions";
import { TimeTabs } from "@/components/hr/section-tabs";
import { Decision, MiniAction } from "@/components/hr/decision";
import { HrStatus, PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Timesheets" };

export default async function TimesheetsPage() {
  const ctx = await requireHr();
  const current = weekStart(todayIn());
  const first = addDays(current, -7 * 7);
  const [sheets, logs, pending] = await Promise.all([timesheets([ctx.me.id]), timeLogs([ctx.me.id], first, addDays(current, 6)), pendingTimesheets(ctx)]);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(current, -7 * i));
  return (
    <>
      <TimeTabs />
      <PageTitle title="Timesheets" description="Submit each week’s time logs to your manager. Submitted weeks are locked." />
      {pending.length > 0 && (
        <Panel title={`Waiting for your approval (${pending.length})`} padded={false}>
          <ul className="divide-y divide-line">
            {pending.map(({ sheet, employee }) => (
              <li key={sheet.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm"><span className="font-medium text-ink">{employee}</span> <span className="text-ink-muted">· week of {formatDay(sheet.weekStart)} · {formatMinutes(sheet.totalMinutes)}</span></p>
                <Decision action={decideTimesheetAction} id={sheet.id} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel title="My weeks" padded={false}>
        <Table>
          <thead><tr><Th>Week</Th><Th className="text-right">Logged</Th><Th className="text-right">Billable</Th><Th>Status</Th><Th><span className="sr-only">Submit</span></Th></tr></thead>
          <tbody>
            {weeks.map((w) => {
              const end = addDays(w, 6);
              const wl = logs.filter((l) => l.log.day >= w && l.log.day <= end);
              const total = wl.reduce((s, l) => s + l.log.minutes, 0);
              const sheet = sheets.find((s) => s.sheet.weekStart === w)?.sheet;
              const locked = sheet && (sheet.status === "pending" || sheet.status === "approved");
              return (
                <tr key={w}>
                  <Td className="whitespace-nowrap">{formatDay(w, { day: "numeric", month: "short" })} – {formatDay(end)}</Td>
                  <Td className="text-right tabular-nums">{formatMinutes(total)}</Td>
                  <Td className="text-right tabular-nums">{formatMinutes(wl.filter((l) => l.log.billable).reduce((s, l) => s + l.log.minutes, 0))}</Td>
                  <Td>{sheet ? <HrStatus status={sheet.status} label={sheet.status === "pending" ? "Submitted" : undefined} /> : <span className="text-ink-muted">Not submitted</span>}</Td>
                  <Td className="text-right">{!locked && total > 0 && <MiniAction action={submitTimesheetAction} values={{ week: w }} label={sheet?.status === "rejected" ? "Resubmit" : "Submit"} tone="primary" />}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Panel>
    </>
  );
}
