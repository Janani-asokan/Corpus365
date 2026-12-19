import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/server/hr/context";
import { departments } from "@/server/hr/org.service";
import { candidates } from "@/server/hr/people.service";
import { formatDay, todayIn } from "@/domain/hr";
import { addCandidateAction, candidateItemAction, candidateStatusAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Checklist } from "@/components/hr/checklist";
import { Avatar, Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Onboarding" };

export default async function OnboardingPage() {
  const ctx = await requireHr({ admin: true });
  const [list, depts] = await Promise.all([candidates(ctx.org.id), departments(ctx.org.id)]);
  const active = list.filter((c) => c.candidate.status === "offer_sent" || c.candidate.status === "offer_accepted");
  const done = list.filter((c) => c.candidate.status === "joined" || c.candidate.status === "withdrawn");
  return (
    <>
      <PageTitle title="Onboarding" description={`${active.length} upcoming joiner${active.length === 1 ? "" : "s"}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          {active.length === 0 && <Panel><Empty>No one is joining yet. Add a candidate once you send an offer.</Empty></Panel>}
          {active.map(({ candidate: c, department }) => (
            <article key={c.id} className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} />
                  <div><p className="font-medium text-ink">{c.name}</p><p className="text-sm text-ink-muted">{c.designation}{department ? ` · ${department}` : ""} · joins {formatDay(c.joiningDate)}</p></div>
                </div>
                <HrStatus status={c.status} />
              </div>
              <div className="mt-4 grid gap-5 md:grid-cols-[1fr_auto]">
                <Checklist id={c.id} items={c.checklist} action={candidateItemAction} />
                <div className="flex flex-wrap items-start gap-2 md:flex-col md:items-stretch">
                  {c.status === "offer_sent" && <MiniAction action={candidateStatusAction} values={{ id: c.id, status: "offer_accepted" }} label="Offer accepted" />}
                  <MiniAction action={candidateStatusAction} values={{ id: c.id, status: "joined" }} label="Mark as joined" tone="primary" confirm={`Create an employee record for ${c.name} and email them an invitation?`} />
                  <MiniAction action={candidateStatusAction} values={{ id: c.id, status: "withdrawn" }} label="Withdraw" tone="danger" confirm="Withdraw this offer?" />
                </div>
              </div>
            </article>
          ))}
          {done.length > 0 && (
            <Panel title="Completed" padded={false}>
              <ul className="divide-y divide-line">
                {done.map(({ candidate: c }) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span>{c.employeeId ? <Link href={`/hr/employees/${c.employeeId}`} className="font-medium text-brand">{c.name}</Link> : <span className="font-medium text-ink">{c.name}</span>} <span className="text-ink-muted">· {c.designation}</span></span>
                    <HrStatus status={c.status} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
        <Panel title="Add a candidate" className="xl:self-start">
          <HrForm
            action={addCandidateAction}
            submitLabel="Add candidate"
            fields={[
              { name: "name", label: "Full name" },
              { name: "email", label: "Email", type: "email" },
              { name: "phone", label: "Mobile", type: "tel", optional: true },
              { name: "designation", label: "Designation" },
              { name: "departmentId", label: "Department", type: "select", options: depts.map((d) => ({ value: d.id, label: d.name })), optional: true },
              { name: "joiningDate", label: "Joining date", type: "date", defaultValue: todayIn() },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
