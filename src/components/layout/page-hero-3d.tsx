import type { ReactNode } from "react";
import Image from "next/image";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Calculator,
  Code,
  CreditCard,
  FileText,
  Gift,
  GraduationCap,
  Handshake,
  HeartPulse,
  LifeBuoy,
  Mail,
  MessageSquare,
  Printer,
  Receipt,
  Rocket,
  Scale,
  ScanBarcode,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trophy,
  Upload,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

const FACES = ["front", "back", "right", "left", "top", "bottom"] as const;

/** A glass cube that turns slowly in 3D; one icon on each face. */
export function Cube({ icons, size, className, delay = 0 }: { icons: LucideIcon[]; size: number; className?: string; delay?: number }) {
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

/** Icons shown on the cubes for each part of the site. */
const ICONS = {
  apps: [Briefcase, Calculator, GraduationCap, HeartPulse, ShoppingBag, Users],
  hardware: [Printer, ScanBarcode, ShoppingBag],
  developers: [Code, Rocket, Upload, BarChart3, FileText, Users],
  partners: [Handshake, Trophy, Gift, Users, BarChart3, Rocket],
  help: [LifeBuoy, BookOpen, MessageSquare, Mail, ShieldCheck, Users],
  legal: [Scale, ShieldCheck, FileText, BookOpen],
  shop: [ShoppingCart, CreditCard, Receipt, ShieldCheck],
} satisfies Record<string, LucideIcon[]>;
export type HeroVariant = keyof typeof ICONS;

const PADDING = { sm: "py-8 sm:py-10", md: "py-12 sm:py-16 lg:py-20", lg: "py-16 sm:py-24 lg:py-28" } as const;

/**
 * Dark page header with depth: a glowing grid floor, the Corpus365 mark
 * floating in 3D and glass cubes turning beside the content. With
 * `align="center"` the decorations sit at both edges instead of the right.
 * Decorations are hidden on small screens and still for reduced motion.
 */
export function PageHero3D({
  children,
  variant = "apps",
  size = "md",
  align = "left",
  decor = true,
  className,
}: {
  children: ReactNode;
  variant?: HeroVariant;
  size?: keyof typeof PADDING;
  align?: "left" | "center";
  /** false keeps the glow and floor but drops the cubes, for pages with a form beside the text. */
  decor?: boolean;
  className?: string;
}) {
  const icons = ICONS[variant];
  const reversed = icons.slice().reverse();
  return (
    <section className={cn("relative overflow-hidden bg-[#0d1f38] text-white/75", className)}>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_80%_at_85%_30%,rgb(216_38_2/0.30),transparent_65%),radial-gradient(35%_60%_at_0%_0%,rgb(254_191_18/0.08),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
      {!decor ? null : size === "sm" ? (
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[30%] lg:block">
          <Cube icons={icons} size={54} className="top-[22%] left-[30%]" />
          <Cube icons={reversed} size={36} className="top-[50%] left-[64%]" delay={-8} />
        </div>
      ) : align === "center" ? (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-[18%] xl:block">
            <Cube icons={icons} size={70} className="top-[22%] left-[28%]" />
            <Cube icons={reversed} size={44} className="top-[62%] left-[58%]" delay={-9} />
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[18%] xl:block">
            <Cube icons={reversed} size={56} className="top-[58%] left-[18%]" delay={-5} />
            <div className="float-mark absolute top-[16%] left-[48%] w-16">
              <Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className="w-full drop-shadow-[0_20px_26px_rgb(0_0_0/0.5)]" />
            </div>
          </div>
        </>
      ) : (
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] lg:block">
          <Cube icons={icons} size={size === "lg" ? 110 : 92} className="top-[18%] left-[12%]" />
          <Cube icons={reversed} size={size === "lg" ? 76 : 64} className="top-[58%] left-[58%]" delay={-6} />
          <Cube icons={icons} size={46} className="top-[14%] left-[72%]" delay={-11} />
          <div className="float-mark absolute top-[46%] left-[30%] w-24">
            <Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className="w-full drop-shadow-[0_24px_30px_rgb(0_0_0/0.5)]" />
          </div>
        </div>
      )}
      <div className={cn("container-page relative [&_h1]:text-white", PADDING[size], align === "center" && "text-center")}>{children}</div>
    </section>
  );
}
