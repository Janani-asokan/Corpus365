import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { employeeOptions } from "@/server/hr/org.service";
import { tasks } from "@/server/hr/people.service";
import { formatDay, todayIn } from "@/domain/hr";
import { addTaskAction, taskStatusAction } from "@/server/actions/hr.actions";
import { ViewSwitch } from "@/components/hr/hr-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const ctx = await requireHr();
  const which = view === "assigned" ? "assigned" : "mine";
  const [list, people] = await Promise.all([tasks(ctx, which), employeeOptions(ctx.org.id)]);
  const today = todayIn();
  return (
    <>
      <PageTitle title="Tasks" actions={<ViewSwitch views={[{ key: "mine", label: "My tasks" }, { key: "assigned", label: "Assigned by me" }]} />} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel padded={false}>
          {list.length === 0 ? <Empty>No tasks here.</Empty> : (
            <ul className="divide-y divide-line">
              {list.map(({ task: t, assignee, creator }) => (
                <li key={t.id} className="flex items-start gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-medium", t.status === "done" ? "text-ink-muted line-through" : "text-ink")}>{t.title}</p>
                    {t.details && <p className="mt-0.5 text-sm text-ink-soft">{t.details}</p>}
                    <p className="mt-1 text-xs text-ink-muted">
                      {which === "mine" ? (creator && creator !== assignee ? `From ${creator}` : "Personal") : `For ${assignee}`}
                      {t.dueDate && <span className={cn(t.status === "open" && t.dueDate < today && "font-medium text-danger")}> · due {formatDay(t.dueDate)}</span>}
                    </p>
                  </div>
                  <HrStatus status={t.status} />
                  <MiniAction action={taskStatusAction} values={{ id: t.id, done: t.status === "open" ? "on" : "" }} label={t.status === "open" ? "Done" : "Reopen"} tone={t.status === "open" ? "primary" : "ghost"} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="New task" className="xl:self-start">
          <HrForm
            action={addTaskAction}
            submitLabel="Add task"
            fields={[
              { name: "title", label: "Task", placeholder: "Collect Form 16 from the accountant" },
              { name: "details", label: "Details", type: "textarea", optional: true },
              { name: "assigneeId", label: "Assign to", type: "select", options: people.map((p) => ({ value: p.id, label: p.id === ctx.me.id ? `${p.name} (me)` : p.name })), defaultValue: ctx.me.id },
              { name: "dueDate", label: "Due date", type: "date", optional: true },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
