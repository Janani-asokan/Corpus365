"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { GitCompare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/** Compare list kept in this browser (up to 3 apps). */
const KEY = "c365-compare";
const MAX = 3;
type Item = { slug: string; name: string };

function read(): Item[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.slice(0, MAX) : [];
  } catch {
    return [];
  }
}
function write(items: Item[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
  window.dispatchEvent(new Event(KEY));
}
function subscribe(cb: () => void) {
  window.addEventListener(KEY, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(KEY, cb);
    window.removeEventListener("storage", cb);
  };
}
let cache = "";
let cached: Item[] = [];
function snapshot(): Item[] {
  const raw = typeof window === "undefined" ? "" : (window.localStorage.getItem(KEY) ?? "");
  if (raw !== cache) {
    cache = raw;
    cached = read();
  }
  return cached;
}
const NONE: never[] = [];
const useCompare = () => useSyncExternalStore(subscribe, snapshot, () => NONE);

export function CompareButton({ slug, name, variant = "secondary" }: { slug: string; name: string; variant?: "secondary" | "inverse" }) {
  const items = useCompare();
  const selected = items.some((i) => i.slug === slug);
  const full = !selected && items.length >= MAX;
  return (
    <Button
      variant={variant}
      size="sm"
      disabled={full}
      title={full ? `You can compare up to ${MAX} applications` : undefined}
      aria-pressed={selected}
      onClick={() => write(selected ? items.filter((i) => i.slug !== slug) : [...items, { slug, name }])}
    >
      <GitCompare className="size-4" aria-hidden />
      {selected ? "Added to compare" : "Compare"}
    </Button>
  );
}

/** Floating tray shown while the visitor has apps selected for comparison. */
export function CompareTray() {
  const items = useCompare();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || items.length === 0) return null;
  return (
    <div className="no-print fixed inset-x-0 bottom-4 z-40 px-4">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-[var(--shadow-lift)]">
        <span className="text-sm font-semibold text-ink">Compare</span>
        <ul className="flex flex-1 flex-wrap gap-2">
          {items.map((i) => (
            <li key={i.slug} className="flex items-center gap-1 rounded-full bg-paper py-1 pr-1 pl-3 text-sm text-ink">
              {i.name}
              <button type="button" onClick={() => write(items.filter((x) => x.slug !== i.slug))} className="grid size-6 place-items-center rounded-full hover:bg-line" aria-label={`Remove ${i.name}`}>
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <Link
          href={`/compare?apps=${items.map((i) => i.slug).join(",")}`}
          className={cn("rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover", items.length < 2 && "pointer-events-none opacity-50")}
          aria-disabled={items.length < 2}
        >
          Compare {items.length}
        </Link>
      </div>
    </div>
  );
}
