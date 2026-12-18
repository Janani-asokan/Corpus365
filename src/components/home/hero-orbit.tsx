"use client";

import Image from "next/image";
import { BadgeCheck } from "lucide-react";
import { Tilt3D } from "./tilt-3d";
import type { ShowcaseApp } from "./hero-showcase-types";

/** Layers that give the flat logo mark a solid, extruded edge. */
// Back layer first, so the bright face paints last even where 3D sorting is flattened.
const DEPTH = Array.from({ length: 14 }, (_, i) => 13 - i);

/**
 * Hero scene: the Corpus365 mark stands in 3D at the centre while real
 * marketplace listings orbit it on a tilted ring. Cards behind the mark pass
 * behind it (true 3D depth), and the whole stage leans towards the pointer.
 * The orbit stops for visitors who prefer reduced motion.
 */
export function HeroOrbit({ apps }: { apps: ShowcaseApp[] }) {
  const cards = apps.slice(0, 5);
  return (
    <Tilt3D className="mx-auto w-full max-w-[560px] select-none" innerClassName="relative aspect-square w-full" rx={0} ry={0} strength={10}>
      <div className="absolute inset-0 preserve-3d" role="img" aria-label="Applications on Corpus365 orbiting the Corpus365 logo">
        {/* Glow and orbit rings */}
        <div aria-hidden className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,rgb(254_191_18/0.35),rgb(216_38_2/0.18)_45%,transparent_70%)] blur-2xl" style={{ transform: "translateZ(-260px)" }} />
        <div aria-hidden className="orbit-ring absolute inset-[6%] rounded-full border border-white/15" />
        <div aria-hidden className="orbit-ring absolute inset-[20%] rounded-full border border-dashed border-amber/30 [animation-direction:reverse]" />

        {/* Extruded logo mark */}
        <div aria-hidden className="logo-spin absolute top-[45%] left-1/2 h-[34%] w-[29%] preserve-3d">
          {DEPTH.map((d) => (
            <Image
              key={d}
              src="/brand/corpus365-mark.webp"
              alt=""
              width={219}
              height={256}
              priority={d === 0}
              className="absolute inset-0 size-full object-contain"
              style={{
                transform: `translateZ(${-d * 1.6}px)`,
                filter: d === 0 ? "drop-shadow(0 18px 30px rgb(0 0 0 / 0.45))" : `brightness(${0.55 - d * 0.015})`,
              }}
            />
          ))}
        </div>

        {/* Orbiting listings */}
        <div className="orbit absolute inset-0 preserve-3d">
          {cards.map((app, i) => (
            <div
              key={app.name}
              className="orbit-card absolute top-1/2 left-1/2 preserve-3d"
              style={{ "--start": `${(360 / cards.length) * i}deg` } as React.CSSProperties}
            >
              <div className="w-36 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/20 bg-white/95 p-2.5 text-left shadow-[0_20px_40px_-12px_rgb(0_0_0/0.55)] sm:w-40">
                <div className="flex items-center gap-2">
                  {app.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- DB-served publisher logo, sized by CSS
                    <img src={app.logoUrl} alt="" className="size-8 rounded-lg border border-line bg-white object-contain p-0.5" loading="lazy" decoding="async" />
                  ) : (
                    <span className="grid size-8 place-items-center rounded-lg bg-ink text-xs font-bold text-white">{app.monogram}</span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{app.name}</p>
                    <p className="flex items-center gap-1 truncate text-[10px] text-ink-muted">
                      {app.publisher} <BadgeCheck className="size-3 text-brand" aria-hidden />
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                  <span className="truncate rounded-full bg-brand-tint px-2 py-0.5 font-medium text-brand">{app.category}</span>
                  {app.price && <span className="shrink-0 font-semibold text-ink">{app.price}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Tilt3D>
  );
}
