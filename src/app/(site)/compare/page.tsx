import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Check, Minus } from "lucide-react";
import { getProductBySlug, startingPrice, type ProductWithPlans } from "@/server/services/catalog.service";
import { categoryName, industryName } from "@/domain/marketplace";
import { formatMoney } from "@/lib/format";
import { AppLogo } from "@/components/catalog/app-logo";
import { RatingSummary } from "@/components/catalog/rating";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export const metadata: Metadata = { title: "Compare applications", robots: { index: false }, alternates: { canonical: "/compare" } };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ apps?: string }> }) {
  const slugs = [...new Set(((await searchParams).apps ?? "").split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)))].slice(0, 3);
  const apps = (await Promise.all(slugs.map((s) => getProductBySlug(s)))).filter((p): p is ProductWithPlans => Boolean(p && p.type === "app"));

  if (apps.length < 2) {
    return (
      <>
      <PageHero3D size="sm">
        <p className="eyebrow !text-amber">Compare</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Compare applications</h1>
      </PageHero3D>
      <div className="container-page py-12">
        <EmptyState title="Pick at least two applications" action={<LinkButton href="/marketplace?type=app">Browse applications</LinkButton>}>
          Use the “Compare” button on any application page to add it here. You can compare up to three.
        </EmptyState>
      </div>
      </>
    );
  }

  const rows: { label: string; render: (p: ProductWithPlans) => React.ReactNode }[] = [
    { label: "Publisher", render: (p) => <span className="inline-flex items-center gap-1">{p.publisher.name}{p.publisher.verified && <BadgeCheck className="size-4 text-brand" aria-label="Verified" />}</span> },
    { label: "Category", render: (p) => categoryName(p.category) },
    { label: "Starting price", render: (p) => { const s = startingPrice(p); return s ? `${formatMoney(s.amount)} / ${s.interval}` : p.websiteUrl ? "On publisher’s site" : "Contact publisher"; } },
    { label: "Plans", render: (p) => (p.plans.length ? p.plans.map((pl) => `${pl.name} ${formatMoney(pl.price)}`).join(" · ") : <Minus className="size-4" aria-label="None" />) },
    { label: "Free trial", render: (p) => (p.trialDays && p.plans.length ? `${p.trialDays} days` : <Minus className="size-4" aria-label="No" />) },
    { label: "Rating", render: (p) => (p.rating.count ? <RatingSummary average={p.rating.average} count={p.rating.count} /> : "No reviews yet") },
    { label: "Industries", render: (p) => (p.industries.length ? p.industries.map(industryName).join(", ") : <Minus className="size-4" aria-label="Not specified" />) },
    { label: "Key features", render: (p) => <ul className="space-y-1.5">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{f}</li>)}</ul> },
    { label: "Documentation", render: (p) => (p.documentationAssetId || p.documentationUrl ? "Available" : <Minus className="size-4" aria-label="No" />) },
    { label: "System requirements", render: (p) => p.systemRequirements ?? <Minus className="size-4" aria-label="Not specified" /> },
  ];

  return (
    <>
    <PageHero3D size="sm">
      <p className="eyebrow !text-amber">Compare</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Compare applications</h1>
      <p className="mt-2 text-white/75">Features, pricing, trials and publishers side by side.</p>
    </PageHero3D>
    <div className="container-page py-10 sm:py-14">
      <div data-reveal className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-white shadow-[0_30px_60px_-30px_rgb(13_31_56/0.35)]">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-paper">
              <th scope="col" className="w-44 p-4" />
              {apps.map((p) => (
                <th key={p.id} scope="col" className="p-4 align-top">
                  <div className="flex items-center gap-3">
                    <AppLogo product={p} size="sm" />
                    <Link href={`/marketplace/${p.slug}`} className="font-semibold text-ink hover:text-brand">{p.name}</Link>
                  </div>
                  <p className="mt-2 text-xs font-normal">{p.tagline}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-line">
                <th scope="row" className="p-4 align-top font-medium text-ink">{row.label}</th>
                {apps.map((p) => <td key={p.id} className="p-4 align-top">{row.render(p)}</td>)}
              </tr>
            ))}
            <tr className="border-t border-line">
              <th scope="row" className="p-4" />
              {apps.map((p) => <td key={p.id} className="p-4"><LinkButton href={`/marketplace/${p.slug}`} size="sm">View application</LinkButton></td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
}
