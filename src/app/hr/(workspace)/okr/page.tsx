import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { approvableEmployeeIds, employeeOptions } from "@/server/hr/org.service";
import { objectives } from "@/server/hr/people.service";
import { currentQuarter, todayIn } from "@/domain/hr";
import { addKeyResultAction, addObjectiveAction } from "@/server/actions/hr.actions";
import { PerformanceTabs } from "@/components/hr/section-tabs";
import { ViewSwitch } from "@/components/hr/hr-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { KrProgress } from "@/components/hr/kr-progress";
import { Empty, PageTitle, Panel, Progress } from "@/components/hr/ui";

export const metadata: Metadata = { title: "OKR" };

export default async function OkrPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view: requested } = await searchParams;
  const ctx = await requireHr();
  const teamIds = await approvableEmployeeIds(ctx);
  const views = [{ key: "my", label: "My OKRs" }, ...(teamIds.length ? [{ key: "team", label: "Team" }] : []), { key: "org", label: "Organization" }];
  const view = views.some((v) => v.key === requested) ? requested! : "my";
  const owners = view === "my" ? [ctx.me.id] : view === "team" ? teamIds : undefined;
  const [list, people] = await Promise.all([objectives(ctx.org.id, owners), employeeOptions(ctx.org.id)]);
  const canEdit = (ownerId: string) => ownerId === ctx.me.id || ctx.isAdmin || teamIds.includes(ownerId);
  const ownerOptions = people.filter((p) => p.id === ctx.me.id || ctx.isAdmin || teamIds.includes(p.id));
  return (
    <>
      <PerformanceTabs />
      <PageTitle title="Objectives and key results" actions={<ViewSwitch views={views} />} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          {list.length === 0 && <Panel><Empty>No objectives yet. Add one with two or three measurable key results.</Empty></Panel>}
          {list.map(({ objective: o, owner, keyResults, progress }) => (
            <article key={o.id} className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5">
                <div className="min-w-0"><p className="font-medium text-ink">{o.title}</p><p className="text-sm text-ink-muted">{owner} · {o.period}</p></div>
                <div className="w-40"><p className="mb-1 text-right text-sm font-medium text-ink tabular-nums">{progress}%</p><Progress value={progress} /></div>
              </div>
              <ul className="divide-y divide-line/70">
                {keyResults.map((k) => (
                  <li key={k.id} className="flex flex-col gap-2 px-5 py-3 md:flex-row md:items-center">
                    <p className="min-w-0 flex-1 text-sm text-ink-soft">{k.title}</p>
                    <div className="flex items-center gap-3">
                      <span className="w-28 text-right text-xs text-ink-muted tabular-nums">{k.current} / {k.target} {k.unit}</span>
                      <Progress value={(k.current / k.target) * 100} className="w-24" />
                      {canEdit(o.ownerId) && <KrProgress id={k.id} current={k.current} unit={k.unit} />}
                    </div>
                  </li>
                ))}
              </ul>
              {canEdit(o.ownerId) && (
                <details className="border-t border-line px-5 py-3">
                  <summary className="cursor-pointer text-sm font-medium text-brand">Add key result</summary>
                  <div className="mt-3"><HrForm action={addKeyResultAction} hidden={{ objectiveId: o.id }} submitLabel="Add" columns={2} fields={[{ name: "title", label: "Key result", wide: true, placeholder: "Close 40 new accounts" }, { name: "target", label: "Target", type: "number", defaultValue: "100" }, { name: "unit", label: "Unit", defaultValue: "%" }]} /></div>
                </details>
              )}
            </article>
          ))}
        </div>
        <Panel title="New objective" className="xl:self-start">
          <HrForm
            action={addObjectiveAction}
            submitLabel="Add objective"
            fields={[
              { name: "title", label: "Objective", type: "textarea", placeholder: "Make onboarding delightful for every new customer" },
              { name: "period", label: "Quarter", defaultValue: currentQuarter(todayIn()) },
              { name: "ownerId", label: "Owner", type: "select", options: ownerOptions.map((p) => ({ value: p.id, label: p.name })), defaultValue: ctx.me.id },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
