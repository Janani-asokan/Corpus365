import type { ReactNode } from "react";
import Image from "next/image";
import { Briefcase, Calculator, GraduationCap, HeartPulse, Printer, ScanBarcode, ShoppingBag, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const FACES = ["front", "back", "right", "left", "top", "bottom"] as const;

/** A glass cube that turns slowly in 3D; one icon on each side face. */
function Cube({ icons, size, className, delay = 0 }: { icons: LucideIcon[]; size: number; className?: string; delay?: number }) {
  return (
    <div aria-hidden className={cn("cube-stage absolute", className)} style={{ width: size, height: size }}>
      <div className="cube" style={{ "--cube": `${size}px`, animationDelay: `${delay}s` } as React.CSSProperties}>
        {FACES.map((face, i) => {
          const Icon = icons[i % icons.length]!;
          return (
            <span key={face} className={`cube-face cube-${face}`}>
              <Icon className="size-[38%] text-amber" strokeWidth={1.6} />
            </span>
          );
        })}
      </div>
    </div>
  );
}

const APP_ICONS = [Briefcase, Calculator, GraduationCap, HeartPulse, ShoppingBag, Users];
const HARDWARE_ICONS = [Printer, ScanBarcode, ShoppingBag];

/**
 * Dark page header with depth: a glowing grid floor, the Corpus365 mark
 * floating in 3D and glass cubes turning beside the content. Decorations are
 * hidden on small screens and still for reduced-motion visitors.
 */
export function PageHero3D({ children, variant = "apps", className }: { children: ReactNode; variant?: "apps" | "hardware"; className?: string }) {
  const icons = variant === "hardware" ? HARDWARE_ICONS : APP_ICONS;
  return (
    <section className={cn("hero-3d relative overflow-hidden bg-[#0d1f38] text-white/75", className)}>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_80%_at_85%_30%,rgb(216_38_2/0.30),transparent_65%),radial-gradient(35%_60%_at_0%_0%,rgb(254_191_18/0.08),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] lg:block">
        <Cube icons={icons} size={92} className="top-[18%] left-[12%]" />
        <Cube icons={icons.slice().reverse()} size={64} className="top-[58%] left-[58%]" delay={-6} />
        <Cube icons={icons} size={46} className="top-[14%] left-[72%]" delay={-11} />
        <div className="float-mark absolute top-[46%] left-[30%] w-24">
          <Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className="w-full drop-shadow-[0_24px_30px_rgb(0_0_0/0.5)]" />
        </div>
      </div>
      <div className="container-page relative py-12 sm:py-16 lg:py-20 [&_h1]:text-white">{children}</div>
    </section>
  );
}
