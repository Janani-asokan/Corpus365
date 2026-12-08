import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listProducts } from "@/server/services/catalog.service";
import { categoryBySlug } from "@/domain/marketplace";
import { ProductCard } from "@/components/catalog/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/button";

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
      <section className="border-b border-line bg-paper">
        <div className="container-page py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="text-sm"><Link href="/categories" className="hover:text-ink">Categories</Link> <span aria-hidden>/</span> <span className="text-ink">{category.name}</span></nav>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{category.name}</h1>
          <p className="mt-2 max-w-2xl text-lg">{category.description}</p>
        </div>
      </section>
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
