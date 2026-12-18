import type { Metadata } from "next";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { catalogFacets, listProducts, type CatalogSort } from "@/server/services/catalog.service";
import { APP_CATEGORIES, HARDWARE_CATEGORIES, INDUSTRIES, categoryBySlug } from "@/domain/marketplace";
import { PRODUCT_TYPES, type ProductType } from "@/domain/constants";
import { ProductCard } from "@/components/catalog/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { PageHero3D } from "@/components/layout/page-hero-3d";

type SearchParams = Promise<{ type?: string; category?: string; industry?: string; q?: string; sort?: string }>;

const SORTS: { value: CatalogSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "popular", label: "Popular" },
  { value: "newest", label: "Recently published" },
  { value: "name", label: "Name A–Z" },
];

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const p = await searchParams;
  const category = p.category ? categoryBySlug(p.category) : undefined;
  return {
    title: category ? `${category.name} applications` : "Explore applications",
    description: category?.description ?? "Discover, compare and subscribe to business applications and the hardware that works with them.",
    // Filtered/search views canonicalise to the clean listing (or the category page).
    alternates: { canonical: category ? `/categories/${category.slug}` : "/marketplace" },
  };
}

export default async function MarketplacePage({ searchParams }: { searchParams: SearchParams }) {
  const p = await searchParams;
  const type = PRODUCT_TYPES.includes(p.type as ProductType) ? (p.type as ProductType) : undefined;
  const query = p.q?.trim().slice(0, 80) || undefined;
  const category = categoryBySlug(p.category ?? "") && (!type || categoryBySlug(p.category!)!.type === type) ? p.category : undefined;
  const industry = INDUSTRIES.some((i) => i.slug === p.industry) ? p.industry : undefined;
  const sort = SORTS.some((s) => s.value === p.sort) ? (p.sort as CatalogSort) : "featured";

  const [products, facets] = await Promise.all([listProducts({ type, category, industry, query, sort }), catalogFacets()]);
  const href = (next: Partial<Record<"type" | "category" | "industry" | "q" | "sort", string | undefined>>) => {
    const merged = { type, category, industry, q: query, sort: sort === "featured" ? undefined : sort, ...next };
    const qs = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][]).toString();
    return qs ? `/marketplace?${qs}` : "/marketplace";
  };
  const categories = type === "hardware" ? HARDWARE_CATEGORIES : type === "app" ? APP_CATEGORIES : [...APP_CATEGORIES, ...HARDWARE_CATEGORIES];
  const activeFilters = [category, industry, query].filter(Boolean).length;

  return (
    <>
      <PageHero3D variant={type === "hardware" ? "hardware" : "apps"}>
          <p className="eyebrow !text-amber">Marketplace</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Explore <span className="text-flame">applications</span></h1>
          <p className="mt-3 max-w-2xl text-lg text-white/75">Find software built for the way you work, and the devices that run it.</p>
          <form role="search" action="/marketplace" className="mt-6 flex max-w-2xl gap-2">
            {type && <input type="hidden" name="type" value={type} />}
            {category && <input type="hidden" name="category" value={category} />}
            {industry && <input type="hidden" name="industry" value={industry} />}
            <label htmlFor="q" className="sr-only">Search the marketplace</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
              <Input id="q" name="q" type="search" defaultValue={query} placeholder="Search by name, feature or publisher" className="h-12 border-white/20 bg-white pl-9 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.6)]" />
            </div>
            <Button type="submit" size="lg" className="shadow-[0_12px_30px_-8px_rgb(216_38_2/0.7)]">Search</Button>
          </form>
      </PageHero3D>

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[240px_1fr]">
        <aside aria-label="Filters" className="space-y-7 lg:sticky lg:top-24 lg:self-start">
          <FilterGroup title="Type">
            {[{ label: "Everything", value: undefined }, { label: "Applications", value: "app" }, { label: "Hardware", value: "hardware" }].map((t) => (
              <FilterLink key={t.label} href={href({ type: t.value, category: undefined })} active={type === t.value}>{t.label}</FilterLink>
            ))}
          </FilterGroup>
          <FilterGroup title="Category">
            <FilterLink href={href({ category: undefined })} active={!category}>All categories</FilterLink>
            {categories.map((c) => (
              <FilterLink key={c.slug} href={href({ category: c.slug, type: type ?? c.type })} active={category === c.slug} count={facets.categories.get(c.slug)}>{c.name}</FilterLink>
            ))}
          </FilterGroup>
          {type !== "hardware" && (
            <FilterGroup title="Industry">
              <FilterLink href={href({ industry: undefined })} active={!industry}>All industries</FilterLink>
              {INDUSTRIES.map((i) => (
                <FilterLink key={i.slug} href={href({ industry: i.slug })} active={industry === i.slug} count={facets.industries.get(i.slug)}>{i.name}</FilterLink>
              ))}
            </FilterGroup>
          )}
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" aria-live="polite">
              <span className="font-semibold text-ink">{products.length}</span> {products.length === 1 ? "result" : "results"}
              {query && <> for “{query}”</>}
              {activeFilters > 0 && <Link href="/marketplace" className="ml-3 font-medium text-brand hover:underline">Clear filters</Link>}
            </p>
            <nav aria-label="Sort" className="flex items-center gap-1 text-sm">
              <SlidersHorizontal className="mr-1 size-4 text-ink-muted" aria-hidden />
              {SORTS.map((s) => (
                <Link key={s.value} href={href({ sort: s.value === "featured" ? undefined : s.value })} aria-current={sort === s.value ? "true" : undefined} className={cn("rounded-full px-3 py-1", sort === s.value ? "bg-ink font-medium text-white" : "text-ink-muted hover:bg-paper")}>
                  {s.label}
                </Link>
              ))}
            </nav>
          </div>

          {products.length === 0 ? (
            <EmptyState icon={<Search className="size-5" />} title="No applications match yet" action={<Link className="font-medium text-brand hover:underline" href="/marketplace">Clear filters</Link>}>
              Try a different search or category. Building something for this space? <Link href="/developers/join" className="font-medium text-brand hover:underline">Publish it on Corpus365</Link>.
            </EmptyState>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-2 text-xs font-semibold tracking-wide text-ink uppercase">{title}</h2>
      <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">{children}</ul>
    </div>
  );
}

function FilterLink({ href, active, count, children }: { href: string; active: boolean; count?: number; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "true" : undefined}
        className={cn(
          "flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
          active ? "bg-brand-tint font-medium text-brand" : "text-ink-muted hover:bg-paper hover:text-ink",
          "max-lg:border max-lg:border-line",
        )}
      >
        <span>{children}</span>
        {count !== undefined && <span className="text-xs text-ink-muted max-lg:hidden">{count}</span>}
      </Link>
    </li>
  );
}
