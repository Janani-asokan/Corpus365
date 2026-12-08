import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { savedProductsForUser } from "@/server/services/engagement.service";
import { getProductBySlug, type ProductWithPlans } from "@/server/services/catalog.service";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductCard } from "@/components/catalog/product-card";

export const metadata: Metadata = { title: "Saved applications" };

export default async function SavedPage() {
  const user = await requireUser(["client"]);
  const saved = await savedProductsForUser(user.id);
  const products = (await Promise.all(saved.map((p) => getProductBySlug(p.slug)))).filter((p): p is ProductWithPlans => Boolean(p));
  return (
    <>
      <PageHeader title="Saved applications" description="Applications you've bookmarked to come back to." />
      {products.length === 0 ? (
        <Card><EmptyState icon={<Bookmark className="size-5" />} title="Nothing saved yet" action={<LinkButton href="/marketplace">Explore applications</LinkButton>}>Use “Save” on any application page.</EmptyState></Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </>
  );
}
