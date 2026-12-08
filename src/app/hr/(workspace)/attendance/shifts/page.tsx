import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { listEmployees, shifts } from "@/server/hr/org.service";
import { formatMinutes, shiftMinutes } from "@/domain/hr";
import { addShiftAction } from "@/server/actions/hr.actions";
import { AttendanceTabs } from "@/components/hr/section-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Shifts" };

export default async function ShiftsPage() {
  const ctx = await requireHr();
  const [list, people] = await Promise.all([shifts(ctx.org.id), listEmployees(ctx.org.id)]);
  return (
    <>
      <AttendanceTabs />
      <PageTitle title="Shift" description="Assign a shift to each employee from their profile." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel padded={false}>
          <Table>
            <thead><tr><Th>Shift</Th><Th>Timing</Th><Th>Length</Th><Th>Grace</Th><Th className="text-right">Employees</Th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <Td className="font-medium text-ink">{s.name}</Td>
                  <Td className="tabular-nums">{s.startTime} – {s.endTime}</Td>
                  <Td>{formatMinutes(shiftMinutes(s.startTime, s.endTime))}</Td>
                  <Td>{s.graceMinutes} min</Td>
                  <Td className="text-right tabular-nums">{people.filter((p) => p.employee.shiftId === s.id).length}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Panel>
        {ctx.isAdmin && (
          <Panel title="Add a shift" className="xl:self-start">
            <HrForm
              action={addShiftAction}
              submitLabel="Add shift"
              columns={2}
              fields={[
                { name: "name", label: "Name", placeholder: "Night", wide: true },
                { name: "startTime", label: "Starts", type: "time", defaultValue: "21:00" },
                { name: "endTime", label: "Ends", type: "time", defaultValue: "06:00" },
                { name: "graceMinutes", label: "Late after (minutes)", type: "number", defaultValue: "10", wide: true },
              ]}
            />
          </Panel>
        )}
      </div>
    </>
  );
}
