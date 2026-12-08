import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { employeeOptions, myDelegations } from "@/server/hr/org.service";
import { formatDay, todayIn } from "@/domain/hr";
import { addDelegationAction, removeDelegationAction } from "@/server/actions/hr.actions";
import { HomeTabs } from "@/components/hr/home-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Delegation" };

export default async function DelegationPage() {
  const ctx = await requireHr();
  const [list, people] = await Promise.all([myDelegations(ctx.me.id), employeeOptions(ctx.org.id)]);
  const today = todayIn();
  return (
    <>
      <HomeTabs />
      <PageTitle title="Delegation" description="While you’re away, let a colleague approve your team’s leave, timesheets and claims." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel padded={false}>
          {list.length === 0 ? <Empty>No delegations.</Empty> : (
            <ul className="divide-y divide-line">
              {list.map(({ delegation: d, toName, fromName }) => {
                const outgoing = d.fromEmployeeId === ctx.me.id;
                const state = d.toDate < today ? "completed" : d.fromDate > today ? "upcoming" : "active";
                return (
                  <li key={d.id} className="flex items-center gap-4 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{outgoing ? `${toName} approves for you` : `You approve for ${fromName}`}</p>
                      <p className="text-xs text-ink-muted">{formatDay(d.fromDate)} – {formatDay(d.toDate)}</p>
                    </div>
                    <HrStatus status={state} label={state === "upcoming" ? "Upcoming" : undefined} />
                    {outgoing && state !== "completed" && <MiniAction action={removeDelegationAction} values={{ id: d.id }} label="Remove" tone="danger" />}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel title="Delegate approvals" className="xl:self-start">
          <HrForm
            action={addDelegationAction}
            submitLabel="Delegate"
            fields={[
              { name: "toEmployeeId", label: "Colleague", type: "select", options: people.filter((p) => p.id !== ctx.me.id).map((p) => ({ value: p.id, label: p.name })) },
              { name: "fromDate", label: "From", type: "date", defaultValue: today },
              { name: "toDate", label: "To", type: "date", defaultValue: today },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
