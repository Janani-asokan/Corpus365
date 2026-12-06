import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Globe, Mail, MapPin } from "lucide-react";
import { getPublicDeveloper } from "@/server/services/developer.service";
import { listProducts } from "@/server/services/catalog.service";
import { formatDate } from "@/lib/format";
import { ProductCard } from "@/components/catalog/product-card";
import { EmptyState } from "@/components/ui/empty-state";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const dev = await getPublicDeveloper((await params).slug);
  if (!dev) return { title: "Not found" };
  return { title: `${dev.profile.displayName}: applications`, description: dev.profile.bio ?? `Applications published by ${dev.profile.displayName} on Corpus365.`, alternates: { canonical: `/developers/${dev.profile.slug}` } };
}

export default async function PublisherPage({ params }: { params: Params }) {
  const dev = await getPublicDeveloper((await params).slug);
  if (!dev) notFound();
  const apps = await listProducts({ developerId: dev.profile.userId });
  const { profile } = dev;
  return (
    <>
      <section className="border-b border-line bg-paper">
        <div className="container-page py-10 sm:py-14">
          <p className="eyebrow">Publisher</p>
          <h1 className="mt-2 flex flex-wrap items-center gap-2 text-3xl font-semibold sm:text-4xl">
            {profile.displayName}
            {profile.verifiedAt && <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-2.5 py-1 text-sm font-medium text-brand"><BadgeCheck className="size-4" aria-hidden />Verified</span>}
          </h1>
          {profile.bio && <p className="mt-3 max-w-2xl text-lg whitespace-pre-line">{profile.bio}</p>}
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li className="flex items-center gap-1.5"><MapPin className="size-4 text-brand" aria-hidden />{profile.country}</li>
            {profile.website && <li><a href={profile.website} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-1.5 hover:text-ink"><Globe className="size-4 text-brand" aria-hidden />{new URL(profile.website).hostname}</a></li>}
            <li><a href={`mailto:${profile.supportEmail}`} className="flex items-center gap-1.5 hover:text-ink"><Mail className="size-4 text-brand" aria-hidden />{profile.supportEmail}</a></li>
            <li>Publishing since {formatDate(dev.joinedAt)}</li>
          </ul>
        </div>
      </section>
      <div className="container-page py-10">
        <h2 className="mb-6 text-xl font-semibold">Applications</h2>
        {apps.length === 0 ? <EmptyState title="No published applications yet" /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{apps.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        )}
      </div>
    </>
  );
}
