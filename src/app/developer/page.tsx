import type { Metadata } from "next";
import Link from "next/link";
import { AppWindow, Eye, FlaskConical, MessageSquare, Plus, RefreshCw } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getDeveloperProfile } from "@/server/services/developer.service";
import { developerStats, listEnquiriesForDeveloper } from "@/server/services/engagement.service";
import { listDeveloperListings } from "@/server/services/listing.service";
import { LISTING_STATUS_LABEL } from "@/domain/marketplace";
import { formatCount, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { Card, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { LinkButton } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ViewsChart } from "@/components/developer/views-chart";

export const metadata: Metadata = { title: "Publisher console" };

export default async function DeveloperOverviewPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser(["developer"]);
  const { welcome } = await searchParams;
  const [profile, stats, listings, enquiries] = await Promise.all([getDeveloperProfile(user.id), developerStats(user.id), listDeveloperListings(user.id), listEnquiriesForDeveloper(user.id)]);

  return (
    <>
      <PageHeader eyebrow="Publisher console" title={profile?.displayName ?? user.name} actions={<LinkButton href="/developer/apps/new"><Plus className="size-4" aria-hidden />Submit application</LinkButton>} />
      {welcome && <Alert tone="success" title="Your publisher account is ready" className="mb-6">Submit your first application: add the details, a logo and screenshots, then send it for review.</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Published applications" value={stats.listings.published} icon={<AppWindow className="size-4" />} hint={stats.listings.inReview ? `${stats.listings.inReview} under review` : `${stats.listings.total} in total`} />
        <Stat label="Application views" value={formatCount(stats.views.total)} icon={<Eye className="size-4" />} hint={`${formatCount(stats.views.last30)} in the last 30 days`} />
        <Stat label="Customer enquiries" value={stats.enquiries} icon={<MessageSquare className="size-4" />} />
        <Stat label="Trial registrations" value={stats.trials} icon={<FlaskConical className="size-4" />} />
        <Stat label="Subscription conversions" value={stats.conversions} icon={<RefreshCw className="size-4" />} hint={`${stats.activeSubscriptions} active subscriptions`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold">Views, last 30 days</h2>
          <ViewsChart daily={stats.daily} />
        </Card>
        <Card>
          <CardHeader title="Your applications" action={<Link href="/developer/apps" className="text-sm font-medium text-brand hover:underline">Manage</Link>} />
          {listings.length === 0 ? (
            <EmptyState title="No applications yet" action={<LinkButton href="/developer/apps/new" size="sm">Submit your first</LinkButton>}>Drafts are private until you submit them for review.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {listings.slice(0, 6).map((l) => (
                <li key={l.id}>
                  <Link href={`/developer/apps/${l.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-paper">
                    <span className="truncate font-medium text-ink">{l.name}</span>
                    <StatusBadge status={l.listingStatus === "in_review" ? "pending" : l.listingStatus === "published" ? "live" : l.listingStatus} label={LISTING_STATUS_LABEL[l.listingStatus]} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Latest enquiries" action={<Link href="/developer/interest" className="text-sm font-medium text-brand hover:underline">View all</Link>} />
        {enquiries.length === 0 ? (
          <p className="px-5 py-6 text-sm">Enquiries from prospective customers will appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {enquiries.slice(0, 5).map(({ enquiry, productName }) => (
              <li key={enquiry.id} className="px-5 py-3 text-sm">
                <p className="font-medium text-ink">{enquiry.name}{enquiry.company && ` · ${enquiry.company}`} <span className="font-normal text-ink-muted">about {productName} · {formatDate(enquiry.createdAt)}</span></p>
                <p className="mt-0.5 line-clamp-1">{enquiry.message}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
