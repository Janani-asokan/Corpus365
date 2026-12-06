import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getListingForEditor } from "@/server/services/listing.service";
import { mediaUrl } from "@/server/services/media.service";
import { removeScreenshotAction } from "@/server/actions/developer.actions";
import { isEditableByDeveloper, submissionProblems } from "@/domain/marketplace";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { ListingForm } from "@/components/developer/listing-form";
import { UploadForm } from "@/components/developer/media-forms";
import { WorkflowPanel } from "@/components/developer/workflow-panel";
import { ReleaseForm } from "@/components/developer/release-form";
import { AppLogo } from "@/components/catalog/app-logo";

export const metadata: Metadata = { title: "Manage application" };

export default async function ManageListingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const user = await requireUser(["developer"]);
  const listing = await getListingForEditor(user, (await params).id);
  if (!listing) notFound();
  const { created } = await searchParams;
  const { product, plans, screenshots, releases } = listing;
  const editable = isEditableByDeveloper(product.listingStatus);
  const price = (interval: "month" | "year") => plans.find((p) => p.interval === interval)?.price ?? null;
  const problems = submissionProblems({ ...product, screenshotCount: screenshots.length, hasPricing: plans.length > 0 });

  return (
    <>
      <PageHeader title={product.name} description={`/marketplace/${product.slug}`} />
      {created && <Alert tone="success" title="Draft created" className="mb-6">Now add a logo and at least one screenshot, then submit for review.</Alert>}
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Logo and screenshots" description="PNG, JPEG or WebP, up to 2 MB each. Show the real product." />
            <div className="space-y-6 p-5">
              <div className="flex flex-wrap items-center gap-4">
                <AppLogo product={product} size="lg" />
                <UploadForm productId={product.id} kind="logo" disabled={!editable} />
              </div>
              <div>
                {screenshots.length > 0 && (
                  <ul className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {screenshots.map((s) => (
                      <li key={s.id} className="overflow-hidden rounded-lg border border-line">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={mediaUrl(s.assetId)!} alt={s.caption ?? "Screenshot"} className="aspect-[16/10] w-full bg-paper object-cover" />
                        <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                          <span className="truncate">{s.caption ?? "No caption"}</span>
                          {editable && (
                            <form action={removeScreenshotAction}>
                              <input type="hidden" name="productId" value={product.id} />
                              <input type="hidden" name="screenshotId" value={s.id} />
                              <button type="submit" className="grid size-7 place-items-center rounded text-ink-muted hover:bg-danger-tint hover:text-danger" aria-label="Remove screenshot"><Trash2 className="size-3.5" aria-hidden /></button>
                            </form>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <UploadForm productId={product.id} kind="screenshot" disabled={!editable} />
              </div>
              <div className="border-t border-line pt-5">
                <p className="mb-2 text-sm font-medium text-ink">Documentation (PDF, up to 5 MB)</p>
                {product.documentationAssetId && <a href={mediaUrl(product.documentationAssetId)!} target="_blank" rel="noopener noreferrer" className="mb-2 inline-block text-sm font-medium text-brand hover:underline">Current document</a>}
                <UploadForm productId={product.id} kind="documentation" disabled={!editable} />
              </div>
            </div>
          </Card>

          <Card className="p-6 sm:p-8">
            {!editable && <Alert tone="info" className="mb-6">{product.listingStatus === "in_review" ? "Editing is paused while the application is under review." : "This application is suspended and can't be edited."}</Alert>}
            <ListingForm
              disabled={!editable}
              defaults={{
                id: product.id, name: product.name, tagline: product.tagline, description: product.description, category: product.category,
                industries: product.industries, features: product.features, websiteUrl: product.websiteUrl, documentationUrl: product.documentationUrl,
                demoVideoUrl: product.demoVideoUrl, supportEmail: product.supportEmail, supportUrl: product.supportUrl, systemRequirements: product.systemRequirements,
                trialDays: product.trialDays, monthlyPrice: price("month"), yearlyPrice: price("year"),
              }}
            />
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <WorkflowPanel productId={product.id} slug={product.slug} status={product.listingStatus} reviewNote={product.reviewNote} problems={problems} />
          <Card className="p-5">
            <h2 className="font-semibold">Versions and release notes</h2>
            {releases.length > 0 && (
              <ul className="mt-3 space-y-2 text-sm">
                {releases.slice(0, 5).map((r) => <li key={r.id}><span className="font-medium text-ink">v{r.version}</span> · {formatDate(r.releasedAt)}</li>)}
              </ul>
            )}
            <div className="mt-4"><ReleaseForm productId={product.id} /></div>
          </Card>
        </div>
      </div>
    </>
  );
}
