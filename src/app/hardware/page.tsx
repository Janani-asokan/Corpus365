import type { Metadata } from "next";
import Link from "next/link";
import { Wrench } from "lucide-react";
import { listProducts } from "@/server/services/catalog.service";
import { HARDWARE_CATEGORIES } from "@/domain/marketplace";
import { ProductCard } from "@/components/catalog/product-card";

export const metadata: Metadata = {
  title: "Business hardware",
  description: "Receipt and label printers, barcode scanners, biometric attendance, POS terminals and access control that work with Corpus365 applications, installed by local partners.",
  alternates: { canonical: "/hardware" },
};

export default async function HardwarePage() {
  const products = await listProducts({ type: "hardware" });
  return (
    <>
      <section className="border-b border-line bg-paper">
        <div className="container-page py-10 sm:py-14">
          <p className="eyebrow">Hardware marketplace</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Devices that work with your applications</h1>
          <p className="mt-2 max-w-2xl text-lg">Tested with Corpus365 apps, installed and serviced by our channel partners.</p>
          <nav aria-label="Hardware categories" className="mt-6 flex flex-wrap gap-2">
            {HARDWARE_CATEGORIES.map((c) => <Link key={c.slug} href={`/categories/${c.slug}`} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-brand hover:text-brand">{c.name}</Link>)}
          </nav>
        </div>
      </section>
      <div className="container-page py-10">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        <p className="mt-8 flex items-center gap-2 text-sm"><Wrench className="size-4 text-brand" aria-hidden />Prices exclude GST. Installation is arranged by a local partner after purchase.</p>
      </div>
    </>
  );
}
