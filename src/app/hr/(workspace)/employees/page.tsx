import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { departments, listEmployees } from "@/server/hr/org.service";
import { formatDay } from "@/domain/hr";
import { Avatar, Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Employee Information" };

export default async function EmployeesPage({ searchParams }: { searchParams: Promise<{ q?: string; department?: string; status?: string }> }) {
  const params = await searchParams;
  const ctx = await requireHr();
  const status = params.status === "exited" && ctx.isAdmin ? "exited" : "active";
  const [rows, depts] = await Promise.all([listEmployees(ctx.org.id, { q: params.q, departmentId: params.department, status }), departments(ctx.org.id)]);
  return (
    <>
      <PageTitle
        title="Employee Information"
        description={`${rows.length} ${status === "exited" ? "former " : ""}employee${rows.length === 1 ? "" : "s"}`}
        actions={ctx.isAdmin && <Link href="/hr/employees/new" className={buttonStyles()}><Plus className="size-4" aria-hidden /> Add employee</Link>}
      />
      <Panel padded={false}>
        <form className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input name="q" defaultValue={params.q} placeholder="Name, email, code or designation" className="h-10 w-full rounded-lg border border-line-strong pr-3 pl-9 text-sm focus:border-brand focus:outline-none" />
          </label>
          <select name="department" defaultValue={params.department ?? ""} aria-label="Department" className="h-10 rounded-lg border border-line-strong px-3 text-sm sm:w-52">
            <option value="">All departments</option>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          {ctx.isAdmin && (
            <select name="status" defaultValue={status} aria-label="Status" className="h-10 rounded-lg border border-line-strong px-3 text-sm sm:w-36">
              <option value="active">Active</option>
              <option value="exited">Exited</option>
            </select>
          )}
          <button className={buttonStyles({ variant: "secondary" })}>Filter</button>
        </form>
        {rows.length === 0 ? <Empty>No employees match.</Empty> : (
          <Table>
            <thead><tr><Th>Employee</Th><Th>Department</Th><Th>Reporting to</Th><Th>Shift</Th><Th>Joined</Th><Th>Access</Th></tr></thead>
            <tbody>
              {rows.map(({ employee: e, department, manager, shift }) => (
                <tr key={e.id} className="hover:bg-paper/60">
                  <Td>
                    <Link href={`/hr/employees/${e.id}`} className="flex items-center gap-3">
                      <Avatar name={e.name} size="sm" />
                      <span className="min-w-0">
                        <span className="block font-medium text-ink">{e.name}</span>
                        <span className="block text-xs text-ink-muted">{e.code} · {e.designation}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td>{department ?? "—"}</Td>
                  <Td>{manager ?? "—"}</Td>
                  <Td>{shift ?? "—"}</Td>
                  <Td className="whitespace-nowrap">{formatDay(e.dateOfJoining)}</Td>
                  <Td><HrStatus status={e.access === "admin" ? "approved" : e.access === "manager" ? "in_progress" : "upcoming"} label={e.access === "admin" ? "HR admin" : e.access === "manager" ? "Manager" : "Employee"} /></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </>
  );
}
