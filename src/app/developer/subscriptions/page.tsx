import type { Metadata } from "next";
import { requireUser } from "@/server/auth/guards";
import { developerSubscribers } from "@/server/services/engagement.service";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Subscriptions" };

export default async function DeveloperSubscriptionsPage() {
  const user = await requireUser(["developer"]);
  const rows = await developerSubscribers(user.id);
  return (
    <>
      <PageHeader title="Subscriptions" description="Customers using your applications through Corpus365. Use the licence key to match them to accounts in your application. Use their details only to provide and support your application." />
      <Card>
        {rows.length === 0 ? <EmptyState title="No subscribers yet">Trials and subscriptions appear here as customers sign up.</EmptyState> : (
          <Table>
            <thead><tr><Th>Customer</Th><Th>Application</Th><Th>Plan</Th><Th>Status</Th><Th>Period ends</Th><Th>Licence key</Th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.subscription.id}>
                  <Td><p className="font-medium text-ink">{r.company ?? r.customer}</p><p className="text-xs">{r.customer} · {r.email}</p></Td>
                  <Td>{r.productName}</Td>
                  <Td>{r.planName ?? "Free trial"}</Td>
                  <Td><StatusBadge status={r.subscription.status} /></Td>
                  <Td className="whitespace-nowrap">{formatDate(r.subscription.currentPeriodEnd)}</Td>
                  <Td className="font-mono text-xs">{r.subscription.licenseKey}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
