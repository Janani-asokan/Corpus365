import Image from "next/image";
import { TrendingUp } from "lucide-react";
import { Layer, Tilt3D } from "./tilt-3d";

/** Two photos at different depths that tilt with the pointer. */
export function PhotoStack() {
  return (
    <div data-tilt-area>
      <Tilt3D className="mx-auto w-full max-w-lg" innerClassName="relative aspect-[4/3] w-full" rx={4} ry={10} strength={6}>
        <Layer depth={-30} className="absolute inset-y-0 left-0 w-[82%] overflow-hidden rounded-3xl shadow-[0_30px_70px_-25px_rgb(15_23_42/0.5)]">
          <Image src="/images/team-build.webp" alt="A team reviewing work together on a laptop" fill sizes="(min-width: 1024px) 420px, 80vw" className="object-cover" />
        </Layer>
        <Layer depth={60} className="absolute right-0 bottom-[-6%] w-[52%] overflow-hidden rounded-2xl border-4 border-white shadow-[0_24px_50px_-12px_rgb(15_23_42/0.5)]">
          <div className="relative aspect-[4/3]">
            <Image src="/images/dashboard.webp" alt="An analytics dashboard on a laptop" fill sizes="260px" className="object-cover" />
          </div>
        </Layer>
        <Layer depth={100} className="absolute top-[8%] right-[4%]">
          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-[var(--shadow-lift)]">
            <TrendingUp className="size-3.5 text-brand" aria-hidden /> Compare before you subscribe
          </span>
        </Layer>
      </Tilt3D>
    </div>
  );
}
