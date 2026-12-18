import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { catalogFacets } from "@/server/services/catalog.service";
import { APP_CATEGORIES, HARDWARE_CATEGORIES } from "@/domain/marketplace";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse business applications by category: ERP, accounting, education, healthcare, fitness, retail, HR, productivity, marketing and developer tools.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const facets = await catalogFacets();
  return (
    <>
    <PageHero3D>
      <p className="eyebrow !text-amber">Categories</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Browse by <span className="text-flame">category</span></h1>
      <p className="mt-3 max-w-2xl text-lg text-white/75">Every application on Corpus365 is listed in one category, and tagged with the industries it serves.</p>
    </PageHero3D>
    <div className="container-page py-12 sm:py-16">

      <h2 className="text-xl font-semibold">Applications</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {APP_CATEGORIES.map((c) => <CategoryTile key={c.slug} slug={c.slug} name={c.name} description={c.description} count={facets.categories.get(c.slug) ?? 0} />)}
      </div>

      <h2 className="mt-14 text-xl font-semibold">Hardware</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HARDWARE_CATEGORIES.map((c) => <CategoryTile key={c.slug} slug={c.slug} name={c.name} description={c.description} count={facets.categories.get(c.slug) ?? 0} />)}
      </div>
    </div>
    </>
  );
}

function CategoryTile({ slug, name, description, count }: { slug: string; name: string; description: string; count: number }) {
  return (
    <Link data-reveal href={`/categories/${slug}`} className="lift-3d group flex flex-col rounded-[var(--radius-card)] border border-line bg-white p-6 hover:border-brand/40">
      <p className="text-lg font-semibold text-ink group-hover:text-brand">{name}</p>
      <p className="mt-1 flex-1 text-sm">{description}</p>
      <p className="mt-4 flex items-center justify-between text-sm"><span>{count} listing{count === 1 ? "" : "s"}</span><ArrowRight className="size-4 text-brand transition group-hover:translate-x-0.5" aria-hidden /></p>
    </Link>
  );
}
