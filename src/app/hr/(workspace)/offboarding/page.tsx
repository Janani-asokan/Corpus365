import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { employeeOptions } from "@/server/hr/org.service";
import { exits } from "@/server/hr/people.service";
import { formatDay, todayIn } from "@/domain/hr";
import { exitItemAction, finishExitAction, startExitAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Checklist } from "@/components/hr/checklist";
import { Avatar, Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Offboarding" };

export default async function OffboardingPage() {
  const ctx = await requireHr({ admin: true });
  const [list, people] = await Promise.all([exits(ctx.org.id), employeeOptions(ctx.org.id)]);
  const open = list.filter((x) => x.exit.status === "in_progress");
  const closed = list.filter((x) => x.exit.status !== "in_progress");
  return (
    <>
      <PageTitle title="Offboarding" description="Completing an exit marks the employee as exited and removes their reporting lines." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          {open.length === 0 && <Panel><Empty>No exits in progress.</Empty></Panel>}
          {open.map(({ exit: x, employee, code, designation }) => (
            <article key={x.id} className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3"><Avatar name={employee} /><div><p className="font-medium text-ink">{employee} <span className="text-sm font-normal text-ink-muted">{code}</span></p><p className="text-sm text-ink-muted">{designation} · last day {formatDay(x.lastDay)}</p></div></div>
                <HrStatus status={x.status} />
              </div>
              <p className="mt-3 text-sm text-ink-soft">{x.reason}</p>
              <div className="mt-4 grid gap-5 md:grid-cols-[1fr_auto]">
                <Checklist id={x.id} items={x.checklist} action={exitItemAction} />
                <div className="flex flex-wrap items-start gap-2 md:flex-col md:items-stretch">
                  <MiniAction action={finishExitAction} values={{ id: x.id, status: "completed" }} label="Complete exit" tone="primary" confirm={`Mark ${employee} as exited?`} />
                  <MiniAction action={finishExitAction} values={{ id: x.id, status: "cancelled" }} label="Cancel exit" tone="danger" confirm="Cancel this exit?" />
                </div>
              </div>
            </article>
          ))}
          {closed.length > 0 && (
            <Panel title="History" padded={false}>
              <ul className="divide-y divide-line">{closed.map(({ exit: x, employee }) => <li key={x.id} className="flex items-center justify-between px-5 py-3 text-sm"><span><span className="font-medium text-ink">{employee}</span> <span className="text-ink-muted">· last day {formatDay(x.lastDay)}</span></span><HrStatus status={x.status} /></li>)}</ul>
            </Panel>
          )}
        </div>
        <Panel title="Start an exit" className="xl:self-start">
          <HrForm
            action={startExitAction}
            submitLabel="Start exit"
            fields={[
              { name: "employeeId", label: "Employee", type: "select", options: people.filter((p) => p.id !== ctx.me.id).map((p) => ({ value: p.id, label: `${p.name} (${p.code})` })) },
              { name: "lastDay", label: "Last working day", type: "date", defaultValue: todayIn() },
              { name: "reason", label: "Reason", type: "textarea", placeholder: "Resigned to pursue higher studies" },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
