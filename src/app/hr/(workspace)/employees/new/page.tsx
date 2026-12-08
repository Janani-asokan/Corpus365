import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { departments, employeeOptions, shifts } from "@/server/hr/org.service";
import { todayIn } from "@/domain/hr";
import { EmployeeForm } from "@/components/hr/employee-form";
import { PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Add employee" };

export default async function NewEmployeePage() {
  const ctx = await requireHr({ admin: true });
  const [depts, people, shiftList] = await Promise.all([departments(ctx.org.id), employeeOptions(ctx.org.id), shifts(ctx.org.id)]);
  return (
    <>
      <PageTitle title="Add employee" description="They’ll get an email and can sign in to Corpus365 HR with the work email you enter." />
      <Panel className="max-w-4xl">
        <EmployeeForm
          today={todayIn()}
          departments={depts.map((d) => ({ value: d.id, label: d.name }))}
          managers={people.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }))}
          shifts={shiftList.map((s) => ({ value: s.id, label: `${s.name} · ${s.startTime}–${s.endTime}` }))}
          defaults={{ shiftId: shiftList[0]?.id }}
        />
      </Panel>
    </>
  );
}
