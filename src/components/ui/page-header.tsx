import type { ReactNode } from "react";
import { Briefcase, Rocket, ShieldCheck, Users, BarChart3, Receipt } from "lucide-react";
import { Cube } from "@/components/layout/page-hero-3d";

const ICONS = [Briefcase, BarChart3, Users, Rocket, Receipt, ShieldCheck];

/**
 * Title banner for signed-in pages: compact navy band with the grid floor,
 * a glow and a small glass cube turning on the right (large screens only).
 */
export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl bg-[#0d1f38] px-5 py-6 text-white/75 shadow-[0_24px_50px_-30px_rgb(13_31_56/0.7)] sm:px-7">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(45%_120%_at_90%_0%,rgb(216_38_2/0.35),transparent_65%),radial-gradient(30%_90%_at_0%_100%,rgb(254_191_18/0.08),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
      {!actions && <Cube icons={ICONS} size={44} className="top-1/2 right-10 hidden -translate-y-1/2 lg:block" />}
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-1.5 !text-amber">{eyebrow}</p>}
          <h1 className="text-2xl font-semibold !text-white sm:text-3xl">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-white/75 [&_a]:!text-amber">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
