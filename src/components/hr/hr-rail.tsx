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
    <nav aria-label="Corpus365 HR" className="no-print border-b border-white/10 bg-[#10243f] lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:w-[88px] lg:border-r lg:border-b-0 lg:pt-16">
      <ul className="flex gap-1 overflow-x-auto px-2 py-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-2 lg:py-3">
        {items.map(({ href, label, Icon }) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:flex-col lg:gap-1 lg:px-1 lg:py-2.5 lg:text-center lg:text-[11px] lg:leading-tight",
                active(href) && "bg-white/12 text-white lg:bg-brand",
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
