import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { REPORTS, reportScope } from "@/server/hr/reports.service";
import { formatDay, isIsoDay, todayIn } from "@/domain/hr";
import { Empty, PageTitle, Panel } from "@/components/hr/ui";
import { PrintButton } from "@/components/ui/print-button";
import { Table, Td, Th } from "@/components/ui/table";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: REPORTS.find((r) => r.slug === slug)?.title ?? "Report" };
}

export default async function ReportPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ from?: string; to?: string }> }) {
  const [{ slug }, range] = await Promise.all([params, searchParams]);
  const report = REPORTS.find((r) => r.slug === slug);
  if (!report) notFound();
  const ctx = await requireHr();
  const today = todayIn();
  const from = range.from && isIsoDay(range.from) ? range.from : `${today.slice(0, 7)}-01`;
  const to = range.to && isIsoDay(range.to) && range.to >= from ? range.to : today;
  const table = await report.run(ctx, await reportScope(ctx), from, to);
  return (
    <>
      <Link href="/hr/reports" className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden /> Reports</Link>
      <PageTitle title={report.title} description={`${report.group} · ${report.description}${report.ranged ? ` · ${formatDay(from)} – ${formatDay(to)}` : ""}`} actions={<span className="no-print"><PrintButton /></span>} />
      {report.ranged && (
        <form className="no-print flex flex-wrap items-end gap-3">
          <label className="text-sm"><span className="mb-1 block text-ink-muted">From</span><input type="date" name="from" defaultValue={from} className="h-10 rounded-lg border border-line-strong px-3" /></label>
          <label className="text-sm"><span className="mb-1 block text-ink-muted">To</span><input type="date" name="to" defaultValue={to} className="h-10 rounded-lg border border-line-strong px-3" /></label>
          <button className={buttonStyles({ variant: "secondary" })}>Apply</button>
        </form>
      )}
      <Panel padded={false}>
        {table.rows.length === 0 ? <Empty>No data for this report yet.</Empty> : (
          <Table>
            <thead><tr>{table.columns.map((c, i) => <Th key={c} className={cn(table.numeric?.includes(i) && "text-right")}>{c}</Th>)}</tr></thead>
            <tbody>{table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <Td key={j} className={cn(j === 0 && "font-medium text-ink", table.numeric?.includes(j) && "text-right tabular-nums")}>{cell}</Td>)}</tr>)}</tbody>
          </Table>
        )}
      </Panel>
    </>
  );
}
