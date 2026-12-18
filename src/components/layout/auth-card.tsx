import Image from "next/image";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export function AuthCard({ title, description, children, footer, wide }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <PageHero3D decor={false} className="min-h-[calc(100dvh-4rem)]">
      <Card className={`glow-border mx-auto p-6 text-ink-muted shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] sm:p-8 ${wide ? "max-w-xl" : "max-w-md"}`}>
        <Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className="mb-4 h-10 w-auto" />
        <h1 className="text-2xl font-semibold !text-ink">{title}</h1>
        {description && <p className="mt-1.5 text-ink-muted">{description}</p>}
        <div className="mt-6">{children}</div>
      </Card>
      {footer && <div className="mx-auto mt-6 max-w-md text-center text-sm text-white/75 [&_a]:!text-amber">{footer}</div>}
    </PageHero3D>
  );
}
