import Link from "next/link";
import { ArrowUpRight, BadgeCheck } from "lucide-react";
import type { ProductWithPlans } from "@/server/services/catalog.service";
import { startingPrice } from "@/server/services/catalog.service";
import { mediaUrl } from "@/server/services/media.service";
import { categoryName } from "@/domain/marketplace";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/ui/badge";
import { AppLogo } from "./app-logo";
import { RatingSummary } from "./rating";
import { AppPreview } from "./app-preview";

export function PriceLabel({ product }: { product: ProductWithPlans }) {
  if (product.status === "quote_only") return <span className="text-sm font-medium text-ink">Quoted per site</span>;
  const price = startingPrice(product);
  if (!price) return <span className="text-sm font-medium text-ink">{product.websiteUrl ? "See publisher" : "Contact publisher"}</span>;
  return (
    <span className="text-sm text-ink-muted">
      {product.type === "app" ? "From " : ""}
      <span className="text-base font-semibold text-ink">{formatMoney(price.amount)}</span>
      {product.type === "app" ? `/${price.interval === "month" ? "mo" : "yr"}` : ""}
    </span>
  );
}

/** Marketplace card: preview, logo, name, publisher, description, category, price. */
export function ProductCard({ product, showPreview = true }: { product: ProductWithPlans; showPreview?: boolean }) {
  const shot = product.screenshotIds[0];
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      {showPreview && (
        <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-paper">
          {shot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(shot)!} alt={`${product.name} screenshot`} className="size-full object-cover object-top transition duration-300 group-hover:scale-[1.02]" loading="lazy" decoding="async" />
          ) : (
            <AppPreview category={product.category} type={product.type} name={product.name} />
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex min-h-[3.25rem] items-start gap-3">
          <AppLogo product={product} size="sm" />
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-[15px] leading-snug font-medium text-ink" title={product.name}>
              <Link href={`/marketplace/${product.slug}`} className="after:absolute after:inset-0 focus:outline-none">
                {product.name}
              </Link>
            </h3>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-muted">
              by {product.publisher.name}
              {product.publisher.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" aria-label="Verified publisher" />}
            </p>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-ink-muted">{product.tagline}</p>
        <div className="mt-3 flex h-6 items-center gap-2 overflow-hidden">
          <span className="shrink-0 rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-ink">{categoryName(product.category)}</span>
          {product.status !== "live" && <StatusBadge status={product.status} />}
          <RatingSummary average={product.rating.average} count={product.rating.count} />
        </div>
        <div aria-hidden className="min-h-4 flex-1" />
        <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
          <PriceLabel product={product} />
          <span className="inline-flex items-center gap-1 text-sm font-medium text-brand">
            View <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}
