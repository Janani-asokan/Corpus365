import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { approvableEmployeeIds, employeeOptions } from "@/server/hr/org.service";
import { leaveBalances, leaveRequests, onLeave } from "@/server/hr/time-off.service";
import { addDays, formatDay, todayIn } from "@/domain/hr";
import { applyLeaveAction, cancelLeaveAction, decideLeaveAction } from "@/server/actions/hr.actions";
import { LeaveTabs } from "@/components/hr/section-tabs";
import { ViewSwitch } from "@/components/hr/hr-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { Decision, MiniAction } from "@/components/hr/decision";
import { Avatar, Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Leave Tracker" };

const range = (from: string, to: string) => (from === to ? formatDay(from) : `${formatDay(from, { day: "numeric", month: "short" })} – ${formatDay(to)}`);

export default async function LeavePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view: requested } = await searchParams;
  const ctx = await requireHr();
  const teamIds = await approvableEmployeeIds(ctx);
  const views = [{ key: "my", label: "My Data" }, ...(teamIds.length ? [{ key: "team", label: "Team" }] : []), ...(ctx.isAdmin ? [{ key: "org", label: "Organization" }] : [])];
  const view = views.some((v) => v.key === requested) ? requested! : "my";
  const today = todayIn();

  return (
    <>
      <LeaveTabs />
      <PageTitle title="Leave Tracker" actions={views.length > 1 && <ViewSwitch views={views} />} />
      {view === "my" && <MyLeave />}
      {view === "team" && <TeamLeave ids={teamIds} />}
      {view === "org" && <OrgLeave />}
    </>
  );

  async function MyLeave() {
    const [balances, mine] = await Promise.all([leaveBalances(ctx.org.id, [ctx.me.id]), leaveRequests([ctx.me.id])]);
    return (
      <>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {balances.types.map((t) => {
            const r = balances.rows.find((x) => x.typeId === t.id);
            const left = t.annualDays - (r?.booked ?? 0) - (r?.pending ?? 0);
            return (
              <li key={t.id} className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card p-5">
                <p className="text-sm font-medium text-ink">{t.name}</p>
                <p className="mt-2 text-3xl font-medium text-ink tabular-nums">{left}</p>
                <p className="text-xs text-ink-muted">days available of {t.annualDays}{t.paid ? "" : " · unpaid"}</p>
                <p className="mt-3 border-t border-line pt-3 text-xs text-ink-soft">Booked {r?.booked ?? 0} · Pending {r?.pending ?? 0}</p>
              </li>
            );
          })}
        </ul>
        <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <Panel title="Apply leave" className="xl:self-start">
            <HrForm
              action={applyLeaveAction}
              submitLabel="Apply"
              fields={[
                { name: "leaveTypeId", label: "Leave type", type: "select", options: balances.types.map((t) => ({ value: t.id, label: t.name })), defaultValue: balances.types[0]?.id },
                { name: "fromDate", label: "From", type: "date", defaultValue: today },
                { name: "toDate", label: "To", type: "date", defaultValue: today },
                { name: "reason", label: "Reason", type: "textarea", placeholder: "Family function in Chennai" },
              ]}
            />
            <p className="mt-3 text-xs text-ink-muted">Weekly offs and holidays inside the dates are not counted.</p>
          </Panel>
          <Panel title="My leave requests" padded={false}>
            {mine.length === 0 ? <Empty>You haven’t applied for leave this year.</Empty> : (
              <Table>
                <thead><tr><Th>Dates</Th><Th>Type</Th><Th>Days</Th><Th>Status</Th><Th><span className="sr-only">Actions</span></Th></tr></thead>
                <tbody>
                  {mine.map(({ request: r, type }) => (
                    <tr key={r.id}>
                      <Td className="whitespace-nowrap">{range(r.fromDate, r.toDate)}<span className="block max-w-56 truncate text-xs text-ink-muted">{r.reason}</span></Td>
                      <Td>{type}</Td>
                      <Td className="tabular-nums">{r.days}</Td>
                      <Td><HrStatus status={r.status} />{r.note && <span className="mt-1 block text-xs text-ink-muted">{r.note}</span>}</Td>
                      <Td className="text-right">{(r.status === "pending" || r.status === "approved") && r.fromDate >= today && <MiniAction action={cancelLeaveAction} values={{ id: r.id }} label="Cancel" tone="danger" confirm="Cancel this leave?" />}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Panel>
        </div>
      </>
    );
  }

  async function TeamLeave({ ids }: { ids: string[] }) {
    const [pending, away] = await Promise.all([leaveRequests(ids, { status: "pending" }), onLeave(ctx.org.id, today, addDays(today, 30))]);
    const teamAway = away.filter((a) => ids.includes(a.employeeId));
    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title={`Waiting for approval (${pending.length})`} padded={false}>
          {pending.length === 0 ? <Empty>No leave requests waiting.</Empty> : (
            <ul className="divide-y divide-line">
              {pending.map(({ request: r, type, employee }) => (
                <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={employee} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{employee} · {type}, {r.days} day{r.days === 1 ? "" : "s"}</p>
                      <p className="text-xs text-ink-muted">{range(r.fromDate, r.toDate)} · {r.reason}</p>
                    </div>
                  </div>
                  <Decision action={decideLeaveAction} id={r.id} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Away in the next 30 days" padded={false}>
          {teamAway.length === 0 ? <Empty>Everyone is in.</Empty> : (
            <ul className="divide-y divide-line">
              {teamAway.map((a, i) => <li key={i} className="px-5 py-3 text-sm"><span className="font-medium text-ink">{a.name}</span><span className="block text-xs text-ink-muted">{a.type} · {range(a.fromDate, a.toDate)}</span></li>)}
            </ul>
          )}
        </Panel>
      </div>
    );
  }

  async function OrgLeave() {
    const people = await employeeOptions(ctx.org.id);
    const balances = await leaveBalances(ctx.org.id, people.map((p) => p.id));
    return (
      <Panel title="Leave balances, this year" padded={false}>
        <Table>
          <thead><tr><Th>Employee</Th>{balances.types.map((t) => <Th key={t.id} className="text-right">{t.name}</Th>)}</tr></thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id}>
                <Td><span className="font-medium text-ink">{p.name}</span><span className="block text-xs text-ink-muted">{p.code}</span></Td>
                {balances.types.map((t) => {
                  const r = balances.rows.find((x) => x.employeeId === p.id && x.typeId === t.id);
                  return <Td key={t.id} className="text-right tabular-nums">{t.annualDays - (r?.booked ?? 0) - (r?.pending ?? 0)} <span className="text-xs text-ink-muted">/ {t.annualDays}</span></Td>;
                })}
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>
    );
  }
}
