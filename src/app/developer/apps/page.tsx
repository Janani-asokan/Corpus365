import type { Metadata } from "next";
import Link from "next/link";
import { AppWindow, Plus } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { listDeveloperListings } from "@/server/services/listing.service";
import { LISTING_STATUSES } from "@/domain/constants";
import { LISTING_STATUS_LABEL, categoryName } from "@/domain/marketplace";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/button";
import { AppLogo } from "@/components/catalog/app-logo";

export const metadata: Metadata = { title: "My applications" };

export default async function DeveloperAppsPage() {
  const user = await requireUser(["developer"]);
  const listings = await listDeveloperListings(user.id);
  const counts = new Map(LISTING_STATUSES.map((s) => [s, listings.filter((l) => l.listingStatus === s).length]));

  return (
    <>
      <PageHeader title="My applications" description="Draft, submit, publish and update your listings." actions={<LinkButton href="/developer/apps/new"><Plus className="size-4" aria-hidden />Submit application</LinkButton>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {LISTING_STATUSES.map((s) => <span key={s} className="rounded-full border border-line bg-white px-3 py-1 text-sm">{LISTING_STATUS_LABEL[s]} <span className="font-semibold text-ink">{counts.get(s)}</span></span>)}
      </div>
      <Card>
        {listings.length === 0 ? (
          <EmptyState icon={<AppWindow className="size-5" />} title="No applications yet" action={<LinkButton href="/developer/apps/new">Submit your first application</LinkButton>} />
        ) : (
          <Table>
            <thead><tr><Th>Application</Th><Th>Category</Th><Th>Status</Th><Th>Updated</Th><Th><span className="sr-only">Actions</span></Th></tr></thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.id}>
                  <Td><div className="flex items-center gap-3"><AppLogo product={l} size="sm" /><div><p className="font-medium text-ink">{l.name}</p><p className="text-xs">{l.tagline}</p></div></div></Td>
                  <Td>{categoryName(l.category)}</Td>
                  <Td><StatusBadge status={l.listingStatus === "in_review" ? "pending" : l.listingStatus === "published" ? "live" : l.listingStatus} label={LISTING_STATUS_LABEL[l.listingStatus]} /></Td>
                  <Td className="whitespace-nowrap">{formatDate(l.updatedAt)}</Td>
                  <Td className="text-right"><Link href={`/developer/apps/${l.id}`} className="font-medium text-brand hover:underline">Manage</Link></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
