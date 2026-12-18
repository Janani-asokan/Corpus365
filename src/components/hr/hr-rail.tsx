"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Clock3, Grid3X3, House, LayoutGrid, Timer, UserPlus } from "lucide-react";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/hr/home", label: "Home", Icon: House },
  { href: "/hr/onboarding", label: "Onboarding", Icon: UserPlus, adminOnly: true },
  { href: "/hr/leave", label: "Leave Tracker", Icon: CalendarDays },
  { href: "/hr/attendance", label: "Attendance", Icon: Clock3 },
  { href: "/hr/time", label: "Time Tracker", Icon: Timer },
  { href: "/hr/operations", label: "Operations", Icon: LayoutGrid },
  { href: "/hr/reports", label: "Reports", Icon: BarChart3 },
  { href: "/hr/more", label: "More", Icon: Grid3X3 },
];

/** Dark left rail on desktop; a scrollable strip under the header on phones. */
export function HrRail({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => !i.adminOnly || isAdmin);
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <nav aria-label="Corpus365 HR" className="no-print border-b border-white/10 bg-[linear-gradient(180deg,#0d1f38,#10243f_60%,#1a1f3a)] lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:w-[88px] lg:border-r lg:border-b-0 lg:pt-16">
      <ul className="flex gap-1 overflow-x-auto px-2 py-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-2 lg:py-3">
        {items.map(({ href, label, Icon }) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-white/70 transition hover:bg-white/10 lg:hover:-translate-y-0.5 hover:text-white lg:flex-col lg:gap-1 lg:px-1 lg:py-2.5 lg:text-center lg:text-[11px] lg:leading-tight",
                active(href) && "bg-white/12 text-white lg:bg-[radial-gradient(circle_at_30%_20%,#ff7a3d,#d82602_60%,#a51d00)] lg:shadow-[0_10px_22px_-8px_rgb(216_38_2/0.8),inset_0_1px_0_rgb(255_255_255/0.25)]",
              )}
            >
              <Icon className="size-4 shrink-0 lg:size-5" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
