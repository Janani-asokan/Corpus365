import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/server/hr/context";
import { HR_SERVICES } from "@/content/hr-services";
import { ServicesList } from "@/components/hr/services-list";
import { PageTitle } from "@/components/hr/ui";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "More Services" };

export default async function MorePage() {
  const ctx = await requireHr();
  return (
    <>
      <PageTitle title="More Services" actions={ctx.isAdmin && <Link href="/hr/settings" className={buttonStyles({ variant: "secondary" })}>Preferences</Link>} />
      <div className="max-w-3xl"><ServicesList services={HR_SERVICES.filter((s) => !s.adminOnly || ctx.isAdmin)} /></div>
    </>
  );
}
