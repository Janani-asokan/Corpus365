import type { Metadata } from "next";
import { LifeBuoy } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { customerAppsWithProducts, listSupportForCustomer } from "@/server/services/engagement.service";
import { closeSupportAction } from "@/server/actions/marketplace.actions";
import { formatDate, humanize } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import { SupportRequestForm } from "@/components/forms/support-request-form";

export const metadata: Metadata = { title: "Support requests" };

export default async function SupportRequestsPage() {
  const user = await requireUser(["client"]);
  const [requests, apps] = await Promise.all([listSupportForCustomer(user.id), customerAppsWithProducts(user.id)]);
  const appOptions = [...new Map(apps.map(({ product }) => [product.id, { id: product.id, name: product.name }])).values()];
  return (
    <>
      <PageHeader title="Support requests" description="Get help with an application or your account." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader title="Your requests" />
          {requests.length === 0 ? <EmptyState icon={<LifeBuoy className="size-5" />} title="No support requests" /> : (
            <ul className="divide-y divide-line">
              {requests.map(({ request, productName }) => (
                <li key={request.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-ink">{request.subject}</p>
                    <StatusBadge status={request.status === "open" ? "pending" : request.status === "answered" ? "active" : "closed"} label={humanize(request.status)} />
                  </div>
                  <p className="text-xs">{productName ?? "Corpus365"} · {formatDate(request.createdAt)}</p>
                  <p className="mt-2 text-sm whitespace-pre-line">{request.message}</p>
                  {request.response && <p className="mt-3 rounded-lg bg-brand-tint p-3 text-sm whitespace-pre-line text-ink"><span className="font-medium">Reply ({formatDate(request.respondedAt)}):</span> {request.response}</p>}
                  {request.status !== "closed" && (
                    <form action={closeSupportAction} className="mt-3">
                      <input type="hidden" name="requestId" value={request.id} />
                      <button type="submit" className={buttonStyles({ variant: "ghost", size: "sm" })}>Mark as resolved</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5 xl:self-start">
          <h2 className="mb-4 font-semibold">New request</h2>
          <SupportRequestForm apps={appOptions} />
        </Card>
      </div>
    </>
  );
}
