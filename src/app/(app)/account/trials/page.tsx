import type { Metadata } from "next";
import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { customerAppsWithProducts } from "@/server/services/engagement.service";
import { daysUntil, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { AppLogo } from "@/components/catalog/app-logo";

export const metadata: Metadata = { title: "Trial applications" };

export default async function TrialsPage() {
  const user = await requireUser(["client"]);
  const rows = await customerAppsWithProducts(user.id, true);
  return (
    <>
      <PageHeader title="Trial applications" description="Free trials you've started. Choose a plan before a trial ends to keep your data and access." />
      {rows.length === 0 ? (
        <Card><EmptyState icon={<FlaskConical className="size-5" />} title="No trials yet" action={<LinkButton href="/marketplace?type=app">Find an application</LinkButton>}>Many applications offer a free trial with no payment needed.</EmptyState></Card>
      ) : (
        <ul className="space-y-4">
          {rows.map(({ subscription, product }) => {
            const trialing = subscription.status === "trialing";
            const days = daysUntil(subscription.currentPeriodEnd);
            return (
              <li key={subscription.id}>
                <Card className="flex flex-wrap items-center gap-4 p-5">
                  <AppLogo product={product} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/marketplace/${product.slug}`} className="font-semibold text-ink hover:text-brand">{product.name}</Link>
                    <p className="text-sm">
                      {trialing ? `Trial ends ${formatDate(subscription.currentPeriodEnd)}${days >= 0 ? ` · ${days} day${days === 1 ? "" : "s"} left` : ""}` : subscription.planId ? "Converted to a paid subscription" : "Trial ended"}
                    </p>
                  </div>
                  <StatusBadge status={trialing ? "trialing" : subscription.planId ? "active" : "expired"} label={trialing ? "On trial" : subscription.planId ? "Subscribed" : "Ended"} />
                  {!subscription.planId && <LinkButton href={`/marketplace/${product.slug}`} size="sm">Choose a plan</LinkButton>}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
