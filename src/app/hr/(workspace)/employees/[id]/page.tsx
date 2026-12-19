import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { canApproveFor, careerHistory, departments, employeeOptions, employeeProfile, reportees, shifts } from "@/server/hr/org.service";
import { compensationFor, files } from "@/server/hr/people.service";
import { leaveBalances } from "@/server/hr/time-off.service";
import { formatDay, todayIn } from "@/domain/hr";
import { formatMoney } from "@/lib/format";
import { EmployeeForm } from "@/components/hr/employee-form";
import { Avatar, Empty, HrStatus, KeyValue, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Employee" };

export default async function EmployeeProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ added?: string }> }) {
  const [{ id }, { added }] = await Promise.all([params, searchParams]);
  const ctx = await requireHr();
  const profile = await employeeProfile(ctx.org.id, id);
  if (!profile) notFound();
  const e = profile.employee;
  const isSelf = e.id === ctx.me.id;
  const canSeePrivate = isSelf || ctx.isAdmin;
  const canSeeTeamData = canSeePrivate || (await canApproveFor(ctx, e));
  const [history, team, docs, pay, balances, depts, people, shiftList] = await Promise.all([
    careerHistory(e.id),
    reportees(e.id),
    canSeePrivate ? files(ctx, e.id) : Promise.resolve([]),
    canSeePrivate ? compensationFor(e.id) : Promise.resolve([]),
    canSeeTeamData ? leaveBalances(ctx.org.id, [e.id]) : Promise.resolve(null),
    ctx.isAdmin ? departments(ctx.org.id) : Promise.resolve([]),
    ctx.isAdmin ? employeeOptions(ctx.org.id) : Promise.resolve([]),
    ctx.isAdmin ? shifts(ctx.org.id) : Promise.resolve([]),
  ]);

  return (
    <>
      <Link href="/hr/employees" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden /> Employee Information</Link>
      {added && <p className="rounded-lg bg-brand-tint px-4 py-3 text-sm text-ink">Employee added. We emailed {e.email} an invitation to Corpus365 HR.</p>}

      <section className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
        <div className="relative h-28 overflow-hidden bg-[linear-gradient(120deg,#0d1f38,#1d4e89_55%,#d82602)]"><div aria-hidden className="floor-3d" /></div>
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          <span className="-mt-10 w-fit rounded-full ring-4 ring-white"><Avatar name={e.name} size="xl" /></span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-medium text-ink">{e.name}</h1>
            <p className="text-sm text-ink-muted">{e.code} · {e.designation}{profile.department ? ` · ${profile.department}` : ""}</p>
          </div>
          <HrStatus status={e.status} />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Work information">
            <KeyValue
              items={[
                ["Email", <a key="e" href={`mailto:${e.email}`} className="text-brand">{e.email}</a>],
                ["Mobile", e.phone],
                ["Department", profile.department],
                ["Reporting to", profile.managerId ? <Link key="m" href={`/hr/employees/${profile.managerId}`} className="text-brand">{profile.manager}</Link> : null],
                ["Shift", profile.shift ? `${profile.shift.name} · ${profile.shift.startTime}–${profile.shift.endTime}` : null],
                ["Date of joining", formatDay(e.dateOfJoining)],
                ["Work location", e.workLocation],
                ...(canSeePrivate ? ([["Date of birth", e.dateOfBirth ? formatDay(e.dateOfBirth) : null]] as [string, string | null][]) : []),
                ["Access", e.access === "admin" ? "HR administrator" : e.access === "manager" ? "Manager" : "Employee"],
              ]}
            />
          </Panel>

          <Panel title="Career history" padded={false}>
            {history.length === 0 ? <Empty>No changes since joining on {formatDay(e.dateOfJoining)}.</Empty> : (
              <Table>
                <thead><tr><Th>Date</Th><Th>Change</Th><Th>From</Th><Th>To</Th></tr></thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}><Td className="whitespace-nowrap">{formatDay(h.createdAt.toISOString().slice(0, 10))}</Td><Td>{h.field}</Td><Td>{h.fromValue ?? "—"}</Td><Td className="font-medium text-ink">{h.toValue ?? "—"}</Td></tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Panel>

          {canSeePrivate && (
            <Panel title="Compensation" action={ctx.isAdmin && <Link href={`/hr/compensation?employee=${e.id}`} className="text-sm font-medium text-brand">Add revision</Link>} padded={false}>
              {pay.length === 0 ? <Empty>No salary structure recorded.</Empty> : (
                <Table>
                  <thead><tr><Th>Effective from</Th><Th className="text-right">Basic</Th><Th className="text-right">HRA</Th><Th className="text-right">Allowances</Th><Th className="text-right">Annual CTC</Th></tr></thead>
                  <tbody>
                    {pay.map((c) => (
                      <tr key={c.id}>
                        <Td>{formatDay(c.effectiveFrom)}</Td>
                        <Td className="text-right tabular-nums">{formatMoney(c.basic)}</Td>
                        <Td className="text-right tabular-nums">{formatMoney(c.hra)}</Td>
                        <Td className="text-right tabular-nums">{formatMoney(c.allowances)}</Td>
                        <Td className="text-right font-medium text-ink tabular-nums">{formatMoney(c.basic + c.hra + c.allowances)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Panel>
          )}

          {ctx.isAdmin && (
            <Panel title="Edit employee">
              <EmployeeForm
                employeeId={e.id}
                today={todayIn()}
                departments={depts.map((d) => ({ value: d.id, label: d.name }))}
                managers={people.filter((p) => p.id !== e.id).map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }))}
                shifts={shiftList.map((s) => ({ value: s.id, label: `${s.name} · ${s.startTime}–${s.endTime}` }))}
                defaults={{
                  name: e.name, email: e.email, phone: e.phone ?? "", code: e.code, departmentId: e.departmentId ?? "", designation: e.designation,
                  managerId: e.managerId ?? "", shiftId: e.shiftId ?? "", access: e.access, dateOfJoining: e.dateOfJoining, dateOfBirth: e.dateOfBirth ?? "", workLocation: e.workLocation ?? "",
                }}
              />
            </Panel>
          )}
        </div>

        <div className="space-y-6">
          {balances && (
            <Panel title="Leave balance">
              <ul className="space-y-2.5">
                {balances.types.map((t) => {
                  const r = balances.rows.find((x) => x.typeId === t.id);
                  return (
                    <li key={t.id} className="flex items-center justify-between text-sm">
                      <span className="text-ink-soft">{t.name}</span>
                      <span className="font-medium text-ink tabular-nums">{t.annualDays - (r?.booked ?? 0) - (r?.pending ?? 0)} / {t.annualDays}</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
          <Panel title={`Reportees (${team.length})`} padded={false}>
            {team.length === 0 ? <Empty>No direct reports.</Empty> : (
              <ul className="divide-y divide-line">
                {team.map((r) => (
                  <li key={r.id}><Link href={`/hr/employees/${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper"><Avatar name={r.name} size="sm" /><span className="min-w-0"><span className="block truncate text-sm font-medium text-ink">{r.name}</span><span className="block truncate text-xs text-ink-muted">{r.designation}</span></span></Link></li>
                ))}
              </ul>
            )}
          </Panel>
          {canSeePrivate && (
            <Panel title="Documents" action={<Link href="/hr/files" className="text-sm font-medium text-brand">Upload</Link>} padded={false}>
              {docs.length === 0 ? <Empty>No documents.</Empty> : (
                <ul className="divide-y divide-line">
                  {docs.map(({ file }) => (
                    <li key={file.id}><a href={`/hr/download/${file.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-paper"><span className="truncate text-ink">{file.name}</span><Download className="size-4 shrink-0 text-ink-muted" aria-hidden /></a></li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
