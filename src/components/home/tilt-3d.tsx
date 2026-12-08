"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * A 3D stage whose contents tilt towards the pointer. Children can sit at
 * different depths with `translateZ`. The tilt follows the pointer anywhere
 * over the nearest `[data-tilt-area]` ancestor (or the stage itself), is
 * throttled to animation frames, and stays still for reduced-motion users and
 * touch screens, which keep the resting angle set by `rx`/`ry`.
 */
export function Tilt3D({
  children,
  className,
  innerClassName,
  rx = 6,
  ry = -12,
  strength = 8,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  rx?: number;
  ry?: number;
  strength?: number;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    const target = inner.current;
    if (!el || !target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches) return;
    const area = (el.closest("[data-tilt-area]") as HTMLElement | null) ?? el;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = area.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        target.style.setProperty("--ry", `${(x * strength * 2).toFixed(2)}deg`);
        target.style.setProperty("--rx", `${(-y * strength).toFixed(2)}deg`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      target.style.setProperty("--ry", "0deg");
      target.style.setProperty("--rx", "0deg");
    };
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
    };
  }, [strength]);

  return (
    <div ref={stage} className={cn("stage-3d", className)}>
      <div ref={inner} className={cn("tilt-3d", innerClassName)} style={{ "--base-rx": `${rx}deg`, "--base-ry": `${ry}deg` } as React.CSSProperties}>
        {children}
      </div>
    </div>
  );
}

/** A layer inside `Tilt3D`, lifted towards the viewer by `depth` pixels. */
export function Layer({ depth, className, children }: { depth: number; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("preserve-3d", className)} style={{ transform: `translateZ(${depth}px)` }}>
      {children}
    </div>
  );
}
