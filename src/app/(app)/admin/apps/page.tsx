import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { listListingsForAdmin } from "@/server/services/listing.service";
import { setFeaturedAction } from "@/server/actions/admin.actions";
import { LISTING_STATUSES, type ListingStatus } from "@/domain/constants";
import { LISTING_STATUS_LABEL, categoryName } from "@/domain/marketplace";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import { AppLogo } from "@/components/catalog/app-logo";
import { ListingReviewForm } from "@/components/admin/listing-review-form";

export const metadata: Metadata = { title: "Application review" };

export default async function AdminAppsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireUser(["admin"]);
  const requested = (await searchParams).status ?? "in_review";
  const status = LISTING_STATUSES.includes(requested as ListingStatus) ? (requested as ListingStatus) : undefined;
  const listings = await listListingsForAdmin(status);

  return (
    <>
      <PageHeader title="Application review" description="Publisher applications. Check that the listing describes a real, working product with accurate screenshots and prices." />
      <nav aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {[...LISTING_STATUSES, "all" as const].map((s) => (
          <Link key={s} href={`/admin/apps?status=${s}`} aria-current={(status ?? "all") === s ? "page" : undefined} className={cn("rounded-full border px-3 py-1.5 text-sm", (status ?? "all") === s ? "border-brand bg-brand-tint font-medium text-brand" : "border-line bg-white hover:border-line-strong")}>
            {s === "all" ? "All" : LISTING_STATUS_LABEL[s]}
          </Link>
        ))}
      </nav>
      {listings.length === 0 ? <Card><EmptyState title="Nothing here">{status === "in_review" ? "No applications waiting for review." : "No applications with this status."}</EmptyState></Card> : (
        <ul className="space-y-4">
          {listings.map(({ product, publisher, publisherVerified, email }) => (
            <li key={product.id}>
              <Card className="grid gap-5 p-5 lg:grid-cols-[1fr_340px]">
                <div className="min-w-0">
                  <div className="flex items-start gap-4">
                    <AppLogo product={product} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold">{product.name}</h2>
                        <StatusBadge status={product.listingStatus === "in_review" ? "pending" : product.listingStatus === "published" ? "live" : product.listingStatus} label={LISTING_STATUS_LABEL[product.listingStatus]} />
                        {product.featured && <StatusBadge status="trial" label="Featured" />}
                      </div>
                      <p className="text-sm">
                        {publisher} {publisherVerified && <BadgeCheck className="inline size-4 text-brand" aria-label="Verified" />} · {email} · {categoryName(product.category)}
                      </p>
                      <p className="mt-2 text-sm">{product.tagline}</p>
                      <p className="mt-1 text-xs">{product.submittedAt ? `Submitted ${formatDate(product.submittedAt)}` : "Not submitted"} · {product.features.length} features</p>
                      {product.reviewNote && <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-xs"><span className="font-medium text-ink">Last note:</span> {product.reviewNote}</p>}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3 text-sm">
                    <Link href={`/marketplace/${product.slug}`} target="_blank" className="inline-flex items-center gap-1 font-medium text-brand hover:underline"><ExternalLink className="size-4" aria-hidden />Preview listing</Link>
                    {product.websiteUrl && <a href={product.websiteUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-ink"><ExternalLink className="size-4" aria-hidden />Publisher website</a>}
                  </div>
                </div>
                <div className="space-y-3 lg:border-l lg:border-line lg:pl-5">
                  {product.listingStatus === "in_review" && <ListingReviewForm productId={product.id} mode="review" />}
                  {(product.listingStatus === "published" || product.listingStatus === "approved") && <ListingReviewForm productId={product.id} mode="live" />}
                  {product.listingStatus === "suspended" && <ListingReviewForm productId={product.id} mode="suspended" />}
                  {product.listingStatus === "published" && (
                    <form action={setFeaturedAction}>
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="featured" value={product.featured ? "false" : "true"} />
                      <button type="submit" className={buttonStyles({ variant: "ghost", size: "sm" })}>{product.featured ? "Remove from featured" : "Feature on homepage"}</button>
                    </form>
                  )}
                  {(product.listingStatus === "draft" || product.listingStatus === "rejected") && <p className="text-sm">Waiting for the publisher.</p>}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
