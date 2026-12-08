"use client";

import { useEffect, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { Tilt3D } from "./tilt-3d";

export interface ShowcaseApp {
  name: string;
  publisher: string;
  category: string;
  price: string | null;
  logoUrl: string | null;
  monogram: string;
}

const SCENES = [
  { key: "business", label: "Business management", variant: "dashboard" },
  { key: "education", label: "Education", variant: "calendar" },
  { key: "fitness", label: "Fitness", variant: "calendar" },
  { key: "finance", label: "Finance", variant: "ledger" },
  { key: "healthcare", label: "Healthcare", variant: "people" },
  { key: "productivity", label: "Productivity", variant: "board" },
  { key: "retail", label: "Retail", variant: "pos" },
  { key: "technology", label: "Technology", variant: "code" },
] as const;

/**
 * Hero showcase: a central application window cycles through categories while
 * real marketplace listings float around it. Motion is slow and pauses for
 * users who prefer reduced motion.
 */
export function HeroShowcase({ apps }: { apps: ShowcaseApp[] }) {
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    if (query.matches) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % SCENES.length),
      3200,
    );
    return () => window.clearInterval(timer);
  }, []);

  const scene = SCENES[index]!;
  const floating = apps.slice(0, 3);

  return (
    <Tilt3D
      className="mx-auto w-full max-w-2xl select-none"
      innerClassName="relative aspect-[5/4] w-full"
      rx={8}
      ry={-14}
    >
      <div
        className="absolute inset-0 preserve-3d"
        aria-label="Examples of applications on Corpus365"
        role="img"
      >
        {/* Soft emerald glow behind the window */}
        <div
          aria-hidden
          className="absolute inset-[12%] rounded-full bg-brand/25 blur-3xl"
        />

        {/* Main application window */}
        {/* Back plate for depth */}
        <div
          aria-hidden
          className="absolute inset-x-[14%] top-[4%] bottom-[16%] rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-sm"
          style={{ transform: "translateZ(-70px)" }}
        />
        <div
          className="absolute inset-x-[10%] top-[8%] bottom-[12%] overflow-hidden rounded-2xl border border-white/15 bg-white shadow-[0_40px_90px_-20px_rgb(0_0_0/0.6)]"
          style={{ transform: "translateZ(0)" }}
        >
          <div className="flex items-center gap-1.5 border-b border-line bg-white px-3 py-2">
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
            <div className="ml-3 flex-1 truncate rounded-md bg-paper px-2 py-0.5 text-[10px] text-ink-muted">
              corpus365.com/marketplace
            </div>
          </div>
          <div className="relative h-[calc(100%-2.1rem)]">
            {SCENES.map((s, i) => (
              <div
                key={s.key}
                className={cn(
                  "absolute inset-0 flex transition-opacity duration-700",
                  i === index ? "opacity-100" : "opacity-0",
                )}
                aria-hidden={i !== index}
              >
                <SceneSidebar />
                <div className="min-w-0 flex-1 p-3 sm:p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-ink sm:text-xs">
                      {s.label}
                    </span>
                    <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[9px] font-medium text-brand">
                      Live
                    </span>
                  </div>
                  <div className="h-[calc(100%-1.75rem)]">
                    <SceneBody variant={s.variant} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category chips cycling with the scene */}
        <div
          className="absolute bottom-0 left-1/2 flex w-max gap-1.5"
          style={{ transform: "translateX(-50%) translateZ(40px)" }}
        >
          {SCENES.slice(0, 5).map((s, i) => (
            <span
              key={s.key}
              className={cn(
                "hidden rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors sm:inline-block",
                s.key === scene.key || (index >= 5 && i === 4)
                  ? "border-brand bg-brand text-white"
                  : "border-white/20 bg-white/10 text-white/80",
              )}
            >
              {s.label}
            </span>
          ))}
        </div>

        {/* Real listings floating around the window */}
        {floating.map((app, i) => (
          <FloatingCard
            key={app.name}
            app={app}
            reduced={reduced}
            position={i}
          />
        ))}
      </div>
    </Tilt3D>
  );
}

const POSITIONS = [
  { place: "-left-6 top-[0%]", motion: "animate-float-a", depth: 90 },
  { place: "-right-6 top-[38%]", motion: "animate-float-b", depth: 130 },
  {
    place: "-left-2 bottom-[12%]",
    motion: "animate-float-b [animation-delay:-3s]",
    depth: 60,
  },
];

function FloatingCard({
  app,
  reduced,
  position,
}: {
  app: ShowcaseApp;
  reduced: boolean;
  position: number;
}) {
  const pos = POSITIONS[position]!;
  return (
    <div
      className={cn("absolute z-10 hidden w-48 sm:block", pos.place)}
      style={{ transform: `translateZ(${pos.depth}px)` }}
    >
      <div
        className={cn(
          "rounded-xl border border-line bg-white p-3 shadow-[0_24px_50px_-12px_rgb(0_0_0/0.45)]",
          pos.motion,
          reduced && "!animate-none",
        )}
      >
        <div className="flex items-center gap-2">
          {app.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={app.logoUrl}
              alt=""
              className="size-8 rounded-lg border border-line object-contain"
            />
          ) : (
            <span className="grid size-8 place-items-center rounded-lg bg-ink text-xs font-semibold text-white">
              {app.monogram}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {app.name}
            </p>
            <p className="flex items-center gap-0.5 truncate text-[10px] text-ink-muted">
              {app.publisher}{" "}
              <BadgeCheck className="size-3 text-brand" aria-hidden />
            </p>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px]">
          <span className="rounded-full bg-paper px-1.5 py-0.5 text-ink">
            {app.category}
          </span>
          {app.price && (
            <span className="font-semibold text-ink">{app.price}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function SceneSidebar() {
  return (
    <div className="hidden w-[22%] shrink-0 flex-col gap-2 bg-ink p-3 sm:flex">
      <span className="h-2 w-3/4 rounded bg-white/80" />
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 rounded",
            i === 1 ? "w-full bg-brand-light" : "w-2/3 bg-white/25",
          )}
        />
      ))}
    </div>
  );
}

function SceneBody({
  variant,
}: {
  variant: (typeof SCENES)[number]["variant"];
}) {
  switch (variant) {
    case "dashboard":
      return (
        <div className="flex h-full flex-col gap-2">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-lg border border-line p-2">
                <span className="block h-1.5 w-1/2 rounded bg-ink/20" />
                <span
                  className={cn(
                    "mt-1.5 block h-3 w-3/4 rounded",
                    i === 0 ? "bg-brand" : "bg-ink/80",
                  )}
                />
              </div>
            ))}
          </div>
          <div className="flex flex-1 items-end gap-1.5 rounded-lg border border-line p-2">
            {[35, 55, 45, 70, 58, 88, 66, 78].map((h, i) => (
              <span
                key={i}
                className={cn(
                  "w-full rounded-sm",
                  i === 5 ? "bg-brand" : "bg-ink/15",
                )}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      );
    case "calendar":
      return (
        <div className="grid h-full grid-cols-6 grid-rows-4 gap-1.5">
          {Array.from({ length: 24 }, (_, i) => (
            <div
              key={i}
              className={cn(
                "rounded-md border border-line p-1",
                [2, 9, 15, 20].includes(i) && "border-brand/40 bg-brand-tint",
              )}
            >
              {[2, 9, 15, 20].includes(i) && (
                <span className="block h-1 w-3/4 rounded bg-brand" />
              )}
              {[5, 12, 18].includes(i) && (
                <span className="block h-1 w-2/3 rounded bg-ink/40" />
              )}
            </div>
          ))}
        </div>
      );
    case "ledger":
      return (
        <div className="flex h-full flex-col gap-1.5">
          <div className="flex items-center justify-between rounded-lg bg-paper px-2 py-1.5">
            <span className="h-2 w-1/3 rounded bg-ink/60" />
            <span className="h-2 w-1/5 rounded bg-brand" />
          </div>
          {[70, 55, 85, 40, 65, 50].map((w, i) => (
            <div
              key={i}
              className="flex items-center justify-between border-b border-line py-1.5"
            >
              <span
                className="h-1.5 rounded bg-ink/25"
                style={{ width: `${w / 2}%` }}
              />
              <span
                className={cn(
                  "h-1.5 w-1/6 rounded",
                  i % 2 ? "bg-ink/40" : "bg-brand/70",
                )}
              />
            </div>
          ))}
        </div>
      );
    case "people":
      return (
        <div className="flex h-full flex-col gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-lg border border-line p-1.5"
            >
              <span
                className={cn(
                  "size-4 shrink-0 rounded-full",
                  i === 1 ? "bg-brand" : "bg-ink/25",
                )}
              />
              <span className="h-1.5 flex-1 rounded bg-ink/20" />
              <span
                className={cn(
                  "h-2 w-8 rounded-full",
                  i === 3 ? "bg-warning/50" : "bg-brand/40",
                )}
              />
            </div>
          ))}
        </div>
      );
    case "board":
      return (
        <div className="grid h-full grid-cols-3 gap-2">
          {[4, 3, 2].map((n, c) => (
            <div
              key={c}
              className="flex flex-col gap-1.5 rounded-lg bg-paper p-1.5"
            >
              <span className="h-1.5 w-1/2 rounded bg-ink/40" />
              {Array.from({ length: n }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-5 rounded-md border border-line bg-white",
                    c === 2 && "border-brand/50",
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      );
    case "pos":
      return (
        <div className="grid h-full grid-cols-[1.4fr_1fr] gap-2">
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: 9 }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "rounded-md",
                  i === 4 ? "bg-brand/80" : "bg-paper",
                )}
              />
            ))}
          </div>
          <div className="flex flex-col gap-1.5 rounded-lg border border-line p-1.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-1.5 w-full rounded bg-ink/20" />
            ))}
            <span className="mt-auto h-4 rounded-md bg-ink" />
          </div>
        </div>
      );
    case "code":
      return (
        <div className="flex h-full flex-col gap-1.5 rounded-lg bg-ink p-2.5">
          {[55, 80, 40, 70, 30, 62, 45].map((w, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 rounded",
                i === 1 || i === 5 ? "bg-brand-light" : "bg-white/30",
              )}
              style={{ width: `${w}%`, marginLeft: `${(i % 3) * 7}%` }}
            />
          ))}
        </div>
      );
  }
}
