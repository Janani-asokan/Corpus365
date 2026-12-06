import type { Metadata } from "next";
import { requireUser } from "@/server/auth/guards";
import { developerSales } from "@/server/services/engagement.service";
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { Card, CardHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Earnings" };

export default async function DeveloperEarningsPage() {
  const user = await requireUser(["developer"]);
  const sales = await developerSales(user.id);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const gross = sales.reduce((n, s) => n + s.item.lineTotal, 0);
  const month = sales.filter((s) => s.paidAt && s.paidAt >= monthStart).reduce((n, s) => n + s.item.lineTotal, 0);
  const renewals = sales.filter((s) => s.kind === "renewal").reduce((n, s) => n + s.item.lineTotal, 0);
  return (
    <>
      <PageHeader title="Earnings" description="Gross sales of your applications through Corpus365 checkout, excluding GST. Settlement and revenue share follow your publisher agreement." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Gross sales, all time" value={formatMoney(gross)} />
        <Stat label="This month" value={formatMoney(month)} />
        <Stat label="From renewals" value={formatMoney(renewals)} />
      </div>
      <Card className="mt-6">
        <CardHeader title="Sales" />
        {sales.length === 0 ? <EmptyState title="No sales yet">Paid subscriptions and renewals of your applications appear here.</EmptyState> : (
          <Table>
            <thead><tr><Th>Date</Th><Th>Order</Th><Th>Item</Th><Th>Type</Th><Th className="text-right">Amount (excl. GST)</Th></tr></thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.item.id}>
                  <Td className="whitespace-nowrap">{formatDate(s.paidAt)}</Td>
                  <Td className="font-mono text-xs">{s.number}</Td>
                  <Td>{s.item.description}</Td>
                  <Td>{humanize(s.kind)}</Td>
                  <Td className="text-right tabular-nums">{formatMoney(s.item.lineTotal, 2)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
