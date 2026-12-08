import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth/guards";
import { developerAppAnalytics, developerStats } from "@/server/services/engagement.service";
import { LISTING_STATUS_LABEL } from "@/domain/marketplace";
import { formatCount } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { ViewsChart } from "@/components/developer/views-chart";

export const metadata: Metadata = { title: "Application analytics" };

export default async function DeveloperAnalyticsPage() {
  const user = await requireUser(["developer"]);
  const [stats, apps] = await Promise.all([developerStats(user.id), developerAppAnalytics(user.id)]);
  const conversion = stats.trials ? Math.round((stats.conversions / stats.trials) * 100) : null;
  return (
    <>
      <PageHeader title="Application analytics" description="Views are counted per product page visit. Trials and subscriptions come from Corpus365 checkout." />
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">All applications: views, last 30 days</h2>
          <p className="text-sm">{formatCount(stats.views.last30)} views · {conversion === null ? "no trials yet" : `${conversion}% of trials converted`}</p>
        </div>
        <ViewsChart daily={stats.daily} />
      </Card>
      <Card className="mt-6">
        <CardHeader title="By application" />
        {apps.length === 0 ? <EmptyState title="No applications yet" /> : (
          <Table>
            <thead><tr><Th>Application</Th><Th>Status</Th><Th className="text-right">Views (30d)</Th><Th className="text-right">Views (all)</Th><Th className="text-right">Enquiries</Th><Th className="text-right">Trials</Th><Th className="text-right">Active subs</Th></tr></thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <Td><Link href={`/developer/apps/${a.id}`} className="font-medium text-ink hover:text-brand">{a.name}</Link></Td>
                  <Td>{LISTING_STATUS_LABEL[a.status]}</Td>
                  <Td className="text-right tabular-nums">{formatCount(a.views30)}</Td>
                  <Td className="text-right tabular-nums">{formatCount(a.viewsTotal)}</Td>
                  <Td className="text-right tabular-nums">{a.enquiries}</Td>
                  <Td className="text-right tabular-nums">{a.trials}</Td>
                  <Td className="text-right tabular-nums">{a.active}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
