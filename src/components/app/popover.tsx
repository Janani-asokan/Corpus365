"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Button + floating panel. Closes on Escape, outside click, or when an item
 * calls close(). The panel is a labelled region, keyboard reachable in order.
 */
export function Popover({
  trigger,
  label,
  align = "right",
  className,
  buttonClassName,
  children,
}: {
  trigger: ReactNode;
  label: string;
  align?: "left" | "right";
  className?: string;
  buttonClassName?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button ref={button} type="button" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((v) => !v)} className={buttonClassName}>
        {trigger}
      </button>
      {open && (
        <div
          id={id}
          role="region"
          aria-label={label}
          className={cn(
            "absolute top-[calc(100%+8px)] z-50 min-w-64 rounded-xl border border-line bg-white p-1.5 shadow-[0_12px_40px_-8px_rgb(20_45_78/0.25)]",
            align === "right" ? "right-0" : "left-0",
            className,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, title, description, onSelect, href }: { icon: ReactNode; title: string; description?: string; onSelect?: () => void; href?: string }) {
  const inner = (
    <>
      <span className="mt-0.5 text-ink">{icon}</span>
      <span className="min-w-0 text-left">
        <span className="block text-sm font-medium text-ink">{title}</span>
        {description && <span className="block text-xs text-ink-muted">{description}</span>}
      </span>
    </>
  );
  const cls = "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-paper focus:bg-paper focus:outline-none";
  return href ? (
    <Link href={href} className={cls} onClick={onSelect}>{inner}</Link>
  ) : (
    <button type="button" className={cls} onClick={onSelect}>{inner}</button>
  );
}
