import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { REPORTS } from "@/server/hr/reports.service";
import { PageTitle } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  const ctx = await requireHr();
  const groups = [...new Set(REPORTS.map((r) => r.group))];
  return (
    <>
      <PageTitle title="Reports" description={ctx.isAdmin ? "Covering everyone in the organisation." : "Covering you and the people who report to you."} />
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <section key={g} className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
            <h2 className="border-b border-line px-5 py-3.5 text-[15px] font-medium text-ink">{g}</h2>
            <ul className="divide-y divide-line">
              {REPORTS.filter((r) => r.group === g).map((r) => (
                <li key={r.slug}>
                  <Link href={`/hr/reports/${r.slug}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper">
                    <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-brand">{r.title}</span><span className="block text-xs text-ink-muted">{r.description}</span></span>
                    <ChevronRight className="size-4 text-ink-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
