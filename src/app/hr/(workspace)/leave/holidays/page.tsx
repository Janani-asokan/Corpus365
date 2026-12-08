import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { holidays, leaveTypes } from "@/server/hr/time-off.service";
import { formatDay, todayIn } from "@/domain/hr";
import { addHolidayAction, addLeaveTypeAction, removeHolidayAction } from "@/server/actions/hr.actions";
import { LeaveTabs } from "@/components/hr/section-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Empty, PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";

export const metadata: Metadata = { title: "Holidays" };

export default async function HolidaysPage() {
  const ctx = await requireHr();
  const year = todayIn().slice(0, 4);
  const [list, types] = await Promise.all([holidays(ctx.org.id, `${year}-01-01`, `${Number(year) + 1}-12-31`), leaveTypes(ctx.org.id)]);
  const today = todayIn();
  return (
    <>
      <LeaveTabs />
      <PageTitle title="Holidays & leave types" description={`Weekly offs: Sunday${ctx.org.weeklyOffs.includes(6) ? " and Saturday" : ""}.`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title={`Holidays ${year}–${Number(year) + 1}`} padded={false}>
          {list.length === 0 ? <Empty>No holidays added yet.</Empty> : (
            <Table>
              <thead><tr><Th>Date</Th><Th>Day</Th><Th>Holiday</Th>{ctx.isAdmin && <Th><span className="sr-only">Remove</span></Th>}</tr></thead>
              <tbody>
                {list.map((h) => (
                  <tr key={h.id} className={h.day < today ? "text-ink-muted" : ""}>
                    <Td className="whitespace-nowrap">{formatDay(h.day)}</Td>
                    <Td>{formatDay(h.day, { weekday: "long" })}</Td>
                    <Td className="font-medium">{h.name}</Td>
                    {ctx.isAdmin && <Td className="text-right"><MiniAction action={removeHolidayAction} values={{ id: h.id }} label="Remove" tone="danger" confirm={`Remove ${h.name}?`} /></Td>}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
        <div className="space-y-6">
          {ctx.isAdmin && (
            <Panel title="Add a holiday">
              <HrForm action={addHolidayAction} submitLabel="Add holiday" fields={[{ name: "day", label: "Date", type: "date" }, { name: "name", label: "Name", placeholder: "Diwali" }]} />
            </Panel>
          )}
          <Panel title="Leave types" padded={false}>
            <ul className="divide-y divide-line">
              {types.map((t) => <li key={t.id} className="flex justify-between px-5 py-3 text-sm"><span className="text-ink">{t.name}{!t.paid && <span className="text-ink-muted"> · unpaid</span>}</span><span className="tabular-nums text-ink-soft">{t.annualDays} days / year</span></li>)}
            </ul>
            {ctx.isAdmin && (
              <div className="border-t border-line p-5">
                <HrForm action={addLeaveTypeAction} submitLabel="Add leave type" fields={[{ name: "name", label: "Name", placeholder: "Maternity Leave" }, { name: "annualDays", label: "Days per year", type: "number", defaultValue: "12" }, { name: "paid", label: "Paid leave", type: "checkbox", defaultValue: "on" }]} />
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
