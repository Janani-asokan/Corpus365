import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/server/hr/context";
import { departments, listEmployees } from "@/server/hr/org.service";
import { addDepartmentAction, updateOrgAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Organisation settings" };

export default async function HrSettingsPage() {
  const ctx = await requireHr({ admin: true });
  const [depts, people] = await Promise.all([departments(ctx.org.id), listEmployees(ctx.org.id)]);
  return (
    <>
      <PageTitle title="Organisation settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Organisation">
          <HrForm
            action={updateOrgAction}
            submitLabel="Save"
            resetOnSuccess={false}
            fields={[
              { name: "name", label: "Name", defaultValue: ctx.org.name },
              { name: "gstin", label: "GSTIN", optional: true, defaultValue: ctx.org.gstin ?? "" },
              { name: "saturdaysOff", label: "Saturdays are weekly offs", type: "checkbox", defaultValue: ctx.org.weeklyOffs.includes(6) ? "on" : "" },
            ]}
          />
        </Panel>
        <Panel title="Departments">
          <ul className="mb-5 divide-y divide-line rounded-lg border border-line">
            {depts.map((d) => <li key={d.id} className="flex justify-between px-4 py-2.5 text-sm"><span className="text-ink">{d.name}</span><span className="text-ink-muted tabular-nums">{people.filter((p) => p.employee.departmentId === d.id).length} people</span></li>)}
          </ul>
          <HrForm action={addDepartmentAction} submitLabel="Add department" fields={[{ name: "name", label: "New department", placeholder: "Sales" }]} />
        </Panel>
      </div>
      <p className="text-sm text-ink-muted">Shifts, holidays and leave types: <Link href="/hr/attendance/shifts" className="font-medium text-brand">Shifts</Link> · <Link href="/hr/leave/holidays" className="font-medium text-brand">Holidays & leave types</Link></p>
    </>
  );
}
