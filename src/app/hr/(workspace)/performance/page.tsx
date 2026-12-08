import type { Metadata } from "next";
import { Star } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { approvableEmployeeIds, employeeOptions } from "@/server/hr/org.service";
import { reviews } from "@/server/hr/people.service";
import { currentQuarter, formatDay, todayIn } from "@/domain/hr";
import { addReviewAction } from "@/server/actions/hr.actions";
import { PerformanceTabs } from "@/components/hr/section-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { Empty, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Performance" };

function Stars({ value }: { value: number }) {
  return <span className="inline-flex" aria-label={`${value} out of 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < value ? "fill-[#f59e0b] text-[#f59e0b]" : "text-line-strong"}`} aria-hidden />)}</span>;
}

export default async function PerformancePage() {
  const ctx = await requireHr();
  const teamIds = await approvableEmployeeIds(ctx);
  const [mine, given, people] = await Promise.all([reviews(ctx.org.id, [ctx.me.id]), reviews(ctx.org.id, teamIds), employeeOptions(ctx.org.id)]);
  const team = people.filter((p) => teamIds.includes(p.id));
  const list = (items: typeof mine, showName: boolean) => (
    <ul className="divide-y divide-line">
      {items.map(({ review: r, employee, reviewer }) => (
        <li key={r.id} className="px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">{showName ? `${employee} · ` : ""}{r.period}</p>
            <Stars value={r.rating} />
          </div>
          <p className="text-xs text-ink-muted">By {reviewer} · {formatDay(r.createdAt.toISOString().slice(0, 10))}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-brand-tint/60 p-3 text-sm"><p className="mb-1 text-xs font-medium text-brand uppercase">Strengths</p><p className="whitespace-pre-line text-ink-soft">{r.strengths}</p></div>
            <div className="rounded-lg bg-warning-tint/60 p-3 text-sm"><p className="mb-1 text-xs font-medium text-warning uppercase">To improve</p><p className="whitespace-pre-line text-ink-soft">{r.improvements}</p></div>
          </div>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <PerformanceTabs />
      <PageTitle title="Performance reviews" />
      <div className={team.length ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]" : ""}>
        <div className="min-w-0 space-y-6">
          <Panel title="My reviews" padded={false}>{mine.length === 0 ? <Empty>No reviews yet.</Empty> : list(mine, false)}</Panel>
          {team.length > 0 && <Panel title="Team reviews" padded={false}>{given.length === 0 ? <Empty>You haven’t reviewed anyone yet.</Empty> : list(given, true)}</Panel>}
        </div>
        {team.length > 0 && (
          <Panel title="Write a review" className="xl:self-start">
            <HrForm
              action={addReviewAction}
              submitLabel="Save review"
              fields={[
                { name: "employeeId", label: "Employee", type: "select", options: team.map((p) => ({ value: p.id, label: p.name })) },
                { name: "period", label: "Period", defaultValue: currentQuarter(todayIn()) },
                { name: "rating", label: "Rating", type: "select", defaultValue: "3", options: [["5", "5 · Outstanding"], ["4", "4 · Exceeds expectations"], ["3", "3 · Meets expectations"], ["2", "2 · Needs improvement"], ["1", "1 · Unsatisfactory"]].map(([value, label]) => ({ value: value!, label: label! })) },
                { name: "strengths", label: "Strengths", type: "textarea" },
                { name: "improvements", label: "Areas to improve", type: "textarea" },
              ]}
            />
          </Panel>
        )}
      </div>
    </>
  );
}
