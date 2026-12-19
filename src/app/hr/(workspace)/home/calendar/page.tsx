import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { reportScope } from "@/server/hr/reports.service";
import { attendanceBetween, holidays, onLeave } from "@/server/hr/time-off.service";
import { addDays, formatDay, todayIn, weekStart, weekday } from "@/domain/hr";
import { HomeTabs } from "@/components/hr/home-tabs";
import { PageTitle } from "@/components/hr/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Calendar" };

const monthEnd = (m: string) => addDays(`${nextMonth(m)}-01`, -1);
function nextMonth(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return mo === 12 ? `${y! + 1}-01` : `${y}-${String(mo! + 1).padStart(2, "0")}`;
}
function prevMonth(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return mo === 1 ? `${y! - 1}-12` : `${y}-${String(mo! - 1).padStart(2, "0")}`;
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: requested } = await searchParams;
  const ctx = await requireHr();
  const today = todayIn();
  const month = requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : today.slice(0, 7);
  const first = `${month}-01`;
  const last = monthEnd(month);
  const gridStart = weekStart(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)).filter((d, i) => i < 35 || d <= addDays(weekStart(last), 6));
  const scope = await reportScope(ctx);
  const [hol, away, mine] = await Promise.all([holidays(ctx.org.id, gridStart, cells.at(-1)), onLeave(ctx.org.id, gridStart, cells.at(-1)!), attendanceBetween([ctx.me.id], gridStart, cells.at(-1)!)]);
  const visibleLeave = away.filter((a) => scope.includes(a.employeeId));
  return (
    <>
      <HomeTabs />
      <PageTitle
        title={formatDay(first, { month: "long", year: "numeric" })}
        actions={<div className="flex gap-2">
          <Link href={`/hr/home/calendar?month=${prevMonth(month)}`} aria-label="Previous month" className="grid size-9 place-items-center rounded-lg border border-line bg-white hover:bg-paper"><ChevronLeft className="size-4" /></Link>
          <Link href="/hr/home/calendar" className="grid h-9 place-items-center rounded-lg border border-line bg-white px-3 text-sm font-medium hover:bg-paper">Today</Link>
          <Link href={`/hr/home/calendar?month=${nextMonth(month)}`} aria-label="Next month" className="grid size-9 place-items-center rounded-lg border border-line bg-white hover:bg-paper"><ChevronRight className="size-4" /></Link>
        </div>}
      />
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
        <div className="grid min-w-[760px] grid-cols-7">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="border-b border-line bg-paper/60 px-3 py-2 text-xs font-medium text-ink-muted uppercase">{d}</div>)}
          {cells.map((d) => {
            const h = hol.find((x) => x.day === d);
            const leaves = visibleLeave.filter((l) => l.fromDate <= d && l.toDate >= d);
            const off = ctx.org.weeklyOffs.includes(weekday(d));
            return (
              <div key={d} className={cn("min-h-28 border-r border-b border-line/70 p-2", d.slice(0, 7) !== month && "bg-paper/40 text-ink-muted", off && "bg-paper/70")}>
                <div className="flex items-center justify-between">
                  <span className={cn("grid size-7 place-items-center rounded-full text-sm", d === today ? "bg-brand font-medium text-white" : "text-ink")}>{Number(d.slice(8))}</span>
                  {mine.some((a) => a.day === d) && <span className="size-2 rounded-full bg-brand" title="You checked in" />}
                </div>
                <div className="mt-1 space-y-1">
                  {h && <p className="truncate rounded bg-brand-tint px-1.5 py-0.5 text-[11px] font-medium text-brand">{h.name}</p>}
                  {leaves.slice(0, 3).map((l, i) => <p key={i} className="truncate rounded bg-info-tint px-1.5 py-0.5 text-[11px] text-info">{l.employeeId === ctx.me.id ? "You" : l.name} · {l.type}</p>)}
                  {leaves.length > 3 && <p className="text-[11px] text-ink-muted">+{leaves.length - 3} more</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="flex flex-wrap gap-4 text-xs text-ink-muted"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand" /> You checked in</span><span className="flex items-center gap-1.5"><span className="size-3 rounded bg-brand-tint" /> Holiday</span><span className="flex items-center gap-1.5"><span className="size-3 rounded bg-info-tint" /> Leave{scope.length > 1 ? " (you and your team)" : ""}</span></p>
    </>
  );
}
