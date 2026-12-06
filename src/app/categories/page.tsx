import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { catalogFacets } from "@/server/services/catalog.service";
import { APP_CATEGORIES, HARDWARE_CATEGORIES } from "@/domain/marketplace";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse business applications by category: ERP, accounting, education, healthcare, fitness, retail, HR, productivity, marketing and developer tools.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const facets = await catalogFacets();
  return (
    <div className="container-page py-12 sm:py-16">
      <p className="eyebrow">Categories</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Browse by category</h1>
      <p className="mt-3 max-w-2xl text-lg">Every application on Corpus365 is listed in one category, and tagged with the industries it serves.</p>

      <h2 className="mt-12 text-xl font-semibold">Applications</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {APP_CATEGORIES.map((c) => <CategoryTile key={c.slug} slug={c.slug} name={c.name} description={c.description} count={facets.categories.get(c.slug) ?? 0} />)}
      </div>

      <h2 className="mt-14 text-xl font-semibold">Hardware</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HARDWARE_CATEGORIES.map((c) => <CategoryTile key={c.slug} slug={c.slug} name={c.name} description={c.description} count={facets.categories.get(c.slug) ?? 0} />)}
      </div>
    </div>
  );
}

function CategoryTile({ slug, name, description, count }: { slug: string; name: string; description: string; count: number }) {
  return (
    <Link href={`/categories/${slug}`} className="group flex flex-col rounded-[var(--radius-card)] border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[var(--shadow-card)]">
      <p className="text-lg font-semibold text-ink group-hover:text-brand">{name}</p>
      <p className="mt-1 flex-1 text-sm">{description}</p>
      <p className="mt-4 flex items-center justify-between text-sm"><span>{count} listing{count === 1 ? "" : "s"}</span><ArrowRight className="size-4 text-brand transition group-hover:translate-x-0.5" aria-hidden /></p>
    </Link>
  );
}
