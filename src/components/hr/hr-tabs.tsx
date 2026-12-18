"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";

export type HrTab = { href: string; label: string; exact?: boolean };

/** Section tabs (Overview · Dashboard · Calendar …), underlined when active. */
export function HrTabs({ tabs }: { tabs: HrTab[] }) {
  const pathname = usePathname();
  const isActive = (t: HrTab) => (t.exact ? pathname === t.href : pathname === t.href || pathname.startsWith(`${t.href}/`));
  // The most specific matching tab wins (so /hr/time doesn't light up on /hr/time/jobs).
  const activeHref = tabs.filter(isActive).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <div className="no-print -mx-4 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-6">
        {tabs.map((t) => (
          <li key={t.href} className="shrink-0">
            <Link
              href={t.href}
              aria-current={t.href === activeHref ? "page" : undefined}
              className={cn("block border-b-2 py-3 text-sm font-medium transition-colors", t.href === activeHref ? "border-brand text-brand [text-shadow:0_6px_14px_rgb(216_38_2/0.25)]" : "border-transparent text-ink-muted hover:text-ink")}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** My Data · Team · Organization switch, kept in ?view=. */
export function ViewSwitch({ views }: { views: { key: string; label: string }[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("view") ?? views[0]?.key;
  return (
    <div role="tablist" className="inline-flex rounded-lg border border-line bg-white p-0.5">
      {views.map((v) => (
        <Link
          key={v.key}
          role="tab"
          aria-selected={current === v.key}
          href={v.key === views[0]?.key ? pathname : `${pathname}?view=${v.key}`}
          className={cn("rounded-md px-3.5 py-1.5 text-sm font-medium", current === v.key ? "bg-ink text-white" : "text-ink-muted hover:text-ink")}
        >
          {v.label}
        </Link>
      ))}
    </div>
  );
}
