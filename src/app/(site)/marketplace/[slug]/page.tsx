import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ArrowLeft, BadgeCheck, Bookmark, BookmarkCheck, Check, Clock, Cpu, FileText, Globe, LifeBuoy, Mail, Wrench } from "lucide-react";
import { getProductBySlug } from "@/server/services/catalog.service";
import { publicListingExtras } from "@/server/services/listing.service";
import { canReview, listReviews, myReview, recordView, savedProductIds } from "@/server/services/engagement.service";
import { mediaUrl } from "@/server/services/media.service";
import { getCurrentUser } from "@/server/auth/guards";
import { startTrialAction } from "@/server/actions/shop.actions";
import { toggleSaveAction } from "@/server/actions/marketplace.actions";
import { categoryName, industryName, LISTING_STATUS_LABEL, videoEmbedUrl } from "@/domain/marketplace";
import { yearlySavingPercent } from "@/domain/pricing";
import { formatDate, formatMoney } from "@/lib/format";
import { config } from "@/lib/config";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { ActionForm } from "@/components/ui/action-form";
import { buttonStyles } from "@/components/ui/button";
import { AppPlanForm, HardwareForm } from "@/components/catalog/add-to-cart-form";
import { QuoteForm } from "@/components/catalog/quote-form";
import { AppLogo } from "@/components/catalog/app-logo";
import { AppPreview } from "@/components/catalog/app-preview";
import { RatingSummary, Stars } from "@/components/catalog/rating";
import { EnquiryForm } from "@/components/marketplace/enquiry-form";
import { ReviewForm } from "@/components/marketplace/review-form";
import { CompareButton } from "@/components/marketplace/compare";
import { ScreenshotGallery } from "@/components/marketplace/screenshot-gallery";

type Params = Promise<{ slug: string }>;

/** Public visitors see published listings; the publisher and admins can preview any state. */
async function loadForViewer(slug: string) {
  const user = await getCurrentUser();
  const published = await getProductBySlug(slug);
  if (published) return { product: published, user, preview: false };
  if (!user || (user.role !== "admin" && user.role !== "developer")) return null;
  const draft = await getProductBySlug(slug, { includeUnpublished: true });
  if (!draft || (user.role !== "admin" && draft.developerId !== user.id)) return null;
  return { product: draft, user, preview: true };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Not found", robots: { index: false } };
  const image = mediaUrl(product.screenshotIds[0] ?? product.logoAssetId);
  return {
    title: `${product.name} by ${product.publisher.name}`,
    description: product.tagline,
    alternates: { canonical: `/marketplace/${product.slug}` },
    openGraph: { title: product.name, description: product.tagline, type: "website", url: `/marketplace/${product.slug}`, ...(image ? { images: [image] } : {}) },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const loaded = await loadForViewer((await params).slug);
  if (!loaded) notFound();
  const { product, user, preview } = loaded;
  const isApp = product.type === "app";

  // Count the view after the response is sent (never for previews).
  if (!preview) after(() => recordView(product.id));

  const [extras, reviewRows, saved, eligible, mine] = await Promise.all([
    publicListingExtras(product.id),
    listReviews(product.id),
    user ? savedProductIds(user.id) : Promise.resolve(new Set<string>()),
    user?.role === "client" ? canReview(user.id, product.id) : Promise.resolve(false),
    user?.role === "client" ? myReview(user.id, product.id) : Promise.resolve(null),
  ]);

  const monthly = product.plans.find((p) => p.interval === "month");
  const yearly = product.plans.find((p) => p.interval === "year");
  const saving = monthly && yearly ? yearlySavingPercent(monthly.price, yearly.price) : 0;
  const video = videoEmbedUrl(product.demoVideoUrl);
  const shots = extras.screenshots.map((s) => ({ id: s.id, url: mediaUrl(s.assetId)!, caption: s.caption }));
  const supportEmail = product.supportEmail ?? (product.publisher.firstParty ? config.supportEmail : null);
  const docsUrl = product.documentationAssetId ? mediaUrl(product.documentationAssetId) : product.documentationUrl;

  return (
    <>
      <JsonLd product={product} />
      {preview && (
        <div className="bg-warning-tint">
          <p className="container-page py-2.5 text-sm text-warning">
            <strong>Preview.</strong> This listing is “{LISTING_STATUS_LABEL[product.listingStatus]}” and only visible to its publisher and Corpus365 admins.
          </p>
        </div>
      )}

      {/* Header */}
      <section className="relative overflow-hidden bg-[#0d1f38] text-white/75">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(45%_90%_at_90%_10%,rgb(216_38_2/0.32),transparent_65%),radial-gradient(30%_60%_at_5%_100%,rgb(254_191_18/0.10),transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
        <div className="container-page relative py-8 sm:py-12">
          <Link href={isApp ? "/marketplace?type=app" : "/hardware"} className="inline-flex items-center gap-1 text-sm text-white/70 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden /> {isApp ? "All applications" : "All hardware"}
          </Link>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-5">
              <AppLogo product={product} size="xl" className="logo-3d" />
              <div>
                <p className="eyebrow !text-amber">{categoryName(product.category)}</p>
                <h1 className="mt-1 text-3xl font-bold text-white sm:text-5xl">{product.name}</h1>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm">
                  by{" "}
                  {product.publisher.slug ? (
                    <Link href={`/developers/${product.publisher.slug}`} className="font-medium text-white hover:text-amber">{product.publisher.name}</Link>
                  ) : (
                    <span className="font-medium text-white">{product.publisher.name}</span>
                  )}
                  {product.publisher.verified && <span className="inline-flex items-center gap-1 text-amber"><BadgeCheck className="size-4" aria-hidden />Verified publisher</span>}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <RatingSummary average={product.rating.average} count={product.rating.count} className="rounded-full bg-white px-2.5 py-0.5" />
                  {product.status !== "live" && <StatusBadge status={product.status} />}
                  {isApp && product.trialDays && product.plans.length > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-amber px-2.5 py-0.5 text-xs font-semibold text-ink"><Clock className="size-3.5" aria-hidden />{product.trialDays}-day free trial</span>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {isApp && <CompareButton slug={product.slug} name={product.name} variant="inverse" />}
              {!preview && (
                <form action={toggleSaveAction}>
                  <input type="hidden" name="productId" value={product.id} />
                  <input type="hidden" name="slug" value={product.slug} />
                  <button type="submit" className={buttonStyles({ variant: "inverse", size: "sm" })} aria-pressed={saved.has(product.id)}>
                    {saved.has(product.id) ? <BookmarkCheck className="size-4 text-amber" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
                    {saved.has(product.id) ? "Saved" : "Save"}
                  </button>
                </form>
              )}
              {product.websiteUrl && (
                <a href={product.websiteUrl} target="_blank" rel="noopener noreferrer nofollow" className={buttonStyles({ variant: "inverse", size: "sm" })}>
                  <Globe className="size-4" aria-hidden /> Website
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-12">
          {/* Media */}
          <section aria-label="Screenshots and demo">
            {shots.length > 0 ? (
              <div className="media-3d rounded-[var(--radius-card)]"><ScreenshotGallery shots={shots} name={product.name} /></div>
            ) : (
              <div className="media-3d aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] border border-line">
                <AppPreview category={product.category} type={product.type} name={product.name} />
              </div>
            )}
            {video && (
              <div className="mt-6">
                <h2 className="mb-3 text-lg font-semibold">Product demonstration</h2>
                <div className="aspect-video overflow-hidden rounded-[var(--radius-card)] border border-line bg-ink">
                  <iframe src={video} title={`${product.name} demo video`} className="size-full" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                </div>
              </div>
            )}
          </section>

          <section>
            <h2 className="text-xl font-semibold">Overview</h2>
            <p className="mt-2 text-lg text-ink">{product.tagline}</p>
            <div className="mt-4 space-y-3 leading-relaxed whitespace-pre-line">{product.description}</div>
          </section>

          <section>
            <h2 className="text-xl font-semibold">Key features</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {product.features.map((f, i) => (
                <li key={f} data-reveal style={{ "--reveal-delay": `${(i % 4) * 60}ms` } as React.CSSProperties} className="lift-3d flex gap-3 rounded-xl border border-line bg-white p-4">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-tint"><Check className="size-3.5 text-brand" aria-hidden /></span> <span className="text-ink">{f}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            {product.industries.length > 0 && (
              <div>
                <h2 className="text-base font-semibold">Supported industries</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {product.industries.map((i) => (
                    <li key={i}><Link href={`/marketplace?industry=${i}`} className="rounded-full border border-line px-3 py-1 text-sm hover:border-brand hover:text-brand">{industryName(i)}</Link></li>
                  ))}
                </ul>
              </div>
            )}
            {product.worksWith.length > 0 && (
              <div>
                <h2 className="text-base font-semibold">{isApp ? "Works with" : "Works with these apps"}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {product.worksWith.map((w) => <li key={w} className="rounded-full bg-paper px-3 py-1 text-sm">{w}</li>)}
                </ul>
              </div>
            )}
            {product.systemRequirements && (
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold"><Cpu className="size-4 text-brand" aria-hidden />System requirements</h2>
                <p className="mt-2 text-sm whitespace-pre-line">{product.systemRequirements}</p>
              </div>
            )}
          </section>

          {extras.releases.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">What’s new</h2>
              <ol className="mt-4 space-y-4 border-l-2 border-line pl-5">
                {extras.releases.map((r) => (
                  <li key={r.id}>
                    <p className="font-semibold text-ink">Version {r.version} <span className="font-normal text-ink-muted">· {formatDate(r.releasedAt)}</span></p>
                    <p className="mt-1 text-sm whitespace-pre-line">{r.notes}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {isApp && (
            <section aria-labelledby="reviews">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="reviews" className="text-xl font-semibold">Reviews</h2>
                {product.rating.average !== null && (
                  <p className="flex items-center gap-2"><Stars value={product.rating.average} /><span className="font-semibold text-ink">{product.rating.average.toFixed(1)}</span><span>from {product.rating.count} verified customer{product.rating.count === 1 ? "" : "s"}</span></p>
                )}
              </div>
              <p className="mt-1 text-sm">Only customers who have used {product.name} through Corpus365 can leave a review.</p>
              {reviewRows.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-line-strong p-6 text-center text-sm">No reviews yet.</p>
              ) : (
                <ul className="mt-5 space-y-4">
                  {reviewRows.map(({ review, author, company }) => (
                    <li key={review.id} className="rounded-xl border border-line p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Stars value={review.rating} />
                        <span className="text-xs">{formatDate(review.createdAt)}</span>
                      </div>
                      <p className="mt-2 font-semibold text-ink">{review.title}</p>
                      <p className="mt-1 text-sm whitespace-pre-line">{review.body}</p>
                      <p className="mt-3 text-xs">{author}{company && `, ${company}`} · <span className="text-brand">Verified customer</span></p>
                    </li>
                  ))}
                </ul>
              )}
              {eligible && !preview && (
                <Card className="mt-6 p-5">
                  <h3 className="mb-4 font-semibold">{mine ? "Update your review" : "Review this application"}</h3>
                  <ReviewForm productId={product.id} existing={mine} />
                </Card>
              )}
            </section>
          )}
        </div>

        {/* Purchase sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="glow-border p-6 shadow-[0_30px_60px_-28px_rgb(13_31_56/0.45)]">
            {preview ? (
              <Alert tone="info" title="Preview mode">Buying and trials open once the listing is published.</Alert>
            ) : product.status === "coming_soon" ? (
              <Alert tone="info" title="Coming soon">{product.name} isn’t available to buy yet. Ask the publisher below to hear when it launches.</Alert>
            ) : product.status === "quote_only" ? (
              <>
                <h2 className="text-lg font-semibold">Get a site quote</h2>
                <p className="mt-1 mb-5 text-sm">Priced per site after a quick survey by a local partner.</p>
                <QuoteForm productId={product.id} defaults={user ?? undefined} />
              </>
            ) : isApp && product.plans.length > 0 ? (
              <div className="space-y-6">
                <AppPlanForm
                  productId={product.id}
                  plans={product.plans.map((plan) => ({ id: plan.id, name: plan.name, interval: plan.interval, priceLabel: formatMoney(plan.price), note: plan.interval === "year" && saving > 0 ? `Save ${saving}%` : undefined }))}
                />
                {product.trialDays && (
                  <div className="border-t border-line pt-5">
                    <p className="flex items-center gap-2 text-sm font-medium text-ink"><Clock className="size-4 text-brand" aria-hidden /> Try it free for {product.trialDays} days</p>
                    <p className="mt-1 mb-3 text-sm">No payment needed to start.</p>
                    <ActionForm action={startTrialAction} label="Start free trial" variant="secondary" size="md" pendingLabel="Starting…">
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="slug" value={product.slug} />
                    </ActionForm>
                  </div>
                )}
              </div>
            ) : isApp ? (
              <>
                <h2 className="text-lg font-semibold">Get {product.name}</h2>
                <p className="mt-1 text-sm">Pricing and sign-up are handled by the publisher.</p>
                {product.websiteUrl && (
                  <a href={product.websiteUrl} target="_blank" rel="noopener noreferrer nofollow" className={buttonStyles({ size: "lg", className: "mt-5 w-full" })}>Get Started</a>
                )}
              </>
            ) : product.unitPrice ? (
              <HardwareForm productId={product.id} priceLabel={formatMoney(product.unitPrice)} />
            ) : null}
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold">Support and documentation</h2>
            <ul className="mt-3 space-y-2.5 text-sm">
              {docsUrl && <li><a href={docsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-brand hover:underline"><FileText className="size-4" aria-hidden />Documentation</a></li>}
              {product.supportUrl && <li><a href={product.supportUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 font-medium text-brand hover:underline"><LifeBuoy className="size-4" aria-hidden />Help centre</a></li>}
              {supportEmail && <li className="inline-flex items-center gap-2"><Mail className="size-4 text-brand" aria-hidden /><a href={`mailto:${supportEmail}`} className="hover:underline">{supportEmail}</a></li>}
              {!isApp && <li className="flex gap-2"><Wrench className="size-4 shrink-0 text-brand" aria-hidden />Installed and serviced by a local Corpus365 partner.</li>}
            </ul>
          </Card>

          {!preview && (
            <Card className="p-6">
              <h2 className="text-base font-semibold">Ask the publisher</h2>
              <p className="mt-1 mb-4 text-sm">Questions, a live demo, or a custom quote. Your message goes straight to {product.publisher.name}.</p>
              <EnquiryForm productId={product.id} defaults={user ? { name: user.name, email: user.email, company: user.companyName, phone: user.phone } : undefined} />
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

/** schema.org structured data; ratings only when real reviews exist. */
function JsonLd({ product }: { product: Awaited<ReturnType<typeof getProductBySlug>> & object }) {
  const url = `${config.appUrl}/marketplace/${product.slug}`;
  const offers = product.type === "app"
    ? product.plans.map((p) => ({ "@type": "Offer", price: (p.price / 100).toFixed(2), priceCurrency: "INR", name: p.name, url }))
    : product.unitPrice ? [{ "@type": "Offer", price: (product.unitPrice / 100).toFixed(2), priceCurrency: "INR", url, availability: "https://schema.org/InStock" }] : [];
  const data: Record<string, unknown> = product.type === "app"
    ? { "@context": "https://schema.org", "@type": "SoftwareApplication", name: product.name, description: product.tagline, applicationCategory: "BusinessApplication", operatingSystem: "Web", url, author: { "@type": "Organization", name: product.publisher.name } }
    : { "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.tagline, url, brand: { "@type": "Brand", name: "Corpus365" } };
  if (offers.length) data.offers = offers;
  if (product.rating.average !== null && product.rating.count > 0) {
    data.aggregateRating = { "@type": "AggregateRating", ratingValue: product.rating.average, reviewCount: product.rating.count };
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
