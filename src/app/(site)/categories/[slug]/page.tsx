import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listProducts } from "@/server/services/catalog.service";
import { categoryBySlug } from "@/domain/marketplace";
import { ProductCard } from "@/components/catalog/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/button";
import { PageHero3D } from "@/components/layout/page-hero-3d";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const category = categoryBySlug((await params).slug);
  if (!category) return { title: "Not found" };
  const noun = category.type === "app" ? "software" : "hardware";
  return {
    title: `${category.name} ${noun}`,
    description: `${category.description} Compare ${category.name.toLowerCase()} ${noun} on Corpus365: pricing, features, trials and publisher details.`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: { params: Params }) {
  const category = categoryBySlug((await params).slug);
  if (!category) notFound();
  const products = await listProducts({ category: category.slug });

  return (
    <>
      <PageHero3D variant={category.type === "hardware" ? "hardware" : "apps"}>
          <nav aria-label="Breadcrumb" className="text-sm"><Link href="/categories" className="hover:text-white">Categories</Link> <span aria-hidden>/</span> <span className="text-white">{category.name}</span></nav>
          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">{category.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/75">{category.description}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-white/85 backdrop-blur"><span className="size-1.5 rounded-full bg-amber" aria-hidden />{products.length} listing{products.length === 1 ? "" : "s"}</p>
      </PageHero3D>
      <div className="container-page py-10">
        {products.length === 0 ? (
          <EmptyState title={`No ${category.name.toLowerCase()} listings yet`} action={category.type === "app" ? <LinkButton href="/developers/join">Publish yours</LinkButton> : undefined}>
            {category.type === "app" ? "Built something in this space? Be the first to publish it on Corpus365." : "Check back soon."}
          </EmptyState>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </>
  );
}
