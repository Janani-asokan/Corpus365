import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * The one title banner for every signed-in page (dashboards and HR):
 * navy band, flame glow, moving grid floor and the floating Corpus365 mark.
 */
export function PageHeader({ title, description, actions, eyebrow, className }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: string; className?: string }) {
  return (
    <div className={cn("relative mb-6 overflow-hidden rounded-2xl bg-[#0d1f38] px-5 py-6 text-white/75 shadow-[0_24px_50px_-30px_rgb(13_31_56/0.7)] sm:px-7", className)}>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(45%_120%_at_92%_0%,rgb(216_38_2/0.38),transparent_65%),radial-gradient(30%_90%_at_0%_100%,rgb(254_191_18/0.08),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
      {!actions && (
        <div aria-hidden className="pointer-events-none absolute top-1/2 right-9 hidden -translate-y-1/2 lg:block">
          <Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className="float-mark h-14 w-auto drop-shadow-[0_10px_18px_rgb(216_38_2/0.45)]" />
        </div>
      )}
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-1.5 !text-amber">{eyebrow}</p>}
          <h1 className="text-2xl font-semibold !text-white sm:text-[1.75rem]">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-sm text-white/75 sm:text-base [&_a]:!text-amber">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
