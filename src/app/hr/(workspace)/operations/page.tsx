import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/server/hr/context";
import { HR_SERVICES } from "@/content/hr-services";
import { ServiceIcon } from "@/components/hr/service-icon";
import { PageTitle } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Operations" };

export default async function OperationsPage() {
  const ctx = await requireHr();
  const services = HR_SERVICES.filter((s) => !s.adminOnly || ctx.isAdmin);
  return (
    <>
      <PageTitle title="Services" description="Every Corpus365 HR service in one place." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {services.map((s) => (
          <li key={s.key}>
            <Link href={s.href} className="flex h-full items-start gap-4 rounded-xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_14px_30px_-18px_rgba(16,36,63,0.45)]">
              <ServiceIcon name={s.key} color={s.color} />
              <span className="min-w-0">
                <span className="block font-medium text-ink">{s.title}</span>
                <span className="mt-1 block text-sm text-ink-muted">{s.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
