import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, PartyPopper, Sparkles } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { employeeProfile, reportees } from "@/server/hr/org.service";
import { attendanceBetween, holidays, leaveBalances, leaveRequests, todayEntry } from "@/server/hr/time-off.service";
import { posts, tasks } from "@/server/hr/people.service";
import { addDays, dayStatus, formatDay, formatMinutes, shiftMinutes, timeIn, todayIn, weekStart } from "@/domain/hr";
import { HomeTabs } from "@/components/hr/home-tabs";
import { CheckInCard } from "@/components/hr/check-in-card";
import { Avatar, Empty, HrStatus, Panel } from "@/components/hr/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "My Space" };

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function greeting() {
  const hour = Number(timeIn(new Date()).slice(0, 2));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function HrHomePage({ searchParams }: { searchParams: Promise<{ welcome?: string; denied?: string }> }) {
  const params = await searchParams;
  const ctx = await requireHr();
  const today = todayIn();
  const start = weekStart(today);
  const end = addDays(start, 6);
  const [profile, entry, team, feed, upcoming, balances, week, myLeave, myTasks] = await Promise.all([
    employeeProfile(ctx.org.id, ctx.me.id),
    todayEntry(ctx.me.id),
    reportees(ctx.me.id),
    posts(ctx.org.id, 6),
    holidays(ctx.org.id, today, addDays(today, 120)),
    leaveBalances(ctx.org.id, [ctx.me.id]),
    attendanceBetween([ctx.me.id], start, end),
    leaveRequests([ctx.me.id], { status: "approved", from: start, to: end }),
    tasks(ctx, "mine"),
  ]);
  const shift = profile?.shift;
  const holidaySet = new Map(upcoming.map((h) => [h.day, h.name]));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const openTasks = myTasks.filter((x) => x.task.status === "open").slice(0, 5);

  return (
    <>
      <HomeTabs />
      {params.welcome && (
        <div className="rounded-xl border border-brand/30 bg-brand-tint px-5 py-4 text-sm text-ink">
          <p className="font-medium">Your organisation is ready.</p>
          <p className="mt-0.5 text-ink-soft">Next: <Link href="/hr/employees/new" className="font-medium text-brand underline">add your employees</Link>, set <Link href="/hr/leave/holidays" className="font-medium text-brand underline">holidays</Link> and check the <Link href="/hr/attendance/shifts" className="font-medium text-brand underline">shift timings</Link>.</p>
        </div>
      )}
      {params.denied && <p className="rounded-lg bg-warning-tint px-4 py-3 text-sm text-warning">That page is for HR administrators.</p>}

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Left column: profile + reportees */}
        <div className="space-y-6">
          <section data-reveal className="overflow-hidden rounded-xl border border-line bg-white shadow-[0_24px_50px_-30px_rgb(13_31_56/0.45)]">
            <div className="relative h-24 overflow-hidden bg-[linear-gradient(120deg,#0d1f38,#10243f_45%,#d82602)]"><div aria-hidden className="floor-3d" /></div>
            <div className="relative -mt-10 px-5 pb-5 text-center">
              <div className="flex justify-center"><span className="animate-float-a rounded-full shadow-[0_18px_30px_-10px_rgb(13_31_56/0.55)] ring-4 ring-white"><Avatar name={ctx.me.name} size="xl" /></span></div>
              <p className="mt-3 text-lg font-medium text-ink">{ctx.me.name}</p>
              <p className="text-sm text-ink-muted">{ctx.me.code} · {ctx.me.designation}</p>
              {profile?.department && <p className="text-xs text-ink-muted">{profile.department}</p>}
              <div className="mt-5 border-t border-line pt-5">
                <CheckInCard checkIn={entry?.checkIn.toISOString() ?? null} checkOut={entry?.checkOut?.toISOString() ?? null} />
              </div>
            </div>
          </section>

          <Panel title={`Reportees${team.length ? ` (${team.length})` : ""}`} padded={false}>
            {team.length === 0 ? <Empty>No one reports to you.</Empty> : (
              <ul className="divide-y divide-line">
                {team.slice(0, 8).map((r) => (
                  <li key={r.id}>
                    <Link href={`/hr/employees/${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper">
                      <Avatar name={r.name} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink">{r.name}</span>
                        <span className="block truncate text-xs text-ink-muted">{r.code} · {r.designation}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-6">
          <div className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card px-6 py-5">
            <p className="text-xl font-medium text-ink">{greeting()}, {ctx.me.name.split(" ")[0]}</p>
            <p className="mt-1 text-sm text-ink-muted">Have a productive day. {formatDay(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
          </div>

          <Panel title="Work schedule" action={<span className="text-xs text-ink-muted">{formatDay(start)} – {formatDay(end)}</span>}>
            <p className="mb-4 text-sm text-ink-soft">
              {shift ? <>{shift.name} shift · {shift.startTime} – {shift.endTime} ({formatMinutes(shiftMinutes(shift.startTime, shift.endTime))})</> : "No shift assigned yet."}
            </p>
            <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {days.map((d) => {
                const att = week.find((w) => w.day === d);
                const status = dayStatus({ day: d, today, weeklyOffs: ctx.org.weeklyOffs, holiday: holidaySet.has(d), onLeave: myLeave.some((l) => l.request.fromDate <= d && l.request.toDate >= d), checkedIn: Boolean(att), joined: ctx.me.dateOfJoining });
                return (
                  <li key={d} className={cn("rounded-lg border px-1 py-2.5 text-center", d === today ? "border-brand bg-brand-tint" : "border-line")}>
                    <p className="text-[11px] font-medium text-ink-muted uppercase">{DAY_NAMES[new Date(`${d}T00:00:00Z`).getUTCDay()]}</p>
                    <p className="text-lg font-medium text-ink">{Number(d.slice(8))}</p>
                    <p className={cn("mt-0.5 truncate text-[10px] font-medium sm:text-[11px]", status === "present" ? "text-brand" : status === "absent" ? "text-danger" : status === "weekend" || status === "not_joined" ? "text-ink-muted" : status === "upcoming" ? "text-ink-soft" : "text-info")}>
                      {status === "present" && att ? timeIn(att.checkIn) : status === "upcoming" ? (shift?.startTime ?? "—") : status === "holiday" ? "Holiday" : status === "weekend" ? "Off" : status === "leave" ? "Leave" : status === "not_joined" ? "—" : "Absent"}
                    </p>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="Leave balance" action={<Link href="/hr/leave" className="text-sm font-medium text-brand">Apply leave</Link>}>
              <ul className="grid grid-cols-2 gap-3">
                {balances.types.map((type) => {
                  const row = balances.rows.find((r) => r.typeId === type.id);
                  const left = type.annualDays - (row?.booked ?? 0) - (row?.pending ?? 0);
                  return (
                    <li key={type.id} className="rounded-lg bg-paper px-3 py-2.5">
                      <p className="truncate text-xs text-ink-muted">{type.name}</p>
                      <p className="text-lg font-medium text-ink tabular-nums">{left}<span className="text-xs font-normal text-ink-muted"> / {type.annualDays} days</span></p>
                    </li>
                  );
                })}
              </ul>
            </Panel>

            <Panel title="Upcoming holidays" padded={false}>
              {upcoming.length === 0 ? <Empty>No holidays added yet.</Empty> : (
                <ul className="divide-y divide-line">
                  {upcoming.slice(0, 5).map((h) => (
                    <li key={h.id} className="flex items-center gap-3 px-5 py-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand"><PartyPopper className="size-4" aria-hidden /></span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink">{h.name}</span>
                        <span className="block text-xs text-ink-muted">{formatDay(h.day, { weekday: "long", day: "numeric", month: "short" })}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="Activities" action={<Link href="/hr/engagement" className="text-sm font-medium text-brand">View all</Link>} padded={false}>
              {feed.length === 0 ? <Empty>No announcements yet.</Empty> : (
                <ul className="divide-y divide-line">
                  {feed.map(({ post, author, about }) => (
                    <li key={post.id} className="flex gap-3 px-5 py-3.5">
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", post.kind === "praise" ? "bg-[#fdf2f8] text-[#db2777]" : "bg-info-tint text-info")}>
                        {post.kind === "praise" ? <Sparkles className="size-4" aria-hidden /> : <Megaphone className="size-4" aria-hidden />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink">{post.kind === "praise" ? `${author} praised ${about}` : post.title}</span>
                        <span className="line-clamp-2 block text-sm text-ink-soft">{post.kind === "praise" ? post.title : post.body}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="My tasks" action={<Link href="/hr/tasks" className="text-sm font-medium text-brand">All tasks</Link>} padded={false}>
              {openTasks.length === 0 ? <Empty>Nothing on your list.</Empty> : (
                <ul className="divide-y divide-line">
                  {openTasks.map(({ task, creator }) => (
                    <li key={task.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink">{task.title}</span>
                        <span className="block text-xs text-ink-muted">{creator ? `From ${creator}` : "Personal"}{task.dueDate ? ` · due ${formatDay(task.dueDate)}` : ""}</span>
                      </span>
                      <HrStatus status={task.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
