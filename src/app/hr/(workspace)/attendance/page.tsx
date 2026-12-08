import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { approvableEmployeeIds, employeeOptions, employeeProfile } from "@/server/hr/org.service";
import { attendanceBetween, holidays, leaveRequests, myRegularisations, onLeave, pendingRegularisations } from "@/server/hr/time-off.service";
import { addDays, dayStatus, formatDay, formatMinutes, isIsoDay, minutesOf, timeIn, todayIn, weekStart } from "@/domain/hr";
import { decideRegularisationAction, regularisationAction } from "@/server/actions/hr.actions";
import { AttendanceTabs } from "@/components/hr/section-tabs";
import { ViewSwitch } from "@/components/hr/hr-tabs";
import { HrForm } from "@/components/hr/hr-form";
import { Decision } from "@/components/hr/decision";
import { Avatar, Empty, HrStatus, PageTitle, Panel } from "@/components/hr/ui";
import { Table, Td, Th } from "@/components/ui/table";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Attendance" };

const LABEL = { present: "Present", absent: "Absent", weekend: "Weekend", holiday: "Holiday", leave: "On leave", upcoming: "—", not_joined: "Not joined" } as const;

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ view?: string; week?: string }> }) {
  const params = await searchParams;
  const ctx = await requireHr();
  const today = todayIn();
  const teamIds = await approvableEmployeeIds(ctx);
  const views = [{ key: "my", label: "My Data" }, ...(teamIds.length && !ctx.isAdmin ? [{ key: "team", label: "Team" }] : []), ...(ctx.isAdmin ? [{ key: "org", label: "Organization" }] : [])];
  const view = views.some((v) => v.key === params.view) ? params.view! : "my";
  return (
    <>
      <AttendanceTabs />
      <PageTitle title="Attendance" actions={views.length > 1 && <ViewSwitch views={views} />} />
      {view === "my" ? <Mine /> : <Presence ids={view === "org" ? (await employeeOptions(ctx.org.id)).map((e) => e.id) : teamIds} />}
    </>
  );

  async function Mine() {
    const start = weekStart(params.week && isIsoDay(params.week) ? params.week : today);
    const end = addDays(start, 6);
    const [profile, entries, hol, leave, corrections] = await Promise.all([
      employeeProfile(ctx.org.id, ctx.me.id),
      attendanceBetween([ctx.me.id], start, end),
      holidays(ctx.org.id, start, end),
      leaveRequests([ctx.me.id], { status: "approved", from: start, to: end }),
      myRegularisations(ctx.me.id),
    ]);
    const shift = profile?.shift;
    const rows = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(start, i);
      const entry = entries.find((e) => e.day === day);
      const holiday = hol.find((h) => h.day === day);
      const status = dayStatus({ day, today, weeklyOffs: ctx.org.weeklyOffs, holiday: Boolean(holiday), onLeave: leave.some((l) => l.request.fromDate <= day && l.request.toDate >= day), checkedIn: Boolean(entry), joined: ctx.me.dateOfJoining });
      const worked = entry ? ((entry.checkOut ?? (day === today ? new Date() : entry.checkIn)).getTime() - entry.checkIn.getTime()) / 60000 : 0;
      const late = entry && shift ? minutesOf(timeIn(entry.checkIn)) - minutesOf(shift.startTime) > shift.graceMinutes : false;
      return { day, entry, holiday, status, worked, late };
    });
    const count = (s: string) => rows.filter((r) => r.status === s).length;
    const total = rows.reduce((s, r) => s + r.worked, 0);
    return (
      <div className="space-y-6">
        <Panel
          title={<span className="flex items-center gap-2">
            <Link href={`/hr/attendance?week=${addDays(start, -7)}`} aria-label="Previous week" className="grid size-8 place-items-center rounded-lg border border-line hover:bg-paper"><ChevronLeft className="size-4" /></Link>
            <span className="px-1">{formatDay(start, { day: "numeric", month: "short" })} – {formatDay(end)}</span>
            <Link href={`/hr/attendance?week=${addDays(start, 7)}`} aria-label="Next week" className="grid size-8 place-items-center rounded-lg border border-line hover:bg-paper"><ChevronRight className="size-4" /></Link>
          </span>}
          action={<span className="hidden text-sm text-ink-muted sm:block">{shift ? `${shift.name} · ${shift.startTime} – ${shift.endTime}` : "No shift"}</span>}
          padded={false}
        >
          <Table>
            <thead><tr><Th>Date</Th><Th>Check-in</Th><Th>Check-out</Th><Th>Shift</Th><Th className="text-right">Hours worked</Th><Th>Status</Th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day} className={cn(r.day === today && "bg-brand-tint/40", (r.status === "weekend" || r.status === "holiday") && "bg-paper/60")}>
                  <Td className="whitespace-nowrap"><span className="font-medium text-ink">{formatDay(r.day, { weekday: "short" })}</span> <span className="text-ink-muted">{formatDay(r.day, { day: "2-digit", month: "short" })}</span></Td>
                  <Td className={cn("tabular-nums", r.late && "text-warning")}>{r.entry ? timeIn(r.entry.checkIn) : "—"}{r.late && <span className="ml-1 text-xs">late</span>}</Td>
                  <Td className="tabular-nums">{r.entry?.checkOut ? timeIn(r.entry.checkOut) : r.entry && r.day === today ? <span className="text-brand">Working</span> : "—"}</Td>
                  <Td className="text-ink-muted">{r.status === "weekend" || r.status === "holiday" ? "—" : shift ? `${shift.startTime}–${shift.endTime}` : "—"}</Td>
                  <Td className="text-right tabular-nums">{r.entry ? formatMinutes(r.worked) : "—"}</Td>
                  <Td>{r.status === "upcoming" ? <span className="text-ink-muted">—</span> : <HrStatus status={r.status} label={r.holiday ? r.holiday.name : LABEL[r.status]} />}{r.entry?.source === "regularised" && <span className="ml-2 text-xs text-ink-muted">corrected</span>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <dl className="grid grid-cols-3 gap-px border-t border-line bg-line sm:grid-cols-6">
            {[["Hours", formatMinutes(total)], ["Present", count("present")], ["Absent", count("absent")], ["Leave", count("leave")], ["Holidays", count("holiday")], ["Weekend", count("weekend")]].map(([k, v]) => (
              <div key={k} className="bg-white px-5 py-3"><dt className="text-xs text-ink-muted">{k}</dt><dd className="text-lg font-medium text-ink tabular-nums">{v}</dd></div>
            ))}
          </dl>
        </Panel>
        <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <Panel title="Correct attendance" className="xl:self-start">
            <HrForm
              action={regularisationAction}
              submitLabel="Send to manager"
              columns={2}
              fields={[
                { name: "day", label: "Date", type: "date", defaultValue: addDays(today, -1), wide: true },
                { name: "checkIn", label: "Check-in", type: "time", defaultValue: shift?.startTime ?? "09:00" },
                { name: "checkOut", label: "Check-out", type: "time", defaultValue: shift?.endTime ?? "18:00" },
                { name: "reason", label: "Reason", type: "textarea", placeholder: "Forgot to check in, was at a client site", wide: true },
              ]}
            />
          </Panel>
          <Panel title="My correction requests" padded={false}>
            {corrections.length === 0 ? <Empty>No corrections requested.</Empty> : (
              <Table>
                <thead><tr><Th>Date</Th><Th>Times</Th><Th>Reason</Th><Th>Status</Th></tr></thead>
                <tbody>{corrections.map((c) => <tr key={c.id}><Td className="whitespace-nowrap">{formatDay(c.day)}</Td><Td className="tabular-nums">{c.checkIn}–{c.checkOut}</Td><Td className="max-w-64 truncate">{c.reason}</Td><Td><HrStatus status={c.status} /></Td></tr>)}</tbody>
              </Table>
            )}
          </Panel>
        </div>
      </div>
    );
  }

  async function Presence({ ids }: { ids: string[] }) {
    const people = (await employeeOptions(ctx.org.id)).filter((p) => ids.includes(p.id));
    const [entries, away, corrections] = await Promise.all([attendanceBetween(ids, today, today), onLeave(ctx.org.id, today, today), pendingRegularisations(ctx)]);
    const present = entries.length;
    const onLeaveIds = new Set(away.map((a) => a.employeeId));
    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Panel title={`Today · ${present} of ${people.length} checked in`} padded={false}>
          {people.length === 0 ? <Empty>No one to show.</Empty> : (
            <Table>
              <thead><tr><Th>Employee</Th><Th>Check-in</Th><Th>Check-out</Th><Th>Status</Th></tr></thead>
              <tbody>
                {people.map((p) => {
                  const e = entries.find((x) => x.employeeId === p.id);
                  const status = e ? "present" : onLeaveIds.has(p.id) ? "leave" : "absent";
                  return (
                    <tr key={p.id}>
                      <Td><span className="flex items-center gap-3"><Avatar name={p.name} size="sm" /><span><span className="block font-medium text-ink">{p.name}</span><span className="text-xs text-ink-muted">{p.code}</span></span></span></Td>
                      <Td className="tabular-nums">{e ? timeIn(e.checkIn) : "—"}</Td>
                      <Td className="tabular-nums">{e?.checkOut ? timeIn(e.checkOut) : "—"}</Td>
                      <Td><HrStatus status={status} label={status === "absent" ? "Not checked in" : LABEL[status]} /></Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Panel>
        <Panel title={`Correction requests (${corrections.length})`} padded={false}>
          {corrections.length === 0 ? <Empty>Nothing to review.</Empty> : (
            <ul className="divide-y divide-line">
              {corrections.map(({ request: c, employee }) => (
                <li key={c.id} className="space-y-2 px-5 py-4">
                  <p className="text-sm font-medium text-ink">{employee} · {formatDay(c.day)} · {c.checkIn}–{c.checkOut}</p>
                  <p className="text-xs text-ink-muted">{c.reason}</p>
                  <Decision action={decideRegularisationAction} id={c.id} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    );
  }
}
