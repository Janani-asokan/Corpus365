import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/server/hr/context";
import { payroll } from "@/server/hr/people.service";
import { formatDay, todayIn } from "@/domain/hr";
import { formatMoney } from "@/lib/format";
import { addCompensationAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Compensation" };

export default async function CompensationPage({ searchParams }: { searchParams: Promise<{ employee?: string }> }) {
  const { employee } = await searchParams;
  const ctx = await requireHr({ admin: true });
  const rows = await payroll(ctx.org.id);
  const ctc = (l: { basic: number; hra: number; allowances: number }) => Number(l.basic) + Number(l.hra) + Number(l.allowances);
  const total = rows.reduce((s, r) => s + (r.latest ? ctc(r.latest) : 0), 0);
  return (
    <>
      <PageTitle title="Compensation" description={`Annual cost to company: ${formatMoney(total)} across ${rows.filter((r) => r.latest).length} employees with a salary structure.`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel padded={false}>
          <Table>
            <thead><tr><Th>Employee</Th><Th>Effective</Th><Th className="text-right">Basic</Th><Th className="text-right">HRA</Th><Th className="text-right">Allowances</Th><Th className="text-right">Annual CTC</Th><Th className="text-right">Monthly</Th></tr></thead>
            <tbody>
              {rows.map(({ employee: e, department, latest }) => (
                <tr key={e.id}>
                  <Td><Link href={`/hr/employees/${e.id}`} className="font-medium text-ink hover:text-brand">{e.name}</Link><span className="block text-xs text-ink-muted">{e.designation}{department ? ` · ${department}` : ""}</span></Td>
                  {latest ? (
                    <>
                      <Td className="whitespace-nowrap">{formatDay(latest.effective_from)}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(Number(latest.basic))}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(Number(latest.hra))}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(Number(latest.allowances))}</Td>
                      <Td className="text-right font-medium text-ink tabular-nums">{formatMoney(ctc(latest))}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(Math.round(ctc(latest) / 12))}</Td>
                    </>
                  ) : <Td colSpan={6} className="text-ink-muted">Not set</Td>}
                </tr>
              ))}
            </tbody>
          </Table>
        </Panel>
        <Panel title="Salary revision" className="xl:self-start">
          <HrForm
            action={addCompensationAction}
            submitLabel="Save revision"
            fields={[
              { name: "employeeId", label: "Employee", type: "select", defaultValue: employee, options: rows.map((r) => ({ value: r.employee.id, label: r.employee.name })) },
              { name: "effectiveFrom", label: "Effective from", type: "date", defaultValue: todayIn() },
              { name: "basic", label: "Annual basic (₹)", placeholder: "360000" },
              { name: "hra", label: "Annual HRA (₹)", optional: true, placeholder: "144000" },
              { name: "allowances", label: "Other allowances (₹ / year)", optional: true },
              { name: "note", label: "Note", optional: true, placeholder: "Annual appraisal" },
            ]}
          />
          <p className="mt-3 text-xs text-ink-muted">Corpus365 HR records salary structures; it does not run payroll or file statutory returns.</p>
        </Panel>
      </div>
    </>
  );
}
